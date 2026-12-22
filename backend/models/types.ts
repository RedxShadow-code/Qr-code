export type UserRole = 
  | 'super_admin' 
  | 'super-admin' 
  | 'owner' 
  | 'manager' 
  | 'kitchen' 
  | 'dispatch' 
  | 'cashier' 
  | 'waiter' 
  | 'user' 
  | 'guest';

export interface BackendUser {
  uid: string;
  email: string;
  password: string;
  pin?: string;
  name: string;
  role: UserRole;
  tenantId?: string;
  phone?: string;
  isSuperAdmin: boolean;
  isVerified: boolean;
  memberId?: string;
  status: 'active' | 'suspended';
  createdAt: string;
  updatedAt?: string;
}

export interface BackendTestCredential {
  id: string;
  title: string;
  category: 'Platform Admin' | 'Restaurant Management' | 'Kitchen & Floor' | 'Diner & Onboarding';
  role: UserRole;
  memberId: string;
  email: string;
  password: string;
  pin: string;
  name: string;
  targetUrl: string;
  badge: string;
  badgeColor: string;
  description: string;
  capabilities: string[];
  tenantId?: string;
  status: 'active' | 'deactivated';
  authType: 'without_gmail' | 'with_gmail' | 'both';
  isCustom: boolean;
  createdAt: string;
  creatorNote?: string;
}

export interface BackendTenant {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  status: 'active' | 'suspended' | 'provisioning';
  plan: 'starter' | 'pro' | 'enterprise';
  ownerName?: string;
  ownerEmail?: string;
  phone?: string;
  tableCount: number;
  categories: BackendCategory[];
  dishes: BackendDish[];
  createdAt: string;
  updatedAt?: string;
}

export interface BackendCategory {
  id: string;
  name: string;
  hindiName?: string;
  description: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface BackendDish {
  id: string;
  name: string;
  hindiName?: string;
  category: string;
  price: number;
  inStock: boolean;
  dietary?: string;
  isSignature?: boolean;
  spiciness?: number;
  description?: string;
  image?: string;
}

export interface BackendOrder {
  id: string;
  tenantId: string;
  tableNumber: number | string;
  customerName?: string;
  customerPhone?: string;
  userEmail?: string;
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
  }>;
  totalAmount: number;
  status: 'received' | 'preparing' | 'dispatched' | 'completed' | 'cancelled';
  serviceType: 'dine_in' | 'takeaway' | 'office_box';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BackendAuditLog {
  id: string;
  timestamp: string;
  tenantId: string;
  tenantName: string;
  actorName: string;
  actorEmail?: string;
  actorRole: 'super_admin' | 'owner' | 'kitchen' | 'manager' | 'staff' | 'system';
  actionType: string;
  actionTitle: string;
  targetEntity: string;
  severity: 'info' | 'warning' | 'critical';
  summary: string;
}
