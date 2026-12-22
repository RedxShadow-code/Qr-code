/**
 * Staff Roster & Multi-Panel Security Service
 * 
 * Manages authorized staff members for each restaurant tenant.
 * Provides verification for:
 * 1. Google Gmail ID authentication (verified against the Owner's roster)
 * 2. Member ID + Employee Password / Owner PIN login
 * 3. Employee self-service password reset via their authorized Google Gmail ID
 */

export type StaffPanelRole = 'manager' | 'kitchen' | 'dispatch' | 'cashier' | 'owner' | 'super-admin' | 'waiter';

import { TEST_CREDENTIALS } from '../data/testCredentials';

function getEffectiveTestCredentials() {
  try {
    const rawCustom = localStorage.getItem('shk_custom_test_credentials_v1');
    const customList = rawCustom ? JSON.parse(rawCustom) : [];
    const rawOverrides = localStorage.getItem('shk_test_credentials_status_overrides_v1');
    const overrides = rawOverrides ? JSON.parse(rawOverrides) : {};
    
    const all = [...customList, ...TEST_CREDENTIALS];
    return all.map(c => ({
      ...c,
      status: overrides[c.id] || c.status || 'active'
    }));
  } catch {
    return TEST_CREDENTIALS.map(c => ({ ...c, status: 'active' }));
  }
}

export interface StaffMember {
  id: string;
  memberId: string; // Set by owner (e.g. 'MGR-701', 'KTC-402', 'CAP-301', 'CSH-201', 'OWN-101', 'ADM-001', 'SRV-505')
  name: string;
  email: string; // Authorized Google Gmail ID
  role: StaffPanelRole;
  panelUrl: string; // '/manager', '/kitchen', '/dispatch', '/cashier', '/owner', '/super-admin'
  pin: string; // 4-digit PIN set by owner
  password: string; // Password set by employee
  isPasswordSet: boolean;
  status: 'active' | 'suspended';
  createdAt: string;
  lastLoginAt?: string;
  resetCode?: string;
  resetCodeExpiresAt?: number;
}

