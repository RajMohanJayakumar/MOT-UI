import type { ProcessEntityType, CreateStageRequest } from '@mot/api-client';

/**
 * Get default stages for a given entity type
 */
export function getDefaultStages(entityType: ProcessEntityType, templateId: number): CreateStageRequest[] {
  const baseStages: CreateStageRequest[] = [];

  if (entityType === 'order') {
    baseStages.push(
      {
        template_id: templateId,
        stage_name: 'Ordered',
        stage_key: 'ordered',
        description: 'Order has been placed',
        color: '#3b82f6', // blue-500
        sort_order: 0,
        is_initial: true,
        is_final: false,
        is_cancellation: false,
        notify_customer: true,
        notify_business: true,
        auto_transition: false,
      },
      {
        template_id: templateId,
        stage_name: 'Confirmed',
        stage_key: 'confirmed',
        description: 'Order has been confirmed',
        color: '#8b5cf6', // violet-500
        sort_order: 1,
        is_initial: false,
        is_final: false,
        is_cancellation: false,
        notify_customer: true,
        notify_business: false,
        auto_transition: false,
      },
      {
        template_id: templateId,
        stage_name: 'Completed',
        stage_key: 'completed',
        description: 'Order has been completed',
        color: '#10b981', // green-500
        sort_order: 2,
        is_initial: false,
        is_final: true,
        is_cancellation: false,
        notify_customer: true,
        notify_business: false,
        auto_transition: false,
      },
      {
        template_id: templateId,
        stage_name: 'Cancelled',
        stage_key: 'cancelled',
        description: 'Order has been cancelled',
        color: '#ef4444', // red-500
        sort_order: 99,
        is_initial: false,
        is_final: true,
        is_cancellation: true,
        notify_customer: true,
        notify_business: true,
        auto_transition: false,
      }
    );
  } else if (entityType === 'service') {
    baseStages.push(
      {
        template_id: templateId,
        stage_name: 'Booked',
        stage_key: 'booked',
        description: 'Service has been booked',
        color: '#3b82f6', // blue-500
        sort_order: 0,
        is_initial: true,
        is_final: false,
        is_cancellation: false,
        notify_customer: true,
        notify_business: true,
        auto_transition: false,
      },
      {
        template_id: templateId,
        stage_name: 'Confirmed',
        stage_key: 'confirmed',
        description: 'Service booking has been confirmed',
        color: '#8b5cf6', // violet-500
        sort_order: 1,
        is_initial: false,
        is_final: false,
        is_cancellation: false,
        notify_customer: true,
        notify_business: false,
        auto_transition: false,
      },
      {
        template_id: templateId,
        stage_name: 'In Progress',
        stage_key: 'in_progress',
        description: 'Service is being performed',
        color: '#f59e0b', // amber-500
        sort_order: 2,
        is_initial: false,
        is_final: false,
        is_cancellation: false,
        notify_customer: false,
        notify_business: false,
        auto_transition: false,
      },
      {
        template_id: templateId,
        stage_name: 'Completed',
        stage_key: 'completed',
        description: 'Service has been completed',
        color: '#10b981', // green-500
        sort_order: 3,
        is_initial: false,
        is_final: true,
        is_cancellation: false,
        notify_customer: true,
        notify_business: false,
        auto_transition: false,
      },
      {
        template_id: templateId,
        stage_name: 'Cancelled',
        stage_key: 'cancelled',
        description: 'Service booking has been cancelled',
        color: '#ef4444', // red-500
        sort_order: 99,
        is_initial: false,
        is_final: true,
        is_cancellation: true,
        notify_customer: true,
        notify_business: true,
        auto_transition: false,
      }
    );
  }

  return baseStages;
}

