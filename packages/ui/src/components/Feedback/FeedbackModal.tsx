/**
 * Feedback Modal Component
 * Modal wrapper for submitting feedback
 */

'use client';

import React from 'react';
import { Modal } from '../Modal';
import { FeedbackForm, FeedbackFormData, FeedbackFormProps } from './FeedbackForm';

export interface FeedbackModalProps extends Omit<FeedbackFormProps, 'onCancel'> {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  title = 'Share Your Feedback',
  description = 'We value your input. Please share your thoughts with us.',
  onSubmit,
  ...formProps
}) => {
  const handleSubmit = async (data: FeedbackFormData) => {
    await onSubmit(data);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
      data-testid="feedback-modal"
    >
      <FeedbackForm
        onSubmit={handleSubmit}
        onCancel={onClose}
        {...formProps}
      />
    </Modal>
  );
};

FeedbackModal.displayName = 'FeedbackModal';