// Initial pre-configured staff roster for Sri Harivansh Kitchens
const DEFAULT_STAFF_ROSTER: StaffMember[] = [
  {
    id: 'staff-super-admin-1',
    memberId: 'ADM-001',
    name: 'Sri Harivansh (Platform Master)',
    email: 'admin@sriharivansh.com',
    role: 'super-admin',
    panelUrl: '/super-admin',
    pin: '9999',
    password: 'Admin@2026Master',
    isPasswordSet: true,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'staff-owner-1',
    memberId: 'OWN-101',
    name: 'Sri Harivansh (Owner)',
    email: 'owner.sriharivansh@gmail.com',
    role: 'owner',
    panelUrl: '/owner',
    pin: '1234',
    password: 'Owner@2026',
    isPasswordSet: true,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'staff-mgr-1',
    memberId: 'MGR-701',
    name: 'Ramesh Sharma (Operations Manager)',
    email: 'ramesh.manager@gmail.com',
    role: 'manager',
    panelUrl: '/manager',
    pin: '4321',
    password: 'Manager@2026',
    isPasswordSet: true,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'staff-ktc-1',
    memberId: 'KTC-402',
    name: 'Chef Govind Maharaj (Head Chef)',
    email: 'govind.chef@gmail.com',
    role: 'kitchen',
    panelUrl: '/kitchen',
    pin: '0000',
    password: 'Kitchen@2026',
    isPasswordSet: true,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'staff-dsp-1',
    memberId: 'CAP-301',
    name: 'Suresh Verma (Floor Captain)',
    email: 'suresh.captain@gmail.com',
    role: 'dispatch',
    panelUrl: '/dispatch',
    pin: '2222',
    password: 'Captain@2026',
    isPasswordSet: true,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'staff-csh-1',
    memberId: 'CSH-201',
    name: 'Pooja Patel (Front Cashier)',
    email: 'pooja.cashier@gmail.com',
    role: 'cashier',
    panelUrl: '/cashier',
    pin: '1111',
    password: 'Cashier@2026',
    isPasswordSet: true,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'staff-srv-1',
    memberId: 'SRV-505',
    name: 'Arjun Kumar (Service Attendant)',
    email: 'waiter.arjun@gmail.com',
    role: 'waiter',
    panelUrl: '/menu?table=T-4',
    pin: '5555',
    password: 'Waiter@2026',
    isPasswordSet: true,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

function getStorageKey(tenantId: string): string {
  return `shk_staff_roster_${tenantId || 'sri-harivansh'}`;
}

/**
 * Retrieves the staff roster for a restaurant tenant
 */
export function getStaffRoster(tenantId: string): StaffMember[] {
  const key = getStorageKey(tenantId);
  const data = localStorage.getItem(key);
  if (!data) {
    // Seed default roster
    localStorage.setItem(key, JSON.stringify(DEFAULT_STAFF_ROSTER));
    return DEFAULT_STAFF_ROSTER;
  }
  try {
    const existing: StaffMember[] = JSON.parse(data);
    // Merge any missing default members (like ADM-001 or SRV-505)
    let updated = false;
    DEFAULT_STAFF_ROSTER.forEach(defMember => {
      if (!existing.some(m => m.memberId.toUpperCase() === defMember.memberId.toUpperCase())) {
        existing.push(defMember);
        updated = true;
      }
    });
    if (updated) {
      localStorage.setItem(key, JSON.stringify(existing));
    }
    return existing;
  } catch (err) {
    console.error('Failed to parse staff roster:', err);
    return DEFAULT_STAFF_ROSTER;
  }
}

/**
 * Saves the staff roster for a restaurant tenant
 */
export function saveStaffRoster(tenantId: string, roster: StaffMember[]): void {
  const key = getStorageKey(tenantId);
  localStorage.setItem(key, JSON.stringify(roster));
}

/**
 * Adds a new staff member to the restaurant roster (set from the Owner Panel)
 */
export function addStaffMember(
  tenantId: string,
  staff: {
    memberId: string;
    name: string;
    email: string;
    role: StaffPanelRole;
    pin: string;
    password?: string;
  }
): { success: boolean; error?: string; member?: StaffMember } {
  const roster = getStaffRoster(tenantId);

  // Validate Member ID uniqueness
  const cleanMemberId = staff.memberId.trim().toUpperCase();
  if (!cleanMemberId) {
    return { success: false, error: 'Member ID is required (e.g. MGR-702, KTC-405).' };
  }
  if (roster.some(m => m.memberId.toUpperCase() === cleanMemberId)) {
    return { success: false, error: `Member ID "${cleanMemberId}" already exists. Please pick a unique ID.` };
  }

  // Validate Google Gmail ID
  const cleanEmail = staff.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'A valid Google Gmail address is required for owner verification.' };
  }

  const roleToUrlMap: Record<StaffPanelRole, string> = {
    manager: '/manager',
    kitchen: '/kitchen',
    dispatch: '/dispatch',
    cashier: '/cashier',
    owner: '/owner',
    'super-admin': '/super-admin',
    waiter: '/waiter'
  };

  const newMember: StaffMember = {
    id: `staff-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    memberId: cleanMemberId,
    name: staff.name.trim(),
    email: cleanEmail,
    role: staff.role,
    panelUrl: roleToUrlMap[staff.role] || `/${staff.role}`,
    pin: staff.pin.trim() || '1234',
    password: staff.password?.trim() || 'Staff@2026',
    isPasswordSet: Boolean(staff.password?.trim()),
    status: 'active',
    createdAt: new Date().toISOString()
  };

  roster.push(newMember);
  saveStaffRoster(tenantId, roster);
  return { success: true, member: newMember };
}

/**
 * Updates an existing staff member in the roster
 */
export function updateStaffMember(
  tenantId: string,
  memberId: string,
  updates: Partial<Omit<StaffMember, 'id' | 'memberId' | 'createdAt'>>
): { success: boolean; error?: string } {
  const roster = getStaffRoster(tenantId);
  const index = roster.findIndex(m => m.memberId.toUpperCase() === memberId.toUpperCase());
  if (index === -1) {
    return { success: false, error: 'Staff member not found.' };
  }

  roster[index] = {
    ...roster[index],
    ...updates,
    email: updates.email ? updates.email.trim().toLowerCase() : roster[index].email
  };

  saveStaffRoster(tenantId, roster);
  return { success: true };
}

/**
 * Deletes a staff member from the roster
 */
export function deleteStaffMember(tenantId: string, memberId: string): { success: boolean; error?: string } {
  const roster = getStaffRoster(tenantId);
  const filtered = roster.filter(m => m.memberId.toUpperCase() !== memberId.toUpperCase());
  if (filtered.length === roster.length) {
    return { success: false, error: 'Staff member not found.' };
  }
  saveStaffRoster(tenantId, filtered);
  return { success: true };
}

/**
 * Verifies a Google Gmail ID against the Owner's staff roster for a target role/panel
 */
export function verifyStaffByGoogleEmail(
  tenantId: string,
  googleEmail: string,
  expectedRole?: StaffPanelRole
): { verified: boolean; member?: StaffMember; error?: string } {
  const roster = getStaffRoster(tenantId);
  const cleanEmail = googleEmail.trim().toLowerCase();

  // Find matching staff member by email
  let member = roster.find(m => m.email.toLowerCase() === cleanEmail);
  if (!member) {
    const testCreds = getEffectiveTestCredentials();
    const testMatch = testCreds.find(c => c.email.toLowerCase() === cleanEmail);
    if (testMatch) {
      if (testMatch.status === 'deactivated') {
        return {
          verified: false,
          error: `Google Gmail account (${cleanEmail}) has been DEACTIVATED by the Super Admin in the Admin Panel.`
        };
      }
      const mappedRole = (['manager', 'kitchen', 'dispatch', 'cashier', 'owner', 'super-admin', 'waiter'].includes(testMatch.role)
        ? testMatch.role
        : 'owner') as StaffPanelRole;
      member = {
        id: testMatch.id,
        memberId: testMatch.memberId,
        name: testMatch.name,
        email: testMatch.email,
        role: mappedRole,
        panelUrl: testMatch.targetUrl,
        pin: testMatch.pin,
        password: testMatch.password,
        isPasswordSet: true,
        status: 'active',
        createdAt: new Date().toISOString()
      };
    } else {
      return {
        verified: false,
        error: `Google Gmail ID "${cleanEmail}" is not authorized in this restaurant's staff roster. Please request the Owner or Super Admin to authorize your Gmail ID.`
      };
    }
  }

  if (member.status === 'suspended') {
    return {
      verified: false,
      error: `Your staff account (${member.memberId}) has been suspended by the restaurant owner. Contact the owner.`
    };
  }

  // If role is specified, check if member's role matches or if owner/super-admin
  if (expectedRole && expectedRole !== 'owner' && expectedRole !== 'super-admin') {
    // Owner and Super-Admin can access all panels
    if (member.role !== expectedRole && member.role !== 'owner' && member.role !== 'super-admin') {
      return {
        verified: false,
        error: `Your authorized role is "${member.role.toUpperCase()}" (Member ID: ${member.memberId}), which does not have permission for the /${expectedRole} panel.`
      };
    }
  }

  // Update last login
  updateStaffMember(tenantId, member.memberId, { lastLoginAt: new Date().toISOString() });

  return { verified: true, member };
}

