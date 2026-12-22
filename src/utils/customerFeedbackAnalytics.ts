export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';

export interface CustomerFeedbackRecord {
  id: string;
  tenantId: string;
  overallRating: number;
  foodRating?: number;
  serviceRating?: number;
  ambienceRating?: number;
  comment: string;
  customerName?: string;
  tableNumber?: string;
  visitTags?: string[];
  dishHighlights?: string[];
  status?: FeedbackStatus;
  ownerReply?: string;
  ownerReplyAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export const FEEDBACK_EXPERIENCE_TAGS: readonly string[] = [
  'Taste & Authenticity',
  'Attentive Service',
  'Portion Balance',
  'Cleanliness',
  'Wait Time',
  'Value for Money'
];

export const RATING_LABELS: Record<number, string> = {
  1: 'Needs Improvement',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Exceptional'
};

export interface CustomerFeedbackSummary {
  totalReviews: number;
  averageRating: number;
  averageFoodRating: number;
  averageServiceRating: number;
  fiveStarCount: number;
  needsAttentionCount: number;
  resolvedCount: number;
  ratingDistribution: Array<{ stars: number; count: number; pct: number }>;
}

export function summarizeCustomerFeedback(
  records: CustomerFeedbackRecord[]
): CustomerFeedbackSummary {
  const safeList = Array.isArray(records) ? records : [];
  const totalReviews = safeList.length;

  if (totalReviews === 0) {
    return {
      totalReviews: 0,
      averageRating: 0,
      averageFoodRating: 0,
      averageServiceRating: 0,
      fiveStarCount: 0,
      needsAttentionCount: 0,
      resolvedCount: 0,
      ratingDistribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0, pct: 0 }))
    };
  }

  let totalOverall = 0;
  let totalFood = 0;
  let foodCount = 0;
  let totalService = 0;
  let serviceCount = 0;
  let fiveStarCount = 0;
  let needsAttentionCount = 0;
  let resolvedCount = 0;

  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  safeList.forEach((item) => {
    const rating = Math.max(1, Math.min(5, Math.round(Number(item.overallRating) || 5)));
    totalOverall += rating;
    counts[rating] = (counts[rating] || 0) + 1;

    if (rating === 5) fiveStarCount += 1;
    if (rating <= 3 && item.status !== 'resolved') needsAttentionCount += 1;
    if (item.status === 'resolved' || item.status === 'reviewed') resolvedCount += 1;

    if (typeof item.foodRating === 'number' && item.foodRating >= 1 && item.foodRating <= 5) {
      totalFood += item.foodRating;
      foodCount += 1;
    }
    if (typeof item.serviceRating === 'number' && item.serviceRating >= 1 && item.serviceRating <= 5) {
      totalService += item.serviceRating;
      serviceCount += 1;
    }
  });

  return {
    totalReviews,
    averageRating: Number((totalOverall / totalReviews).toFixed(1)),
    averageFoodRating: foodCount > 0 ? Number((totalFood / foodCount).toFixed(1)) : Number((totalOverall / totalReviews).toFixed(1)),
    averageServiceRating: serviceCount > 0 ? Number((totalService / serviceCount).toFixed(1)) : Number((totalOverall / totalReviews).toFixed(1)),
    fiveStarCount,
    needsAttentionCount,
    resolvedCount,
    ratingDistribution: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: counts[stars] || 0,
      pct: Math.round(((counts[stars] || 0) / totalReviews) * 100)
    }))
  };
}

export function createSeedCustomerFeedback(tenantId: string): CustomerFeedbackRecord[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const nowMs = Date.now();
  return [
    {
      id: `fb_${safeTenant}_01`.replace(/[^a-zA-Z0-9_-]/g, '_'),
      tenantId: safeTenant,
      overallRating: 5,
      foodRating: 5,
      serviceRating: 5,
      ambienceRating: 5,
      comment:
        'The Royal Maharaja Thali tasted genuinely homemade and sattvic. Warm phulkas arrived right on time at Table 04.',
      customerName: 'Ananya Deshmukh',
      tableNumber: '04',
      visitTags: ['Taste & Authenticity', 'Attentive Service'],
      dishHighlights: ['Royal Maharaja Thali'],
      status: 'reviewed',
      ownerReply: 'Thank you Ananya! Chef Govind and our dining hosts appreciate your kind words.',
      ownerReplyAt: new Date(nowMs - 3 * 3600000).toISOString(),
      createdAt: new Date(nowMs - 5 * 3600000).toISOString(),
      updatedAt: new Date(nowMs - 3 * 3600000).toISOString()
    },
    {
      id: `fb_${safeTenant}_02`.replace(/[^a-zA-Z0-9_-]/g, '_'),
      tenantId: safeTenant,
      overallRating: 3,
      foodRating: 5,
      serviceRating: 3,
      ambienceRating: 4,
      comment:
        'Dal Baati Churma was extraordinary, though during the 8 PM rush we waited ~15 minutes for a second buttermilk serving.',
      customerName: 'Vikramaditya Joshi',
      tableNumber: '09',
      visitTags: ['Taste & Authenticity', 'Wait Time'],
      dishHighlights: ['Dal Baati Churma'],
      status: 'new',
      createdAt: new Date(nowMs - 95 * 60000).toISOString(),
      updatedAt: new Date(nowMs - 95 * 60000).toISOString()
    }
  ];
}
