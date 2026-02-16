// Export all services
export * from './auth.service';
export * from './business.service';
export * from './customer.service';
export * from './discovery.service';
export * from './order.service';
export * from './queue.service';
export * from './booking.service';
export * from './menu.service';
export * from './admin.service';
export * from './analytics.service';
export * from './dashboard.service';
export * from './notification.service';
export * from './payment.service';
export * from './review.service';
export * from './feedback.service';
export * from './staff.service';
export * from './process-stage.service';
export * from './order-items.service';
export * from './media.service';
export * from './entity-media.service';
export * from './chat.service';
export * from './browser-notification.service';
export * from './role.service';
export * from './subscription.service';
// Using native WebSocket instead of Socket.IO
export * from './websocket-native.service';
export * from './websocket-subscriptions.service';
// Explicitly export getWebSocketSubscriptions to avoid barrel optimization issues
export { getWebSocketSubscriptions } from './websocket-subscriptions.service';
// Google Maps service for geocoding and address autocomplete
export * from './google-maps.service';
// Geolocation service for browser location
export * from './geolocation.service';

// Explicitly export service categories APIs to avoid barrel optimization issues
export {
  serviceCategoryApi,
  serviceTagApi,
  serviceApi,
  type ServiceCategory,
  type ServiceTag,
  type Service,
} from './service-categories.service';

// Loyalty & Promotions
export * from './loyalty.service';
export * from './promotion.service';

// Business Insights
export * from './business-insights.service';

// Appointments & Slots
export * from './appointment.service';

// Inventory
export * from './inventory.service';

// Branch
export { enhancedBranchService, type Branch as BranchInfo } from './branch.service';

// Saved Locations
export * from './saved-locations.service';

// Push Notifications
export * from './push-notification.service';

// Distance Alerts
export * from './distance-alert.service';

// Two-Factor Authentication
export * from './two-factor.service';

// Internationalization
export * from './i18n.service';

// Smart Notifications
export {
  enhancedSmartNotificationService,
  type NotificationRule,
  type DeliveryLog,
  type NotificationAnalytics,
} from './smart-notification.service';

// Currency Management
export * from './currency.service';

// Recommendations
export * from './recommendation.service';

// Sync (Offline Support)
export * from './sync.service';

// Tax Management
export * from './tax.service';

// Notification Sound Settings
export * from './notification-sound.service';

// Enhanced Reports
export * from './report.service';

// Self-Order Tokens
export * from './self-order-token.service';

// Custom Fields
export * from './custom-field.service';

// Customer History
export * from './customer-history.service';

// Call Logs
export * from './call-log.service';

// Customer Notes
export * from './customer-note.service';

// Station Management
export * from './station.service';

// Task Management
export * from './task.service';

// Billing
export * from './billing.service';

// Customer Favorites
export * from './favorites.service';
