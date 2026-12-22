import React, { useMemo, useState } from 'react';
import { Star, Send, CheckCircle2, MessageSquareHeart, RotateCcw } from 'lucide-react';
import { useOptionalMenu } from '../../context/MenuContext';
import {
  FEEDBACK_EXPERIENCE_TAGS,
  RATING_LABELS,
  type CustomerFeedbackRecord
} from '../../utils/customerFeedbackAnalytics';
import {
  getOrSeedCustomerFeedback,
  submitPostMealFeedback
} from '../../services/customerFeedbackService';

export interface PostMealFeedbackWidgetProps {
  tenantId?: string;
  restaurantName?: string;
  tableNumber?: string;
  dishNames?: string[];
  isDemoMode?: boolean;
  onFeedbackSubmitted?: (record: CustomerFeedbackRecord) => void;
  className?: string;
}

export const PostMealFeedbackWidget: React.FC<PostMealFeedbackWidgetProps> = ({
  tenantId: propTenantId,
  restaurantName: propRestaurantName,
  tableNumber: propTableNumber,
  dishNames: propDishNames,
  isDemoMode = false,
  onFeedbackSubmitted,
  className = ''
}) => {
  const menuCtx = useOptionalMenu();
  const effectiveTenantId = propTenantId || menuCtx?.activeTenant?.id || 'sri-harivansh';
  const effectiveRestaurantName =
    propRestaurantName || menuCtx?.restaurantName || menuCtx?.activeTenant?.name || 'Sri Harivansh Kitchens';

  const popularDishes = useMemo(() => {
    if (propDishNames && propDishNames.length > 0) {
      return propDishNames.slice(0, 6);
    }
    const ctxDishes = Array.isArray(menuCtx?.dishes) ? menuCtx.dishes : [];
    return ctxDishes
      .filter((d) => d.isActive !== false)
      .slice(0, 6)
      .map((d) => d.name);
  }, [propDishNames, menuCtx?.dishes]);

  const [overallRating, setOverallRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [foodRating, setFoodRating] = useState<number>(5);
  const [serviceRating, setServiceRating] = useState<number>(5);
  const [ambienceRating, setAmbienceRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedDishes, setSelectedDishes] = useState<string[]>([]);
  const [comment, setComment] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [tableInput, setTableInput] = useState<string>(propTableNumber || '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<CustomerFeedbackRecord | null>(null);

  const displayRating = hoveredRating || overallRating;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const toggleDishHighlight = (dishName: string) => {
    setSelectedDishes((prev) =>
      prev.includes(dishName) ? prev.filter((item) => item !== dishName) : [...prev, dishName]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (overallRating < 1 || overallRating > 5) {
      setValidationError('Please select a star rating from 1 to 5 before sending.');
      return;
    }
    if (!comment.trim()) {
      setValidationError('Please write a brief comment for the restaurant owner.');
      return;
    }

    setValidationError(null);

    if (isDemoMode) {
      const demoRecord: CustomerFeedbackRecord = {
        id: `demo-feedback-${Date.now()}`,
        tenantId: effectiveTenantId,
        overallRating,
        foodRating,
        serviceRating,
        ambienceRating,
        comment: comment.trim(),
        customerName: customerName.trim() || undefined,
        tableNumber: (tableInput || propTableNumber || '').trim() || undefined,
        visitTags: selectedTags,
        dishHighlights: selectedDishes,
        createdAt: new Date().toISOString(),
        status: 'new',
      };
      setSubmittedRecord(demoRecord);
      onFeedbackSubmitted?.(demoRecord);
      return;
    }

    const existingList = getOrSeedCustomerFeedback(effectiveTenantId);
    const { createdRecord } = submitPostMealFeedback(effectiveTenantId, existingList, {
      overallRating,
      foodRating,
      serviceRating,
      ambienceRating,
      comment: comment.trim(),
      customerName: customerName.trim() || undefined,
      tableNumber: (tableInput || propTableNumber || '').trim() || undefined,
      visitTags: selectedTags,
      dishHighlights: selectedDishes
    });

    setSubmittedRecord(createdRecord);
    onFeedbackSubmitted?.(createdRecord);
  };

  const handleReset = () => {
    setOverallRating(0);
    setHoveredRating(0);
    setFoodRating(5);
    setServiceRating(5);
    setAmbienceRating(5);
    setSelectedTags([]);
    setSelectedDishes([]);
    setComment('');
    setCustomerName('');
    setValidationError(null);
    setSubmittedRecord(null);
  };

  return (
    <section
      id="post-meal-feedback-section"
      aria-label="Post-Meal Diner Feedback"
      data-testid="post-meal-feedback-widget"
      className={`bg-white border border-gold/35 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold/20 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-dm text-muted">
            <MessageSquareHeart className="w-4 h-4 text-saffron shrink-0" />
            <span>Post-Meal Guest Note</span>
            <span aria-hidden="true">·</span>
            <span>Sent Directly to Owner</span>
            {tableInput && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-charcoal tabular-nums">
                  Table {tableInput}
                </span>
              </>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-cormorant font-semibold text-charcoal leading-tight">
            How Was Your Meal at {effectiveRestaurantName}?
          </h2>
          <p className="text-xs sm:text-sm font-dm text-charcoal/70 max-w-2xl">
            Share your dining rating and personal notes directly with our restaurant owner so we can celebrate great dishes and fix any service gap right away.
          </p>
        </div>
      </div>

      {submittedRecord ? (
        <div
          data-testid="feedback-confirmation-panel"
          className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h3 className="text-base font-dm font-bold text-emerald-950">
                {isDemoMode
                  ? 'Sandbox Preview — Feedback Simulated Successfully'
                  : 'Thank You — Your Feedback Reached the Restaurant Owner'}
              </h3>
              <p className="text-xs font-dm text-emerald-900/80">
                Recorded {submittedRecord.overallRating}/5 stars ({RATING_LABELS[submittedRecord.overallRating]})
                {submittedRecord.tableNumber ? ` · Table ${submittedRecord.tableNumber}` : ''}
                {submittedRecord.customerName ? ` · Guest: ${submittedRecord.customerName}` : ''}
              </p>
              <p className="text-sm font-dm text-charcoal bg-white border border-emerald-200 rounded-xl p-3.5 mt-2">
                &ldquo;{submittedRecord.comment}&rdquo;
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              data-testid="feedback-submit-another-btn"
              onClick={handleReset}
              className="px-4 py-2 rounded-lg bg-white hover:bg-parchment border border-emerald-300 text-xs font-dm font-bold text-emerald-900 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Submit Another Note</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Primary Overall Star Rating */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-dm font-bold text-charcoal block">
                  Overall Dining Experience Rating
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Overall Experience Rating">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= displayRating;
                      return (
                        <button
                          key={star}
                          type="button"
                          role="radio"
                          aria-checked={overallRating === star}
                          aria-label={`Rate ${star} out of 5 stars`}
                          data-testid={`feedback-overall-star-${star}`}
                          onMouseEnter={() => setHoveredRating(star)}
                          onMouseLeave={() => setHoveredRating(0)}
                          onClick={() => setOverallRating(star)}
                          className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                            active
                              ? 'bg-amber-50 border-amber-400 text-amber-500 shadow-2xs'
                              : 'bg-parchment/50 border-gold/30 text-stone-300 hover:border-amber-300 hover:text-amber-400'
                          }`}
                        >
                          <Star className={`w-5 h-5 ${active ? 'fill-amber-400 text-amber-500' : ''}`} />
                        </button>
                      );
                    })}
                  </div>
                  <span
                    data-testid="feedback-rating-label"
                    className="text-xs font-dm font-semibold text-charcoal/80 ml-1 tabular-nums"
                  >
                    {displayRating > 0
                      ? `${displayRating}/5 · ${RATING_LABELS[displayRating]}`
                      : 'Select 1–5 stars'}
                  </span>
                </div>
              </div>

              {/* Aspect Sub-Ratings */}
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                {[
                  { label: 'Food Taste', value: foodRating, setter: setFoodRating, id: 'food' },
                  { label: 'Service', value: serviceRating, setter: setServiceRating, id: 'service' },
                  { label: 'Ambiance', value: ambienceRating, setter: setAmbienceRating, id: 'ambience' }
                ].map((aspect) => (
                  <div
                    key={aspect.id}
                    className="rounded-xl bg-parchment/45 border border-gold/20 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px] font-dm text-charcoal/80">
                      <span className="font-semibold">{aspect.label}</span>
                      <span className="font-mono font-bold text-charcoal tabular-nums">
                        {aspect.value}/5
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          aria-label={`${aspect.label} ${n} stars`}
                          data-testid={`feedback-${aspect.id}-star-${n}`}
                          onClick={() => aspect.setter(n)}
                          className="p-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-forest rounded"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              n <= aspect.value
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-stone-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Experience Highlights */}
              <div className="space-y-2 pt-1">
                <span className="text-xs font-dm font-bold text-charcoal block">
                  What stood out? (Optional)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FEEDBACK_EXPERIENCE_TAGS.map((tag) => {
                    const selected = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        data-testid={`feedback-tag-${tag.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-dm font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-forest text-white border-forest'
                            : 'bg-parchment/50 text-charcoal border-gold/25 hover:border-forest/40'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Direct Comments & Details to Owner */}
            <div className="lg:col-span-7 space-y-4">
              {popularDishes.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-dm font-bold text-charcoal block">
                    Dishes you tried today (Optional)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {popularDishes.map((dishName) => {
                      const active = selectedDishes.includes(dishName);
                      return (
                        <button
                          key={dishName}
                          type="button"
                          onClick={() => toggleDishHighlight(dishName)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-dm font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-700 text-white border-amber-800'
                              : 'bg-white text-charcoal/80 border-gold/30 hover:border-amber-400'
                          }`}
                        >
                          {dishName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="owner-feedback-comment"
                    className="text-xs font-dm font-bold text-charcoal"
                  >
                    Specific Comments for the Restaurant Owner
                  </label>
                  <span className="text-[11px] font-mono text-muted tabular-nums">
                    {comment.length}/1000
                  </span>
                </div>
                <textarea
                  id="owner-feedback-comment"
                  rows={4}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  data-testid="feedback-comment-input"
                  placeholder="Tell our owner what delighted you, any dish feedback (spice level, freshness), or how our team can make your next meal even better..."
                  className="w-full rounded-xl bg-parchment/40 border border-gold/30 px-3.5 py-2.5 text-sm font-dm text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-forest focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="feedback-guest-name"
                    className="text-[11px] font-dm font-semibold text-charcoal/80 block mb-1"
                  >
                    Your Name (Optional)
                  </label>
                  <input
                    id="feedback-guest-name"
                    type="text"
                    maxLength={120}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    data-testid="feedback-name-input"
                    placeholder="e.g. Meera Kapoor"
                    className="w-full rounded-lg bg-parchment/40 border border-gold/30 px-3 py-2 text-xs font-dm text-charcoal focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="feedback-table-number"
                    className="text-[11px] font-dm font-semibold text-charcoal/80 block mb-1"
                  >
                    Table Number / Area (Optional)
                  </label>
                  <input
                    id="feedback-table-number"
                    type="text"
                    maxLength={40}
                    value={tableInput}
                    onChange={(e) => setTableInput(e.target.value)}
                    data-testid="feedback-table-input"
                    placeholder="e.g. Table 04 or Garden Patio"
                    className="w-full rounded-lg bg-parchment/40 border border-gold/30 px-3 py-2 text-xs font-dm text-charcoal focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
              </div>

              {validationError && (
                <p
                  role="alert"
                  data-testid="feedback-validation-error"
                  className="text-xs font-dm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
                >
                  {validationError}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[11px] font-dm text-muted">
                  {isDemoMode
                    ? 'Sandbox Preview · Simulated only (not saved to live database)'
                    : 'Visible in the Restaurant Owner Studio inbox.'}
                </span>
                <button
                  type="submit"
                  data-testid="feedback-submit-btn"
                  className="px-5 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Feedback to Owner</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </section>
  );
};
