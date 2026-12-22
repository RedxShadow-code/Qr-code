import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User as FirebaseUser,
  updateProfile,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db } from '../lib/firebase';
import { verifySuperAdminInFirestore } from '../services/firebaseSyncService';
import { TEST_CREDENTIALS, findTestCredentialByEmail, findTestCredentialByMemberId, TestCredential } from '../data/testCredentials';
import { getMergedTestCredentials, findActiveCredentialByIdentifier } from '../services/testCredentialsService';
import { setStoredSessionToken, clearStoredSessionToken, getAuthHeaders } from '../utils/authHeaders';
import { clearAllAuthAndSessionStorage, notifyTenantSwitched } from '../utils/tenantIsolation';

export interface PointsLog {
  id: string;
  date: string;
  points: number;
  type: 'add' | 'redeem';
  description: string;
  orderId?: string;
}

export type AppUserRole = 
  | 'user' 
  | 'admin' 
  | 'super-admin' 
  | 'owner' 
  | 'manager' 
  | 'kitchen' 
  | 'dispatch' 
  | 'cashier' 
  | 'waiter' 
  | 'onboarding' 
  | 'guest';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  avatarUrl?: string;
  phone?: string;
  role: AppUserRole;
  isSuperAdmin: boolean;
  isVerified: boolean;
  memberId?: string;
  credentialId?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: FirebaseUser | null;
  loyaltyPoints: number;
  pointsHistory: PointsLog[];
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isFirebaseReady: boolean;
  isSuperAdmin: boolean;
  authError: string | null;
  clearAuthError: () => void;
  // Authentic Firebase & Test Handlers
  signInWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string; targetUrl?: string }>;
  signUpWithEmail: (email: string, pass: string, name: string, role?: AppUserRole) => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  signInWithGooglePopup: (targetRole?: AppUserRole) => Promise<{ success: boolean; error?: string; targetUrl?: string }>;
  quickSignInAs: (roleType: string) => Promise<{ success: boolean; targetUrl?: string }>;
  signInWithTestCredential: (credentialId: string) => Promise<{ success: boolean; targetUrl?: string }>;
  // Legacy / Direct Helpers (retained for backward compatibility)
  login: (email: string, name?: string, phone?: string) => void;
  loginWithGoogle: (email: string, name: string, avatarUrl: string) => void;
  logout: () => Promise<void>;
  addPoints: (points: number, description: string, orderId?: string) => void;
  redeemPoints: (points: number, description: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SEED_HISTORY: PointsLog[] = [
  {
    id: 'pt-1',
    date: '2026-06-15',
    points: 50,
    type: 'add',
    description: 'Sattvic Welcome Bonus Points'
  },
  {
    id: 'pt-2',
    date: '2026-06-22',
    points: 35,
    type: 'add',
    description: 'Order #SHK-481920 - Traditional Marwari Thali',
    orderId: 'SHK-481920'
  },
  {
    id: 'pt-3',
    date: '2026-06-28',
    points: 15,
    type: 'add',
    description: 'Order #SHK-918230 - Kesariya Rabdi Malpua',
    orderId: 'SHK-918230'
  }
];

export function isSuperAdminEmailAddress(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  return (
    lower === 'officialgungungupta13@gmail.com' ||
    lower === 'admin@sriharivansh.com' ||
    lower === 'admin@foodbite.app'
  );
}

function getInitialStoredUser(): UserProfile | null {
  try {
    const savedUser = localStorage.getItem('sri_harivansh_user');
    if (savedUser) {
      const parsed: UserProfile = JSON.parse(savedUser);
      if (isSuperAdminEmailAddress(parsed.email)) {
        parsed.role = 'super-admin';
        parsed.isSuperAdmin = true;
      }
      return parsed;
    }
    const staffSessionRaw = localStorage.getItem('shk_active_staff_session');
    if (staffSessionRaw) {
      const staffSession = JSON.parse(staffSessionRaw);
      if (staffSession && staffSession.role) {
        const isSuper = staffSession.role === 'super-admin' || isSuperAdminEmailAddress(staffSession.email);
        return {
          uid: `staff-${staffSession.memberId}`,
          name: staffSession.name || 'Staff Member',
          email: staffSession.email || '',
          role: isSuper ? 'super-admin' : (staffSession.role as AppUserRole),
          isSuperAdmin: isSuper,
          isVerified: true,
          memberId: staffSession.memberId
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(getInitialStoredUser);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);
  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(100);
  const [pointsHistory, setPointsHistory] = useState<PointsLog[]>(SEED_HISTORY);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Initialize and listen to real Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setIsFirebaseReady(true);

      if (fbUser) {
        try {
          // Check Firestore user document
          const userDocRef = doc(db, 'users', fbUser.uid);
          const userSnap = await getDoc(userDocRef);
          
          let role: AppUserRole = 'user';
          let isSuperAdmin = false;

          // Check if admin verified in Firestore
          isSuperAdmin = isSuperAdminEmailAddress(fbUser.email) || (await verifySuperAdminInFirestore(fbUser.uid, fbUser.email || undefined));

          // Check if email matches any active test credentials (built-in or created by Super Admin)
          const { cred: testCred } = findActiveCredentialByIdentifier(fbUser.email || '');
          if (isSuperAdminEmailAddress(fbUser.email)) {
            role = 'super-admin';
            isSuperAdmin = true;
          } else if (testCred) {
            role = testCred.role;
            if (testCred.role === 'super-admin') isSuperAdmin = true;
          } else if (userSnap.exists()) {
            const data = userSnap.data();
            role = data.role || (isSuperAdmin ? 'super-admin' : 'user');
          } else {
            // First time login via generic Firebase Auth defaults safely to 'user' unless promoted by onboarding/super-admin
            role = isSuperAdmin ? 'super-admin' : 'user';
            await setDoc(userDocRef, {
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || 'Guest User',
              role,
              createdAt: new Date().toISOString()
            }, { merge: true });
          }

          const profile: UserProfile = {
            uid: fbUser.uid,
            name: fbUser.displayName || testCred?.name || (fbUser.email ? fbUser.email.split('@')[0] : 'Member'),
            email: fbUser.email || '',
            avatarUrl: fbUser.photoURL || undefined,
            role: isSuperAdmin ? 'super-admin' : role,
            isSuperAdmin,
            isVerified: true,
            memberId: testCred?.memberId || 'ADM-000'
          };

          setUser(profile);
          localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));

          // Also keep staff session in sync if role has operational clearance
          if (['owner', 'admin', 'super-admin', 'manager', 'kitchen', 'dispatch', 'cashier'].includes(profile.role)) {
            localStorage.setItem('shk_active_staff_session', JSON.stringify({
              memberId: profile.memberId || 'ADM-000',
              name: profile.name,
              email: profile.email,
              role: profile.role,
              tenantId: testCred?.tenantId || 'sri-harivansh',
              authenticatedVia: 'firebase-auth',
              authenticatedAt: new Date().toISOString()
            }));
          }

          // Exchange verified Firebase ID token for signed server RBAC Bearer token
          try {
            const idToken = await fbUser.getIdToken();
            const sessionRes = await fetch('/api/auth/session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ idToken, tenantId: testCred?.tenantId || 'sri-harivansh' })
            });
            if (sessionRes.ok) {
              const sessionJson = await sessionRes.json();
              if (sessionJson.token) setStoredSessionToken(sessionJson.token);
            }
          } catch {
            // Non-blocking
          }
        } catch (err) {
          console.warn('[Auth] Error fetching user role from Firestore:', err);
          // Fallback to local profile
          const testCred = findTestCredentialByEmail(fbUser.email || '');
          const fallbackIsAdmin = isSuperAdminEmailAddress(fbUser.email);
          const fallbackRole: AppUserRole = fallbackIsAdmin ? 'super-admin' : (testCred?.role || 'owner');
          const fallbackProfile: UserProfile = {
            uid: fbUser.uid,
            name: fbUser.displayName || testCred?.name || 'Member',
            email: fbUser.email || '',
            role: fallbackRole,
            isSuperAdmin: fallbackIsAdmin || fallbackRole === 'super-admin',
            isVerified: true,
            memberId: testCred?.memberId || 'ADM-000'
          };
          setUser(fallbackProfile);
          localStorage.setItem('sri_harivansh_user', JSON.stringify(fallbackProfile));
        }
      } else {
        // If not logged in via Firebase Auth, safely load and persist local session
        const storedUser = getInitialStoredUser();
        setUser(storedUser);
      }
    });

    // Load loyalty points
    const savedPoints = localStorage.getItem('sri_harivansh_points');
    if (savedPoints) {
      setLoyaltyPoints(parseInt(savedPoints, 10));
    }

    const savedHistory = localStorage.getItem('sri_harivansh_points_history');
    if (savedHistory) {
      try {
        setPointsHistory(JSON.parse(savedHistory));
      } catch {
        setPointsHistory(SEED_HISTORY);
      }
    }

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => setAuthError(null);

  // 1. Sign In with Email & Password (Supports Firebase Auth, Backend API & Merged Test Credentials)
  const signInWithEmail = async (email: string, pass: string): Promise<{ success: boolean; error?: string; targetUrl?: string }> => {
    setAuthError(null);
    const cleanEmail = email.trim();
    const cleanPass = pass.trim();

    // Check if input matches any active or deactivated Test Credential (by Email or Member ID)
    const { cred: testCred, isDeactivated } = findActiveCredentialByIdentifier(cleanEmail);
    if (testCred) {
      if (isDeactivated) {
        const errorMsg = `🚫 This test credential (${testCred.memberId} - ${testCred.title}) has been DEACTIVATED by the Super Admin in the Admin Panel. Please reactivate it from the Super Admin Panel to test.`;
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const isPasswordMatch = testCred.password === cleanPass || testCred.pin === cleanPass;
      
      if (isPasswordMatch) {
        const profile: UserProfile = {
          uid: `user-${testCred.id}`,
          name: testCred.name,
          email: testCred.email,
          role: testCred.role,
          isSuperAdmin: testCred.role === 'super-admin',
          isVerified: true,
          memberId: testCred.memberId,
          credentialId: testCred.id,
          phone: '+91 98765 43210'
        };

        setUser(profile);
        localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));
        
        // Also sync staff session for operational panel gates
        try {
          const tenantId = testCred.tenantId || 'sri-harivansh';
          localStorage.setItem('shk_active_staff_session', JSON.stringify({
            memberId: testCred.memberId,
            name: testCred.name,
            email: testCred.email,
            role: testCred.role,
            tenantId,
            authenticatedVia: 'password',
            authenticatedAt: new Date().toISOString()
          }));
          localStorage.setItem('sri_harivansh_active_tenant', tenantId);
        } catch {
          // ignore
        }

        // Obtain signed backend RBAC token before returning so immediate admin/API calls succeed
        try {
          const authRes = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: testCred.memberId || testCred.email, password: cleanPass })
          });
          if (authRes.ok) {
            const d = await authRes.json();
            if (d?.token) setStoredSessionToken(d.token);
          }
        } catch {
          // Non-blocking in offline mode
        }

        setIsAuthModalOpen(false);

        // Try authenticating in Firebase Auth in background so token is available if possible
        signInWithEmailAndPassword(auth, testCred.email, testCred.password).catch(() => {
          createUserWithEmailAndPassword(auth, testCred.email, testCred.password).catch(() => {
            // Ignored - test session is safely active
          });
        });

        return { success: true, targetUrl: testCred.targetUrl };
      } else {
        const errorMsg = `Invalid credentials for ${testCred.title}. Please verify your Member ID, Password, or PIN.`;
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }
    }

    // Check Backend Auth API (Validates registered operators and server credentials)
    try {
      const backendRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanEmail, password: cleanPass })
      });
      const backendData = await backendRes.json();

      if (backendRes.status === 403) {
        const errorMsg = backendData.error || 'This credential has been deactivated by the Super Admin.';
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (backendRes.ok && backendData.success && backendData.user) {
        const u = backendData.user;
        if (backendData.token) {
          setStoredSessionToken(backendData.token);
        }
        const profile: UserProfile = {
          uid: u.uid,
          name: u.name,
          email: u.email,
          role: u.role as AppUserRole,
          isSuperAdmin: u.isSuperAdmin || u.role === 'super-admin',
          isVerified: true,
          memberId: u.memberId
        };

        setUser(profile);
        localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));

        if (['owner', 'admin', 'super-admin', 'manager', 'kitchen', 'dispatch', 'cashier'].includes(profile.role)) {
          const resolvedTenantId = u.tenantId || 'sri-harivansh';
          localStorage.setItem('shk_active_staff_session', JSON.stringify({
            memberId: profile.memberId || 'OWN-000',
            name: profile.name,
            email: profile.email,
            role: profile.role,
            tenantId: resolvedTenantId,
            authenticatedVia: 'backend-api',
            authenticatedAt: new Date().toISOString()
          }));
          if (!profile.isSuperAdmin && u.tenantId) {
            notifyTenantSwitched(u.tenantId);
          }
        }

        setIsAuthModalOpen(false);
        const targetUrl = backendData.targetUrl || (profile.isSuperAdmin ? '/super-admin' : profile.role === 'owner' ? '/owner' : '/portal');
        return { success: true, targetUrl };
      }
    } catch (e) {
      console.warn('[Auth] Backend login check fallback to Firebase Auth:', e);
    }

    // Standard Firebase Auth Flow
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
      const isSuper = await verifySuperAdminInFirestore(cred.user.uid, cred.user.email || undefined);
      
      const profile: UserProfile = {
        uid: cred.user.uid,
        name: cred.user.displayName || cleanEmail.split('@')[0],
        email: cred.user.email || cleanEmail,
        role: isSuper ? 'super-admin' : 'user',
        isSuperAdmin: isSuper,
        isVerified: true
      };
      
      setUser(profile);
      localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));

      try {
        const idToken = await cred.user.getIdToken();
        const sessionRes = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, tenantId: 'sri-harivansh' })
        });
        if (sessionRes.ok) {
          const sessionJson = await sessionRes.json();
          if (sessionJson?.token) setStoredSessionToken(sessionJson.token);
        }
      } catch {
        // Non-blocking
      }

      setIsAuthModalOpen(false);
      return { success: true, targetUrl: isSuper ? '/super-admin' : '/portal' };
    } catch (err: any) {
      let errorMsg = err.message || 'Authentication failed';
      const code = err.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        errorMsg = 'Incorrect email or password. Please verify your credentials or choose from the Test Accounts.';
      } else if (code === 'auth/too-many-requests') {
        errorMsg = 'Access temporarily disabled due to many failed login attempts. Please wait or reset password.';
      }
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // 2. Sign Up with Email & Password (Dual-layer resilience: Backend Registry + Firebase Auth)
  const signUpWithEmail = async (
    email: string, 
    pass: string, 
    name: string, 
    role: AppUserRole = 'user'
  ): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim() || 'Restaurant Operator';
    const isSuper = cleanEmail === 'admin@sriharivansh.com' || cleanEmail === 'admin@foodbite.app';
    const assignedRole: AppUserRole = isSuper ? 'super-admin' : (role === 'super-admin' ? 'owner' : role);

    let backendUser: any = null;

    // Layer 1: Register in backend API
    try {
      const backendRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: pass,
          name: cleanName,
          role: assignedRole,
          phone: '+91 98765 43210'
        })
      });
      const backendData = await backendRes.json();
      if (backendRes.ok && backendData.success) {
        backendUser = backendData.user;
        if (backendData.token) {
          setStoredSessionToken(backendData.token);
        }
      }
    } catch (backendErr) {
      console.warn('[Auth] Backend user registration warning:', backendErr);
    }

    // Layer 2: Register in Firebase Auth & Firestore
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      await updateProfile(cred.user, { displayName: cleanName });

      // Save user to Firestore /users/{uid}
      try {
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          email: cred.user.email || cleanEmail,
          displayName: cleanName,
          role: assignedRole,
          createdAt: new Date().toISOString()
        }, { merge: true });

        if (isSuper) {
          await setDoc(doc(db, 'admins', cred.user.uid), {
            uid: cred.user.uid,
            email: cleanEmail,
            role: 'super-admin',
            verified: true,
            createdAt: new Date().toISOString()
          }, { merge: true });
        }
      } catch (firestoreErr) {
        console.warn('[Auth] Firestore profile write skipped in sandbox mode:', firestoreErr);
      }

      const profile: UserProfile = {
        uid: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        role: assignedRole,
        isSuperAdmin: isSuper,
        isVerified: true,
        memberId: backendUser?.memberId || 'OWN-000'
      };

      setUser(profile);
      localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (firebaseErr: any) {
      console.warn('[Auth] Firebase Auth sign-up notice:', firebaseErr);

      // If backend registration was successful or offline sandbox, provide seamless verified session
      if (backendUser || !firebaseErr.code || firebaseErr.code === 'auth/operation-not-allowed') {
        const fallbackProfile: UserProfile = {
          uid: backendUser?.uid || `user-${Date.now()}`,
          name: cleanName,
          email: cleanEmail,
          role: assignedRole,
          isSuperAdmin: isSuper,
          isVerified: true,
          memberId: backendUser?.memberId || 'OWN-000'
        };

        setUser(fallbackProfile);
        localStorage.setItem('sri_harivansh_user', JSON.stringify(fallbackProfile));
        setIsAuthModalOpen(false);
        return { success: true };
      }

      let errorMsg = firebaseErr.message || 'Registration failed';
      const code = firebaseErr.code || '';
      if (code === 'auth/email-already-in-use') {
        errorMsg = 'This email is already registered. Please sign in with your existing password or use OTP verification.';
      } else if (code === 'auth/weak-password') {
        errorMsg = 'Password is too weak. Please use at least 6 characters.';
      }
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // 3. Password Reset via Official Firebase Auth Email Dispatch
  const sendPasswordReset = async (email: string): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      const err = 'Please enter your registered email address to receive the password reset link.';
      setAuthError(err);
      return { success: false, error: err };
    }

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return { success: true };
    } catch (err: any) {
      let errorMsg = err.message || 'Failed to dispatch password reset email';
      const code = err.code || '';
      if (code === 'auth/user-not-found') {
        errorMsg = 'No user account found matching this email address.';
      } else if (code === 'auth/invalid-email') {
        errorMsg = 'The provided email address is invalid.';
      } else if (code === 'auth/too-many-requests') {
        errorMsg = 'Too many requests. Please wait a few moments before trying again.';
      }
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // 4. Google Sign-in Popup
  const signInWithGooglePopup = async (targetRole?: AppUserRole): Promise<{ success: boolean; error?: string; targetUrl?: string }> => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const email = cred.user.email || '';
      const { cred: testCred, isDeactivated } = findActiveCredentialByIdentifier(email);
      if (isDeactivated && testCred) {
        const errorMsg = `🚫 Credential (${testCred.memberId}) is currently DEACTIVATED by the Super Admin in the Admin Panel.`;
        setAuthError(errorMsg);
        return { success: false, error: errorMsg };
      }
      let isSuper = isSuperAdminEmailAddress(email) || (await verifySuperAdminInFirestore(cred.user.uid, email || undefined));
      
      let assignedRole: AppUserRole = isSuper ? 'super-admin' : (targetRole || 'user');
      let targetUrl = isSuper ? '/super-admin' : (assignedRole === 'owner' || assignedRole === 'admin' ? '/admin' : '/menu');

      if (isSuperAdminEmailAddress(email)) {
        assignedRole = 'super-admin';
        isSuper = true;
        targetUrl = '/super-admin';
      } else if (testCred) {
        assignedRole = testCred.role;
        isSuper = testCred.role === 'super-admin';
        targetUrl = testCred.targetUrl || '/admin';
      } else if (targetRole) {
        assignedRole = targetRole;
      }

      // Persist user in Firestore
      try {
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          email: email,
          displayName: cred.user.displayName || email.split('@')[0],
          role: assignedRole,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (e) {
        console.warn('Firestore user write skipped in offline/client mode', e);
      }

      const profile: UserProfile = {
        uid: cred.user.uid,
        name: cred.user.displayName || testCred?.name || 'Google User',
        email: email,
        avatarUrl: cred.user.photoURL || undefined,
        role: isSuper ? 'super-admin' : assignedRole,
        isSuperAdmin: isSuper,
        isVerified: true,
        memberId: testCred?.memberId || 'OWN-000'
      };

      setUser(profile);
      localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));

      // Sync staff session for operational panel gates
      localStorage.setItem('shk_active_staff_session', JSON.stringify({
        memberId: profile.memberId || 'OWN-000',
        name: profile.name,
        email: profile.email,
        role: profile.role,
        tenantId: testCred?.tenantId || 'sri-harivansh',
        authenticatedVia: 'google-oauth',
        authenticatedAt: new Date().toISOString()
      }));

      try {
        const idToken = await cred.user.getIdToken();
        const sessionRes = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, tenantId: testCred?.tenantId || 'sri-harivansh' })
        });
        if (sessionRes.ok) {
          const sessionJson = await sessionRes.json();
          if (sessionJson?.token) setStoredSessionToken(sessionJson.token);
        }
      } catch {
        // Non-blocking
      }

      setIsAuthModalOpen(false);
      return { success: true, targetUrl };
    } catch (err: any) {
      let errorMsg = err.message || 'Google sign in cancelled or failed';
      const code = err.code || '';
      
      if (code === 'auth/unauthorized-domain' || err.message?.includes('unauthorized-domain')) {
        errorMsg = 'Firebase Domain Not Authorized: Please add this deployment URL to Firebase Console > Authentication > Settings > Authorized domains. In the meantime, you can use Email Sign-In or Staff PIN.';
      } else if (code === 'auth/popup-blocked') {
        errorMsg = 'Google Sign-In popup was blocked by your browser. Please allow popups for this site or use Staff PIN.';
      } else if (code === 'auth/popup-closed-by-user') {
        errorMsg = 'Google Sign-In was closed before completing. Click to try again.';
      } else if (code === 'auth/cancelled-popup-request') {
        errorMsg = 'Google Sign-In request was cancelled.';
      } else if (code === 'auth/operation-not-allowed') {
        errorMsg = 'Google sign-in provider is disabled. Please enable Google in Firebase Console > Authentication > Sign-in method.';
      }

      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  // 4. Quick Demo/Staff Switcher (Authentic Verified Role Simulator for All Personas)
  const quickSignInAs = async (roleOrId: string): Promise<{ success: boolean; error?: string; targetUrl?: string }> => {
    const allCreds = getMergedTestCredentials();
    const cred = allCreds.find(c => 
      c.id === roleOrId || 
      c.role === roleOrId || 
      c.email.toLowerCase() === roleOrId.toLowerCase() ||
      (roleOrId === 'customer' && c.role === 'user')
    ) || allCreds[0];

    return signInWithTestCredential(cred.id);
  };

  // 5. Sign In directly using one of the Test Credentials (respects Active / Deactivated status)
  const signInWithTestCredential = async (credentialId: string): Promise<{ success: boolean; error?: string; targetUrl?: string }> => {
    const allCreds = getMergedTestCredentials();
    const cred = allCreds.find(c => c.id === credentialId) || allCreds[0];

    if (cred.status === 'deactivated') {
      const err = `This test credential (${cred.memberId} - ${cred.title}) has been DEACTIVATED by the Super Admin in the Admin Panel. Please reactivate it to test.`;
      setAuthError(err);
      return { success: false, error: err };
    }

    const profile: UserProfile = {
      uid: `test-${cred.id}`,
      name: cred.name,
      email: cred.email,
      role: cred.role,
      isSuperAdmin: cred.role === 'super-admin',
      isVerified: true,
      memberId: cred.memberId,
      credentialId: cred.id,
      phone: '+91 98765 43210'
    };

    setUser(profile);
    localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));

    // Also sync active staff session so operational gates unlock automatically
    try {
      const tenantId = cred.tenantId || 'sri-harivansh';
      localStorage.setItem('shk_active_staff_session', JSON.stringify({
        memberId: cred.memberId,
        name: cred.name,
        email: cred.email,
        role: cred.role,
        tenantId,
        authenticatedVia: 'password',
        authenticatedAt: new Date().toISOString()
      }));
      localStorage.setItem('sri_harivansh_active_tenant', tenantId);
    } catch {
      // ignore
    }

    // Exchange real credential against backend login to obtain signed HMAC Bearer token
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cred.memberId || cred.email, password: cred.password })
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.token) setStoredSessionToken(json.token);
      }
    } catch {
      // ignore
    }

    setIsAuthModalOpen(false);
    return { success: true, targetUrl: cred.targetUrl };
  };

  // 6. Legacy Methods for Compatibility
  const login = (email: string, name?: string, phone?: string) => {
    const isSuper = isSuperAdminEmailAddress(email);
    const profile: UserProfile = {
      uid: `user-${Date.now().toString(36)}`,
      name: name || email.split('@')[0],
      email,
      phone: phone || '+91 98765 43210',
      role: isSuper ? 'super-admin' : 'user',
      isSuperAdmin: isSuper,
      isVerified: true
    };
    setUser(profile);
    localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));
    setIsAuthModalOpen(false);
  };

  const loginWithGoogle = (email: string, name: string, avatarUrl: string) => {
    const isSuper = isSuperAdminEmailAddress(email);
    const profile: UserProfile = {
      uid: `user-g-${Date.now().toString(36)}`,
      name,
      email,
      avatarUrl,
      role: isSuper ? 'super-admin' : 'user',
      isSuperAdmin: isSuper,
      isVerified: true
    };
    setUser(profile);
    localStorage.setItem('sri_harivansh_user', JSON.stringify(profile));
    setIsAuthModalOpen(false);
  };

  const logout = async () => {
    try {
      const tokenHeaders = getAuthHeaders(false);
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: tokenHeaders,
      }).catch(() => {});
      await signOut(auth);
    } catch {
      // ignore
    }
    clearStoredSessionToken();
    setUser(null);
    setAuthError(null);
    clearAllAuthAndSessionStorage();
  };

  // Loyalty Points
  const addPoints = (points: number, description: string, orderId?: string) => {
    const logId = `pt-${Math.random().toString(36).substring(2, 9)}`;
    const today = new Date().toISOString().split('T')[0];
    
    const newLog: PointsLog = {
      id: logId,
      date: today,
      points,
      type: 'add',
      description,
      orderId
    };

    setLoyaltyPoints(prev => {
      const nextPoints = prev + points;
      localStorage.setItem('sri_harivansh_points', nextPoints.toString());
      return nextPoints;
    });

    setPointsHistory(prev => {
      const nextHistory = [newLog, ...prev];
      localStorage.setItem('sri_harivansh_points_history', JSON.stringify(nextHistory));
      return nextHistory;
    });
  };

  const redeemPoints = (points: number, description: string): boolean => {
    if (loyaltyPoints < points) return false;

    const logId = `pt-${Math.random().toString(36).substring(2, 9)}`;
    const today = new Date().toISOString().split('T')[0];

    const newLog: PointsLog = {
      id: logId,
      date: today,
      points,
      type: 'redeem',
      description
    };

    setLoyaltyPoints(prev => {
      const nextPoints = prev - points;
      localStorage.setItem('sri_harivansh_points', nextPoints.toString());
      return nextPoints;
    });

    setPointsHistory(prev => {
      const nextHistory = [newLog, ...prev];
      localStorage.setItem('sri_harivansh_points_history', JSON.stringify(nextHistory));
      return nextHistory;
    });

    return true;
  };

  return (
    <AuthContext.Provider value={{
      user,
      firebaseUser,
      loyaltyPoints,
      pointsHistory,
      isAuthModalOpen,
      setIsAuthModalOpen,
      isFirebaseReady,
      isSuperAdmin: user?.isSuperAdmin || user?.role === 'super-admin',
      authError,
      clearAuthError,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      signInWithGooglePopup,
      quickSignInAs,
      signInWithTestCredential,
      login,
      loginWithGoogle,
      logout,
      addPoints,
      redeemPoints
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const useOptionalAuth = () => useContext(AuthContext);