/**
 * Verifies Member ID + Password or PIN
 */
export function verifyStaffCredentials(
  tenantId: string,
  memberId: string,
  passwordOrPin: string,
  expectedRole?: StaffPanelRole
): { verified: boolean; member?: StaffMember; error?: string } {
  const roster = getStaffRoster(tenantId);
  const cleanId = memberId.trim().toUpperCase();
  const inputCred = passwordOrPin.trim();

  let member = roster.find(
    m => m.memberId.toUpperCase() === cleanId || m.email.toLowerCase() === cleanId.toLowerCase()
  );
  if (!member) {
    const testCreds = getEffectiveTestCredentials();
    const testMatch = testCreds.find(
      c => c.memberId.toUpperCase() === cleanId || c.email.toLowerCase() === cleanId.toLowerCase()
    );

    if (testMatch) {
      if (testMatch.status === 'deactivated') {
        return {
          verified: false,
          error: `This test credential (${testMatch.memberId} - ${testMatch.title}) has been DEACTIVATED by the Super Admin in the Admin Panel.`
        };
      }

      const pwdMatch = testMatch.password && testMatch.password === inputCred;
      const pinMatch = testMatch.pin && testMatch.pin === inputCred;

      if (!pwdMatch && !pinMatch) {
        return {
          verified: false,
          error: `Incorrect Password or Staff PIN for test account "${testMatch.memberId}".`
        };
      }

      const mappedRole = (['manager', 'kitchen', 'dispatch', 'cashier', 'owner', 'super-admin', 'waiter'].includes(testMatch.role)
        ? testMatch.role
        : 'manager') as StaffPanelRole;

      if (expectedRole && expectedRole !== 'owner' && expectedRole !== 'super-admin') {
        if (mappedRole !== expectedRole && mappedRole !== 'owner' && mappedRole !== 'super-admin') {
          return {
            verified: false,
            error: `Member ID ${cleanId} belongs to role "${mappedRole}", which cannot access /${expectedRole}.`
          };
        }
      }

      return {
        verified: true,
        member: {
          id: testMatch.id,
          memberId: testMatch.memberId,
          name: testMatch.name,
          email: testMatch.email,
          role: mappedRole,
          panelUrl: testMatch.targetUrl,
          pin: testMatch.pin,
          password: testMatch.password,
          isPasswordSet: true,
          status: 'active',
          createdAt: new Date().toISOString()
        }
      };
    }

    return {
      verified: false,
      error: `No staff member found with Member ID or Email "${memberId}". Check with your Restaurant Owner or use Test Accounts.`
    };
  }

  if (member.status === 'suspended') {
    return {
      verified: false,
      error: `Your staff account (${member.memberId}) has been suspended by the restaurant owner.`
    };
  }

  // Super-admin and owner have universal panel access
  if (expectedRole && expectedRole !== 'owner' && expectedRole !== 'super-admin') {
    if (member.role !== expectedRole && member.role !== 'owner' && member.role !== 'super-admin') {
      return {
        verified: false,
        error: `Member ID ${cleanId} belongs to role "${member.role}", which cannot access /${expectedRole}.`
      };
    }
  }

  // Check against password OR PIN
  const passwordMatch = member.password && member.password === inputCred;
  const pinMatch = member.pin && member.pin === inputCred;

  if (!passwordMatch && !pinMatch) {
    return {
      verified: false,
      error: 'Invalid Password or Staff PIN. Enter your employee password or 4-digit PIN.'
    };
  }

  // Update last login
  updateStaffMember(tenantId, member.memberId, { lastLoginAt: new Date().toISOString() });

  return { verified: true, member };
}

