import React, { useEffect, useMemo, useState } from 'react';
import { Star, MessageSquareHeart, CheckCircle2, Reply } from 'lucide-react';
import { useOptionalMenu } from '../../context/MenuContext';
import {
  summarizeCustomerFeedback,
  type CustomerFeedbackRecord
} from '../../utils/customerFeedbackAnalytics';
import {
  getOrSeedCustomerFeedback,
  replyToCustomerFeedback,
  saveCachedCustomerFeedback,
  subscribeToCustomerFeedback,
  updateCustomerFeedbackStatus
} from '../../services/customerFeedbackService';

export interface OwnerFeedbackInboxCardProps {
  tenantId?: string;
  feedbackItems?: CustomerFeedbackRecord[];
  onFeedbackChange?: (items: CustomerFeedbackRecord[]) => void;
  className?: string;
}

type FeedbackFilterMode = 'all' | 'attention' | 'resolved';

export const OwnerFeedbackInboxCard: React.FC<OwnerFeedbackInboxCardProps> = ({
  tenantId: propTenantId,
  feedbackItems: propFeedbackItems,
  onFeedbackChange,
  className = ''
}) => {
  const menuCtx = useOptionalMenu();
  const effectiveTenantId = propTenantId || menuCtx?.activeTenant?.id || 'default';

  const [internalItems, setInternalItems] = useState<CustomerFeedbackRecord[]>(() =>
    propFeedbackItems ?? getOrSeedCustomerFeedback(effectiveTenantId)
  );
  const [filterMode, setFilterMode] = useState<FeedbackFilterMode>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);

  useEffect(() => {
    if (propFeedbackItems) {
      setInternalItems(propFeedbackItems);
    } else {
      setInternalItems(getOrSeedCustomerFeedback(effectiveTenantId));
    }
  }, [propFeedbackItems, effectiveTenantId]);

  useEffect(() => {
    if (propFeedbackItems) return;
    let isMounted = true;
    const unsubscribe = subscribeToCustomerFeedback(
      effectiveTenantId,
      (remoteRecords) => {
        if (!isMounted || remoteRecords.length === 0) return;
        setInternalItems((prev) => {
          const map = new Map<string, CustomerFeedbackRecord>();
          prev.forEach((r) => map.set(r.id, r));
          remoteRecords.forEach((r) => map.set(r.id, r));
          const merged = Array.from(map.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          saveCachedCustomerFeedback(effectiveTenantId, merged);
          return merged;
        });
      },
      () => {
        // Offline/cached fallback silent
      }
    );
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [effectiveTenantId, propFeedbackItems]);

  const activeItems = propFeedbackItems ?? internalItems;
  const summary = useMemo(() => summarizeCustomerFeedback(activeItems), [activeItems]);

  const filteredItems = useMemo(() => {
    return activeItems.filter((item) => {
      if (filterMode === 'attention') {
        return item.overallRating <= 3 || item.status === 'new';
      }
      if (filterMode === 'resolved') {
        return item.status === 'resolved' || item.status === 'reviewed';
      }
      return true;
    });
  }, [activeItems, filterMode]);

  const commitList = (next: CustomerFeedbackRecord[]) => {
    if (!propFeedbackItems) {
      setInternalItems(next);
    }
    onFeedbackChange?.(next);
  };

  const handleSaveReply = (feedbackId: string) => {
    const draft = (replyDrafts[feedbackId] || '').trim();
    if (!draft) return;
    const next = replyToCustomerFeedback(effectiveTenantId, activeItems, feedbackId, draft);
    commitList(next);
    setReplyDrafts((prev) => ({ ...prev, [feedbackId]: '' }));
    setActiveReplyId(null);
  };

  const handleMarkReviewed = (feedbackId: string) => {
    const next = updateCustomerFeedbackStatus(
      effectiveTenantId,
      activeItems,
      feedbackId,
      'resolved'
    );
    commitList(next);
  };

  return (
    <section
      aria-label="Owner Post-Meal Feedback Inbox"
      data-testid="owner-feedback-inbox-card"
      className={`bg-white border border-gold/30 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 ${className}`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gold/15 pb-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center shrink-0">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold font-dm text-charcoal">
              Guest Post-Meal Feedback Inbox
            </h3>
            <p className="text-xs font-dm text-muted">
              Direct dining ratings and specific comments submitted by guests from your digital menu.
            </p>
          </div>
        </div>

        <div className="inline-flex bg-parchment/80 p-1 rounded-xl border border-gold/25 self-start lg:self-auto">
          {(
            [
              { id: 'all', label: `All Notes (${activeItems.length})` },
              { id: 'attention', label: `Needs Attention (${summary.needsAttentionCount})` },
              { id: 'resolved', label: `Reviewed (${summary.resolvedCount})` }
            ] as Array<{ id: FeedbackFilterMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-dm font-bold cursor-pointer transition-colors ${
                filterMode === tab.id
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'text-charcoal/80 hover:bg-white/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-parchment/55 border border-gold/20 p-3.5">
          <span className="text-[11px] font-dm text-muted block">Average Experience</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-dm text-charcoal tabular-nums">
              {summary.averageRating}
            </span>
            <span className="text-xs font-dm text-amber-700 font-semibold">/ 5.0</span>
          </div>
        </div>
        <div className="rounded-xl bg-parchment/55 border border-gold/20 p-3.5">
          <span className="text-[11px] font-dm text-muted block">Total Guest Notes</span>
          <span className="text-2xl font-bold font-dm text-charcoal tabular-nums mt-1 block">
            {summary.totalReviews}
          </span>
        </div>
        <div className="rounded-xl bg-parchment/55 border border-gold/20 p-3.5">
          <span className="text-[11px] font-dm text-muted block">5-Star Praises</span>
          <span className="text-2xl font-bold font-dm text-emerald-700 tabular-nums mt-1 block">
            {summary.fiveStarCount}
          </span>
        </div>
        <div className="rounded-xl bg-parchment/55 border border-gold/20 p-3.5">
          <span className="text-[11px] font-dm text-muted block">Needs Follow-Up</span>
          <span
            className={`text-2xl font-bold font-dm tabular-nums mt-1 block ${
              summary.needsAttentionCount > 0 ? 'text-amber-700' : 'text-charcoal'
            }`}
          >
            {summary.needsAttentionCount}
          </span>
        </div>
      </div>

      {/* Feedback Feed */}
      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gold/40 bg-parchment/30 p-6 text-center text-xs font-dm text-muted">
            No feedback notes match the current filter.
          </div>
        ) : (
          filteredItems.map((item) => {
            const isLow = item.overallRating <= 3 && item.status !== 'resolved';
            return (
              <div
                key={item.id}
                data-testid={`owner-feedback-row-${item.id}`}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  isLow
                    ? 'bg-amber-50/45 border-amber-300'
                    : 'bg-white border-gold/25'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-dm">
                    <span className="inline-flex items-center gap-1 font-bold text-charcoal tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {item.overallRating}.0
                    </span>
                    <span aria-hidden="true" className="text-muted">·</span>
                    <span className="font-bold text-charcoal">
                      {item.customerName || 'Verified Diner'}
                    </span>
                    {item.tableNumber && (
                      <>
                        <span aria-hidden="true" className="text-muted">·</span>
                        <span className="font-mono text-[11px] text-charcoal/80">
                          Table {item.tableNumber}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-muted">·</span>
                    <span className="text-muted text-[11px] tabular-nums">
                      {new Date(item.createdAt).toLocaleString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-dm font-semibold ${
                        item.status === 'resolved' || item.status === 'reviewed'
                          ? 'text-emerald-700'
                          : isLow
                          ? 'text-amber-800'
                          : 'text-muted'
                      }`}
                    >
                      {item.status === 'resolved'
                        ? 'Resolved'
                        : item.status === 'reviewed'
                        ? 'Reviewed'
                        : 'New Note'}
                    </span>

                    {item.status !== 'resolved' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveReplyId((prev) => (prev === item.id ? null : item.id))
                          }
                          className="px-2.5 py-1 rounded-lg bg-parchment hover:bg-gold/15 border border-gold/30 text-[11px] font-dm font-semibold text-charcoal flex items-center gap-1 cursor-pointer"
                        >
                          <Reply className="w-3 h-3" />
                          <span>Reply</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkReviewed(item.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-dm font-semibold text-emerald-800 flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Resolve</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-sm font-dm text-charcoal leading-relaxed">
                  &ldquo;{item.comment}&rdquo;
                </p>

                {((item.visitTags && item.visitTags.length > 0) ||
                  (item.dishHighlights && item.dishHighlights.length > 0)) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-dm text-muted">
                    {item.visitTags?.map((tag) => (
                      <span key={tag} className="after:content-['·'] after:ml-1.5 last:after:content-none">
                        {tag}
                      </span>
                    ))}
                    {item.dishHighlights?.map((dish) => (
                      <span
                        key={dish}
                        className="text-forest font-semibold after:content-['·'] after:ml-1.5 last:after:content-none"
                      >
                        {dish}
                      </span>
                    ))}
                  </div>
                )}

                {item.ownerReply && (
                  <div className="rounded-lg bg-parchment/60 border border-gold/20 px-3 py-2 text-xs font-dm text-charcoal/90">
                    <strong className="text-forest mr-1.5">Owner Note:</strong>
                    <span>{item.ownerReply}</span>
                  </div>
                )}

                {activeReplyId === item.id && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[item.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Write owner response or corrective action note..."
                      className="flex-1 rounded-lg border border-gold/30 bg-parchment/30 px-3 py-2 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveReply(item.id)}
                      className="px-4 py-2 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold cursor-pointer shrink-0"
                    >
                      Save Owner Reply
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
