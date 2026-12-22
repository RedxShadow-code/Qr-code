import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { PostMealFeedbackWidget } from '../components/menu/PostMealFeedbackWidget';
import { OwnerFeedbackInboxCard } from '../components/admin/OwnerFeedbackInboxCard';
import { summarizeCustomerFeedback, type CustomerFeedbackRecord } from '../utils/customerFeedbackAnalytics';
import { getOrSeedCustomerFeedback } from '../services/customerFeedbackService';

vi.mock('../services/firebaseSyncService', async () => {
  const actual = await vi.importActual<typeof import('../services/firebaseSyncService')>(
    '../services/firebaseSyncService'
  );
  return {
    ...actual,
    subscribeToCustomerFeedback: () => () => {},
    upsertCustomerFeedbackInFirestore: vi.fn().mockResolvedValue({})
  };
});

describe('Post-Meal Customer Feedback Widget & Owner Inbox', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('validates missing star rating or comment and submits customer feedback directly to owner storage', () => {
    const onSubmitted = vi.fn();
    render(
      <PostMealFeedbackWidget
        tenantId="sri-harivansh"
        restaurantName="Sri Harivansh Kitchens"
        tableNumber="07"
        dishNames={['Royal Maharaja Thali', 'Dal Baati Churma']}
        onFeedbackSubmitted={onSubmitted}
      />
    );

    expect(screen.getByTestId('post-meal-feedback-widget')).toBeInTheDocument();

    // Missing rating validation
    fireEvent.click(screen.getByTestId('feedback-submit-btn'));
    expect(screen.getByTestId('feedback-validation-error')).toHaveTextContent('star rating');

    // Select 5 stars + missing comment validation
    fireEvent.click(screen.getByTestId('feedback-overall-star-5'));
    expect(screen.getByTestId('feedback-rating-label')).toHaveTextContent('5/5');
    fireEvent.click(screen.getByTestId('feedback-submit-btn'));
    expect(screen.getByTestId('feedback-validation-error')).toHaveTextContent('brief comment');

    // Fill guest details, highlight tag, dish highlight, and owner comment
    fireEvent.click(screen.getByTestId('feedback-tag-taste-authenticity'));
    fireEvent.click(screen.getByText('Royal Maharaja Thali'));
    fireEvent.change(screen.getByTestId('feedback-name-input'), {
      target: { value: 'Raghav Mehta' }
    });
    fireEvent.change(screen.getByTestId('feedback-comment-input'), {
      target: { value: 'Authentic saffron aroma and very warm table hospitality.' }
    });

    fireEvent.click(screen.getByTestId('feedback-submit-btn'));

    expect(onSubmitted).toHaveBeenCalledTimes(1);
    const created: CustomerFeedbackRecord = onSubmitted.mock.calls[0][0];
    expect(created.overallRating).toBe(5);
    expect(created.tableNumber).toBe('07');
    expect(created.customerName).toBe('Raghav Mehta');
    expect(created.visitTags).toContain('Taste & Authenticity');
    expect(created.dishHighlights).toContain('Royal Maharaja Thali');

    expect(screen.getByTestId('feedback-confirmation-panel')).toBeInTheDocument();

    // Verify feedback is stored for the Owner Inbox
    const ownerList = getOrSeedCustomerFeedback('sri-harivansh');
    expect(ownerList[0].comment).toContain('Authentic saffron aroma');

    // Render OwnerFeedbackInboxCard with that live list & verify inside inbox container
    render(<OwnerFeedbackInboxCard tenantId="sri-harivansh" feedbackItems={ownerList} />);
    const inbox = screen.getByTestId('owner-feedback-inbox-card');
    expect(inbox).toBeInTheDocument();
    expect(within(inbox).getByText(/Authentic saffron aroma/)).toBeInTheDocument();
    expect(within(inbox).getByText('Raghav Mehta')).toBeInTheDocument();
  });

  it('computes feedback averages and attention counts accurately', () => {
    const list: CustomerFeedbackRecord[] = [
      {
        id: 'f1',
        tenantId: 'sri-harivansh',
        overallRating: 5,
        foodRating: 5,
        serviceRating: 5,
        comment: 'Loved every course.',
        createdAt: '2026-11-25T10:00:00.000Z'
      },
      {
        id: 'f2',
        tenantId: 'sri-harivansh',
        overallRating: 2,
        foodRating: 3,
        serviceRating: 2,
        comment: 'Soup arrived lukewarm.',
        status: 'new',
        createdAt: '2026-11-25T11:00:00.000Z'
      }
    ];

    const summary = summarizeCustomerFeedback(list);
    expect(summary.totalReviews).toBe(2);
    expect(summary.averageRating).toBe(3.5);
    expect(summary.fiveStarCount).toBe(1);
    expect(summary.needsAttentionCount).toBe(1);
  });
});
