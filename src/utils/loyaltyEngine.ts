export type LoyaltyTier = 'Bronze' | 'Silver' | 'Gold' | 'Royal';

export interface LoyaltyProgramConfig {
  enabled: boolean;
  pointsPer100Inr: number;
  redeemValuePerPoint: number; // Monetary value in tenant's base currency (INR base) per point
  minRedeemPoints: number;
  welcomeBonusPoints: number;
  maxBillDiscountPercent: number;
}

export interface LoyaltyMemberRecord {
  id: string;
  tenantId: string;
  phone: string;
  name: string;
  email?: string;
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  visitCount: number;
  totalSpent: number;
  tier: LoyaltyTier;
  lastVisitAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_LOYALTY_CONFIG: LoyaltyProgramConfig = {
  enabled: true,
  pointsPer100Inr: 10,
  redeemValuePerPoint: 1,
  minRedeemPoints: 25,
  welcomeBonusPoints: 50,
  maxBillDiscountPercent: 25,
};

export function normalizePhoneKey(phone: string): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits || String(phone || '').trim().toLowerCase();
}

export function computeLoyaltyTier(lifetimeEarned: number): LoyaltyTier {
  const pts = Math.max(0, Math.round(Number(lifetimeEarned) || 0));
  if (pts >= 2500) return 'Royal';
  if (pts >= 1000) return 'Gold';
  if (pts >= 300) return 'Silver';
  return 'Bronze';
}

export function getTierMultiplier(tier: LoyaltyTier): number {
  switch (tier) {
    case 'Royal':
      return 1.5;
    case 'Gold':
      return 1.25;
    case 'Silver':
      return 1.1;
    default:
      return 1;
  }
}

export function calculatePointsEarned(
  payableAmount: number,
  config: Partial<LoyaltyProgramConfig> = DEFAULT_LOYALTY_CONFIG,
  tier: LoyaltyTier = 'Bronze'
): number {
  const rate = Math.max(0, Number(config.pointsPer100Inr ?? DEFAULT_LOYALTY_CONFIG.pointsPer100Inr));
  const cleanAmount = Math.max(0, Number(payableAmount) || 0);
  if (cleanAmount <= 0 || rate <= 0) return 0;
  const basePoints = (cleanAmount / 100) * rate;
  const multiplier = getTierMultiplier(tier);
  return Math.max(1, Math.floor(basePoints * multiplier));
}

export function calculateMaxRedeemableDiscount(
  memberBalance: number,
  orderSubtotal: number,
  config: Partial<LoyaltyProgramConfig> = DEFAULT_LOYALTY_CONFIG
): {
  canRedeem: boolean;
  maxPointsUsable: number;
  maxDiscountAmount: number;
  reason?: string;
} {
  const merged = { ...DEFAULT_LOYALTY_CONFIG, ...config };
  const balance = Math.max(0, Math.floor(Number(memberBalance) || 0));
  const subtotal = Math.max(0, Number(orderSubtotal) || 0);

  if (!merged.enabled) {
    return { canRedeem: false, maxPointsUsable: 0, maxDiscountAmount: 0, reason: 'Loyalty program is paused.' };
  }
  if (balance < merged.minRedeemPoints) {
    return {
      canRedeem: false,
      maxPointsUsable: 0,
      maxDiscountAmount: 0,
      reason: `Minimum ${merged.minRedeemPoints} pts required to redeem (you have ${balance} pts).`,
    };
  }
  if (subtotal <= 0) {
    return { canRedeem: false, maxPointsUsable: 0, maxDiscountAmount: 0 };
  }

  const maxCapAmount = Math.floor((subtotal * Math.min(80, Math.max(5, merged.maxBillDiscountPercent))) / 100);
  const valuePerPoint = Math.max(0.1, Number(merged.redeemValuePerPoint) || 1);
  const pointsForMaxCap = Math.floor(maxCapAmount / valuePerPoint);
  const maxPointsUsable = Math.min(balance, pointsForMaxCap);
  const maxDiscountAmount = Math.floor(maxPointsUsable * valuePerPoint);

  if (maxPointsUsable <= 0 || maxDiscountAmount <= 0) {
    return { canRedeem: false, maxPointsUsable: 0, maxDiscountAmount: 0, reason: 'Order subtotal too low to redeem points.' };
  }

  return {
    canRedeem: true,
    maxPointsUsable,
    maxDiscountAmount,
  };
}
