/**
 * Feedback Form Component
 * Form for submitting feedback with rating
 */

'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { RatingStars } from './RatingStars';
import { Button } from '../Button';
import { Select } from '../Select';
import { Textarea } from '../Textarea';
import { Input } from '../Input';
import { Checkbox } from '../Checkbox';

export type FeedbackType = 'suggestion' | 'complaint' | 'compliment' | 'question' | 'general';

export interface FeedbackAspectRating {
  aspectId: number;
  aspectName: string;
  rating: number;
}

export interface FeedbackFormData {
  feedbackType: FeedbackType;
  subject?: string;
  message: string;
  overallRating?: number;
  aspectRatings?: FeedbackAspectRating[];
  isAnonymous?: boolean;
  isPublic?: boolean;
  categoryId?: number;
}

export interface FeedbackFormProps {
	  onSubmit: (_data: FeedbackFormData) => Promise<void>;
  onCancel?: () => void;
  categories?: { id: number; name: string }[];
  ratingAspects?: { id: number; name: string }[];
  isLoading?: boolean;
  showSubject?: boolean;
  showCategories?: boolean;
  showAspectRatings?: boolean;
  showAnonymousOption?: boolean;
  showPublicOption?: boolean;
  className?: string;
}

const FEEDBACK_TYPE_OPTIONS = [
  { value: 'suggestion', label: 'Suggestion' },
  { value: 'complaint', label: 'Complaint' },
  { value: 'compliment', label: 'Compliment' },
  { value: 'question', label: 'Question' },
  { value: 'general', label: 'General Feedback' },
];

export const FeedbackForm: React.FC<FeedbackFormProps> = ({
  onSubmit,
  onCancel,
  categories = [],
  ratingAspects = [],
  isLoading = false,
  showSubject = true,
  showCategories = false,
  showAspectRatings = true,
  showAnonymousOption = true,
  showPublicOption = true,
  className,
}) => {
  const [formData, setFormData] = useState<FeedbackFormData>({
    feedbackType: 'general',
    subject: '',
    message: '',
    overallRating: 0,
    aspectRatings: ratingAspects.map((a) => ({ aspectId: a.id, aspectName: a.name, rating: 0 })),
    isAnonymous: false,
    isPublic: true,
  });
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.message.trim()) {
      setError('Please enter your feedback message');
      return;
    }

    try {
      await onSubmit(formData);
    } catch (err: any) {
      setError(err.message || 'Failed to submit feedback');
    }
  };

  const updateAspectRating = (aspectId: number, rating: number) => {
    setFormData((prev) => ({
      ...prev,
      aspectRatings: prev.aspectRatings?.map((ar) =>
        ar.aspectId === aspectId ? { ...ar, rating } : ar
      ),
    }));
  };

  return (
    <form onSubmit={handleSubmit} className={clsx('space-y-4', className)} data-testid="feedback-form">
      {/* Feedback Type */}
      <Select
        label="Feedback Type"
        name="feedback_type"
        value={formData.feedbackType}
        onChange={(e) => setFormData((prev) => ({ ...prev, feedbackType: e.target.value as FeedbackType }))}
        options={FEEDBACK_TYPE_OPTIONS}
        data-testid="feedback-type-select"
      />

      {/* Category */}
      {showCategories && categories.length > 0 && (
        <Select
          label="Category"
          name="category_id"
          value={formData.categoryId?.toString() || ''}
          onChange={(e) => setFormData((prev) => ({ ...prev, categoryId: parseInt(e.target.value) || undefined }))}
          options={[{ value: '', label: 'Select a category' }, ...categories.map((c) => ({ value: c.id.toString(), label: c.name }))]}
          data-testid="category-select"
        />
      )}

      {/* Subject */}
      {showSubject && (
        <Input
          label="Subject"
          name="subject"
          value={formData.subject || ''}
          onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
          placeholder="Brief summary of your feedback"
        />
      )}

      {/* Message */}
      <Textarea
        label="Your Feedback"
        name="message"
        value={formData.message}
        onChange={(e) => setFormData((prev) => ({ ...prev, message: e.target.value }))}
        placeholder="Tell us more about your experience..."
        rows={4}
        required
      />

      {/* Overall Rating */}
      <RatingStars
        label="Overall Rating"
        value={formData.overallRating || 0}
        onChange={(rating) => setFormData((prev) => ({ ...prev, overallRating: rating }))}
        showValue
      />

      {/* Aspect Ratings */}
      {showAspectRatings && ratingAspects.length > 0 && (
        <div className="space-y-3" data-testid="aspect-ratings">
          <label className="text-sm font-medium text-text">Rate specific aspects</label>
          {ratingAspects.map((aspect, index) => (
            <div key={aspect.id} className="flex items-center justify-between" data-testid={`aspect-rating-${index}`}>
              <span className="text-sm text-text-muted">{aspect.name}</span>
              <RatingStars
                value={formData.aspectRatings?.find((ar) => ar.aspectId === aspect.id)?.rating || 0}
                onChange={(rating) => updateAspectRating(aspect.id, rating)}
                size="sm"
              />
            </div>
          ))}
        </div>
      )}

      {/* Options */}
      <div className="flex flex-wrap gap-4">
        {showAnonymousOption && (
          <Checkbox
            name="is_anonymous"
            checked={formData.isAnonymous || false}
            onChange={(e) => setFormData((prev) => ({ ...prev, isAnonymous: e.target.checked }))}
            label="Submit anonymously"
            data-testid="anonymous-checkbox"
          />
        )}
        {showPublicOption && (
          <Checkbox
            name="is_public"
            checked={formData.isPublic || false}
            onChange={(e) => setFormData((prev) => ({ ...prev, isPublic: e.target.checked }))}
            label="Make feedback public"
            data-testid="public-checkbox"
          />
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="text-sm text-red-600" role="alert" data-testid="error-message">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isLoading} data-testid="submit-feedback-button">
          Submit Feedback
        </Button>
      </div>
    </form>
  );
};

FeedbackForm.displayName = 'FeedbackForm';

