import {
  subscribeToCustomerFeedback,
  upsertCustomerFeedbackInFirestore
} from './firebaseSyncService';
import {
  createSeedCustomerFeedback,
  type CustomerFeedbackRecord,
  type FeedbackStatus
} from '../utils/customerFeedbackAnalytics';

const FEEDBACK_CACHE_PREFIX = 'shk_customer_feedback_v1_';

function getCacheKey(tenantId: string): string {
  return `${FEEDBACK_CACHE_PREFIX}${tenantId || 'sri-harivansh'}`;
}

export function getCachedCustomerFeedback(tenantId: string): CustomerFeedbackRecord[] | null {
  try {
    const raw = localStorage.getItem(getCacheKey(tenantId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedCustomerFeedback(
  tenantId: string,
  records: CustomerFeedbackRecord[]
): void {
  try {
    localStorage.setItem(getCacheKey(tenantId), JSON.stringify(records));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getOrSeedCustomerFeedback(tenantId: string): CustomerFeedbackRecord[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const cached = getCachedCustomerFeedback(safeTenant);
  if (cached && cached.length > 0) return cached;
  const seeded = createSeedCustomerFeedback(safeTenant);
  saveCachedCustomerFeedback(safeTenant, seeded);
  return seeded;
}

function persistFeedbackNonBlocking(tenantId: string, record: CustomerFeedbackRecord): void {
  void upsertCustomerFeedbackInFirestore(tenantId, record).catch((err) => {
    console.warn('[CustomerFeedbackService] Firestore sync skipped/deferred:', err);
  });
}

export interface SubmitPostMealFeedbackInput {
  overallRating: number;
  foodRating?: number;
  serviceRating?: number;
  ambienceRating?: number;
  comment: string;
  customerName?: string;
  tableNumber?: string;
  visitTags?: string[];
  dishHighlights?: string[];
}

export function buildNewFeedbackRecord(
  tenantId: string,
  input: SubmitPostMealFeedbackInput,
  now: Date = new Date()
): CustomerFeedbackRecord {
  const safeTenant = tenantId || 'sri-harivansh';
  const nowIso = now.toISOString();
  const id = `fb_${safeTenant}_${now.getTime()}_${Math.floor(Math.random() * 900 + 100)}`
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);

  const clamp = (val?: number) =>
    val === undefined ? undefined : Math.max(1, Math.min(5, Math.round(Number(val) || 5)));

  const record: CustomerFeedbackRecord = {
    id,
    tenantId: safeTenant,
    overallRating: Math.max(1, Math.min(5, Math.round(Number(input.overallRating) || 5))),
    comment: input.comment.trim().slice(0, 1000),
    status: 'new',
    createdAt: nowIso,
    updatedAt: nowIso
  };

  if (input.foodRating !== undefined) record.foodRating = clamp(input.foodRating);
  if (input.serviceRating !== undefined) record.serviceRating = clamp(input.serviceRating);
  if (input.ambienceRating !== undefined) record.ambienceRating = clamp(input.ambienceRating);
  if (input.customerName && input.customerName.trim()) {
    record.customerName = input.customerName.trim().slice(0, 120);
  }
  if (input.tableNumber && input.tableNumber.trim()) {
    record.tableNumber = input.tableNumber.trim().slice(0, 40);
  }
  if (Array.isArray(input.visitTags) && input.visitTags.length > 0) {
    record.visitTags = input.visitTags.slice(0, 8);
  }
  if (Array.isArray(input.dishHighlights) && input.dishHighlights.length > 0) {
    record.dishHighlights = input.dishHighlights.slice(0, 12);
  }

  return record;
}

export function submitPostMealFeedback(
  tenantId: string,
  currentList: CustomerFeedbackRecord[],
  input: SubmitPostMealFeedbackInput
): { updatedList: CustomerFeedbackRecord[]; createdRecord: CustomerFeedbackRecord } {
  const createdRecord = buildNewFeedbackRecord(tenantId, input);
  const updatedList = [createdRecord, ...(currentList || [])];
  saveCachedCustomerFeedback(tenantId, updatedList);
  persistFeedbackNonBlocking(tenantId, createdRecord);
  return { updatedList, createdRecord };
}

export function replyToCustomerFeedback(
  tenantId: string,
  currentList: CustomerFeedbackRecord[],
  feedbackId: string,
  ownerReply: string
): CustomerFeedbackRecord[] {
  const nowIso = new Date().toISOString();
  let updatedTarget: CustomerFeedbackRecord | null = null;

  const updatedList = (currentList || []).map((item) => {
    if (item.id !== feedbackId) return item;
    updatedTarget = {
      ...item,
      ownerReply: ownerReply.trim().slice(0, 600),
      ownerReplyAt: nowIso,
      status: 'resolved',
      updatedAt: nowIso
    };
    return updatedTarget;
  });

  if (updatedTarget) {
    saveCachedCustomerFeedback(tenantId, updatedList);
    persistFeedbackNonBlocking(tenantId, updatedTarget);
  }

  return updatedList;
}

export function updateCustomerFeedbackStatus(
  tenantId: string,
  currentList: CustomerFeedbackRecord[],
  feedbackId: string,
  status: FeedbackStatus
): CustomerFeedbackRecord[] {
  const nowIso = new Date().toISOString();
  let updatedTarget: CustomerFeedbackRecord | null = null;

  const updatedList = (currentList || []).map((item) => {
    if (item.id !== feedbackId) return item;
    updatedTarget = {
      ...item,
      status,
      updatedAt: nowIso
    };
    return updatedTarget;
  });

  if (updatedTarget) {
    saveCachedCustomerFeedback(tenantId, updatedList);
    persistFeedbackNonBlocking(tenantId, updatedTarget);
  }

  return updatedList;
}

export { subscribeToCustomerFeedback };
