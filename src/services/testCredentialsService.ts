import { TEST_CREDENTIALS, TestCredential } from '../data/testCredentials';
import { addStaffMember, getStaffRoster, saveStaffRoster, StaffMember, StaffPanelRole } from './staffRosterService';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getAuthHeaders } from '../utils/authHeaders';

export interface TestCredentialWithStatus extends TestCredential {
  status: 'active' | 'deactivated';
  isCustom?: boolean;
  authType?: 'without_gmail' | 'with_gmail' | 'both';
  createdAt?: string;
  creatorNote?: string;
}

const CUSTOM_CREDENTIALS_STORAGE_KEY = 'shk_custom_test_credentials_v1';
const STATUS_OVERRIDES_STORAGE_KEY = 'shk_test_credentials_status_overrides_v1';

/**
 * Retrieve status overrides for built-in or custom credentials
 */
export function getCredentialStatusOverrides(): Record<string, 'active' | 'deactivated'> {
  try {
    const raw = localStorage.getItem(STATUS_OVERRIDES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Save status overrides
 */
export function saveCredentialStatusOverrides(overrides: Record<string, 'active' | 'deactivated'>): void {
  localStorage.setItem(STATUS_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
}

/**
 * Retrieve all custom credentials created by the Super Admin
 */
export function getCustomTestCredentials(): TestCredentialWithStatus[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CREDENTIALS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Save custom credentials
 */
export function saveCustomTestCredentials(creds: TestCredentialWithStatus[]): void {
  localStorage.setItem(CUSTOM_CREDENTIALS_STORAGE_KEY, JSON.stringify(creds));
}

/**
 * Returns merged test credentials list (both default + custom created by Super Admin)
 * with their latest active/deactivated statuses applied.
 */
export function getMergedTestCredentials(): TestCredentialWithStatus[] {
  const overrides = getCredentialStatusOverrides();
  const customList = getCustomTestCredentials();

  // Map built-in test credentials
  const builtInWithStatus: TestCredentialWithStatus[] = TEST_CREDENTIALS.map(cred => {
    const status = overrides[cred.id] || 'active';
    return {
      ...cred,
      status,
      isCustom: false,
      authType: cred.email?.includes('gmail') ? 'both' : 'without_gmail'
    };
  });

  // Map custom credentials with any override
  const customWithStatus: TestCredentialWithStatus[] = customList.map(cred => {
    const status = overrides[cred.id] || cred.status || 'active';
    return {
      ...cred,
      status,
      isCustom: true
    };
  });

  return [...customWithStatus, ...builtInWithStatus];
}

/**
 * Find test credential by identifier (Email, Member ID, or Credential ID)
 * and check its active vs deactivated status.
 */
export function findActiveCredentialByIdentifier(identifier: string): {
  cred?: TestCredentialWithStatus;
  isDeactivated: boolean;
} {
  const clean = identifier.trim().toLowerCase();
  const allCreds = getMergedTestCredentials();
  const cred = allCreds.find(c => 
    c.memberId.toLowerCase() === clean || 
    c.email.toLowerCase() === clean ||
    c.id === identifier.trim()
  );

  if (!cred) {
    return { cred: undefined, isDeactivated: false };
  }

  return {
    cred,
    isDeactivated: cred.status === 'deactivated'
  };
}

/**
 * Creates a brand new test credential from the Super Admin Panel
 * Can be used with or without Gmail!
 */
export function createCustomTestCredential(params: {
  title: string;
  name: string;
  role: 'super-admin' | 'owner' | 'manager' | 'kitchen' | 'dispatch' | 'cashier' | 'waiter' | 'user';
  memberId?: string;
  email?: string;
  password?: string;
  pin?: string;
  tenantId?: string;
  authType?: 'without_gmail' | 'with_gmail' | 'both';
  description?: string;
  creatorNote?: string;
}): { success: boolean; credential?: TestCredentialWithStatus; error?: string } {
  try {
    const cleanRole = params.role;
    const cleanTitle = params.title.trim() || `${cleanRole.toUpperCase()} Test Account`;
    const cleanName = params.name.trim() || 'QA Test Engineer';
    const authType = params.authType || 'without_gmail';

    // Unique Member ID
    const randomCode = Math.floor(100 + Math.random() * 900);
    const rolePrefix = 
      cleanRole === 'super-admin' ? 'ADM' :
      cleanRole === 'owner' ? 'OWN' :
      cleanRole === 'manager' ? 'MGR' :
      cleanRole === 'kitchen' ? 'KTC' :
      cleanRole === 'dispatch' ? 'CAP' :
      cleanRole === 'cashier' ? 'CSH' :
      cleanRole === 'waiter' ? 'SRV' : 'USR';

    const memberId = (params.memberId?.trim() || `${rolePrefix}-TST-${randomCode}`).toUpperCase();

    // Email
    const defaultEmail = authType === 'without_gmail' 
      ? `test.${memberId.toLowerCase()}@platform.local`
      : `test.${memberId.toLowerCase()}@gmail.com`;
    const email = (params.email?.trim() || defaultEmail).toLowerCase();

    // Password & PIN
    const password = params.password?.trim() || 'Test@2026';
    const pin = params.pin?.trim() || String(Math.floor(1000 + Math.random() * 9000));

    // Target URL
    const roleToUrlMap: Record<string, string> = {
      'super-admin': '/super-admin',
      'owner': '/owner',
      'manager': '/manager',
      'kitchen': '/kitchen',
      'dispatch': '/dispatch',
      'cashier': '/cashier',
      'waiter': '/menu',
      'user': '/menu'
    };

    const targetUrl = roleToUrlMap[cleanRole] || '/admin';

    // Target Tenant
    const tenantId = params.tenantId || 'sri-harivansh';

    const newCred: TestCredentialWithStatus = {
      id: `custom-cred-${Date.now()}-${randomCode}`,
      title: cleanTitle,
      category: cleanRole === 'super-admin' ? 'Platform Admin' :
                ['owner', 'manager', 'cashier'].includes(cleanRole) ? 'Restaurant Management' :
                ['kitchen', 'dispatch', 'waiter'].includes(cleanRole) ? 'Kitchen & Floor' : 'Diner & Onboarding',
      role: cleanRole,
      memberId,
      email,
      password,
      pin,
      name: cleanName,
      targetUrl,
      badge: `${cleanRole.toUpperCase()} (Test)`,
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      description: params.description?.trim() || `Custom test credential created by Super Admin for testing ${authType === 'without_gmail' ? 'without Gmail' : 'with/without Gmail'}.`,
      capabilities: [
        `Direct access to ${targetUrl}`,
        `Login via Member ID (${memberId}) + Password/PIN`,
        authType !== 'without_gmail' ? `Login via Email (${email})` : 'No Gmail required for verification',
        'Can be deactivated/reactivated instantly from Super Admin Panel'
      ],
      tenantId,
      status: 'active',
      isCustom: true,
      authType,
      createdAt: new Date().toISOString(),
      creatorNote: params.creatorNote
    };

    // Save into custom list
    const currentCustom = getCustomTestCredentials();
    const updatedCustom = [newCred, ...currentCustom];
    saveCustomTestCredentials(updatedCustom);

    // Sync into backend API
    fetch('/api/auth/credentials', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        id: newCred.id,
        title: newCred.title,
        name: newCred.name,
        role: newCred.role,
        memberId: newCred.memberId,
        email: newCred.email,
        password: newCred.password,
        pin: newCred.pin,
        tenantId: newCred.tenantId,
        authType: newCred.authType,
        description: newCred.description,
        creatorNote: newCred.creatorNote
      })
    }).catch(err => console.warn('[Credentials] Backend sync error:', err));

    // Sync into Firestore test_credentials collection
    try {
      setDoc(doc(db, 'test_credentials', newCred.id), {
        ...newCred,
        updatedAt: new Date().toISOString()
      }, { merge: true }).catch(err => console.warn('[Credentials] Firestore sync error:', err));
    } catch {
      // offline / safe fallback
    }

    // Sync into staff roster service for the target tenant
    try {
      const rosterRole = (['manager', 'kitchen', 'dispatch', 'cashier', 'owner', 'super-admin', 'waiter'].includes(cleanRole)
        ? cleanRole
        : 'manager') as StaffPanelRole;

      addStaffMember(tenantId, {
        memberId,
        name: cleanName,
        email,
        role: rosterRole,
        pin,
        password
      });
    } catch (e) {
      console.warn('Could not auto-register in staff roster service:', e);
    }

    return { success: true, credential: newCred };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to create custom test credential' };
  }
}

/**
 * Activates or deactivates a test credential from the Super Admin Panel
 */
export function setTestCredentialStatus(
  credentialId: string, 
  newStatus: 'active' | 'deactivated'
): { success: boolean; error?: string } {
  try {
    // 1. Update status overrides map
    const overrides = getCredentialStatusOverrides();
    overrides[credentialId] = newStatus;
    saveCredentialStatusOverrides(overrides);

    // 2. Also update in custom list if custom
    const customList = getCustomTestCredentials();
    const customIdx = customList.findIndex(c => c.id === credentialId);
    if (customIdx !== -1) {
      customList[customIdx].status = newStatus;
      saveCustomTestCredentials(customList);
    }

    // 3. Sync into backend API
    fetch(`/api/auth/credentials/${encodeURIComponent(credentialId)}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status: newStatus })
    }).catch(err => console.warn('[Credentials] Backend status sync error:', err));

    // 4. Sync into Firestore
    try {
      setDoc(doc(db, 'test_credentials', credentialId), {
        id: credentialId,
        status: newStatus,
        updatedAt: new Date().toISOString()
      }, { merge: true }).catch(err => console.warn('[Credentials] Firestore status sync error:', err));
    } catch {
      // safe fallback
    }

    // 5. Find matching credential to sync with staff roster
    const allCreds = getMergedTestCredentials();
    const target = allCreds.find(c => c.id === credentialId);
    if (target && target.tenantId && target.memberId) {
      try {
        const roster = getStaffRoster(target.tenantId);
        const memberIdx = roster.findIndex(m => m.memberId.toUpperCase() === target.memberId.toUpperCase());
        if (memberIdx !== -1) {
          roster[memberIdx].status = newStatus === 'active' ? 'active' : 'suspended';
          saveStaffRoster(target.tenantId, roster);
        }
      } catch (e) {
        console.warn('Roster sync error during status toggle:', e);
      }
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to toggle status' };
  }
}

/**
 * Deletes a custom test credential
 */
export function deleteCustomTestCredential(credentialId: string): { success: boolean; error?: string } {
  try {
    const customList = getCustomTestCredentials();
    const filtered = customList.filter(c => c.id !== credentialId);
    saveCustomTestCredentials(filtered);

    const overrides = getCredentialStatusOverrides();
    delete overrides[credentialId];
    saveCredentialStatusOverrides(overrides);

    // Backend delete
    fetch(`/api/auth/credentials/${encodeURIComponent(credentialId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(false)
    }).catch(err => console.warn('[Credentials] Backend delete error:', err));

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to delete credential' };
  }
}

/**
 * Verifies if a given credential is valid and ACTIVE (rejects deactivated credentials)
 */
export function verifyTestCredentialLogin(
  identifier: string,
  secret: string
): { success: boolean; credential?: TestCredentialWithStatus; error?: string } {
  const cleanId = identifier.trim().toLowerCase();
  const cleanSecret = secret.trim();

  const allCreds = getMergedTestCredentials();
  const matched = allCreds.find(c => 
    c.memberId.toLowerCase() === cleanId || 
    c.email.toLowerCase() === cleanId
  );

  if (!matched) {
    return {
      success: false,
      error: `No test credential found matching Member ID or Email "${identifier}".`
    };
  }

  if (matched.status === 'deactivated') {
    return {
      success: false,
      error: `This test credential (${matched.memberId} - ${matched.title}) has been DEACTIVATED by the Super Admin in the Admin Panel.`
    };
  }

  const matchesPassword = matched.password === cleanSecret;
  const matchesPin = matched.pin === cleanSecret;

  if (!matchesPassword && !matchesPin) {
    return {
      success: false,
      error: `Incorrect Password or PIN for test credential "${matched.memberId}".`
    };
  }

  return { success: true, credential: matched };
}