/**
 * Initiates self-service password reset by employee using their registered Google Gmail ID
 */
export function requestPasswordResetByGmail(
  tenantId: string,
  memberId: string,
  googleEmail: string
): { success: boolean; resetCode?: string; error?: string } {
  const roster = getStaffRoster(tenantId);
  const cleanId = memberId.trim().toUpperCase();
  const cleanEmail = googleEmail.trim().toLowerCase();

  const member = roster.find(m => m.memberId.toUpperCase() === cleanId);
  if (!member) {
    return { success: false, error: `Member ID "${cleanId}" not recognized in this restaurant.` };
  }

  if (member.email.toLowerCase() !== cleanEmail) {
    return {
      success: false,
      error: `Google Gmail ID "${cleanEmail}" does not match the registered Gmail ID on file for Member ID ${cleanId}.`
    };
  }

  // Generate 6-digit verification code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes

  updateStaffMember(tenantId, member.memberId, {
    resetCode: code,
    resetCodeExpiresAt: expiresAt
  });

  return {
    success: true,
    resetCode: code
  };
}

/**
 * Confirms password reset with verification code and sets new employee password
 */
export function confirmPasswordResetWithCode(
  tenantId: string,
  memberId: string,
  code: string,
  newPassword: string
): { success: boolean; error?: string } {
  const roster = getStaffRoster(tenantId);
  const cleanId = memberId.trim().toUpperCase();
  const member = roster.find(m => m.memberId.toUpperCase() === cleanId);

  if (!member) {
    return { success: false, error: 'Staff member not found.' };
  }

  if (!member.resetCode || member.resetCode !== code.trim()) {
    return { success: false, error: 'Invalid verification code. Please check and try again.' };
  }

  if (member.resetCodeExpiresAt && Date.now() > member.resetCodeExpiresAt) {
    return { success: false, error: 'Verification code has expired. Please request a new one.' };
  }

  if (!newPassword || newPassword.length < 4) {
    return { success: false, error: 'Password must be at least 4 characters long.' };
  }

  updateStaffMember(tenantId, member.memberId, {
    password: newPassword,
    isPasswordSet: true,
    resetCode: undefined,
    resetCodeExpiresAt: undefined
  });

  return { success: true };
}

// Session state storage helper for staff authenticated session
const SESSION_KEY = 'shk_active_staff_session';

export interface ActiveStaffSession {
  memberId: string;
  name: string;
  email: string;
  role: StaffPanelRole;
  tenantId: string;
  authenticatedVia: 'google' | 'password' | 'pin';
  authenticatedAt: string;
}

export function getActiveStaffSession(): ActiveStaffSession | null {
  const data = localStorage.getItem(SESSION_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function setActiveStaffSession(session: ActiveStaffSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearActiveStaffSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
