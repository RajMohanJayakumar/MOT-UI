/**
 * Review Response Templates
 * Pre-written response templates for businesses
 */

export interface ResponseTemplate {
  id: string;
  category: 'thank_you' | 'apology' | 'follow_up' | 'resolution' | 'custom';
  title: string;
  content: string;
  variables?: string[]; // e.g., ['{customer_name}', '{product_name}']
}

export const defaultTemplates: ResponseTemplate[] = [
  // Thank You Templates
  {
    id: 'thank_you_1',
    category: 'thank_you',
    title: 'Thank You - General',
    content: 'Thank you so much for your wonderful review! We\'re thrilled to hear that you enjoyed your experience with us. Your feedback means the world to our team, and we look forward to serving you again soon!',
  },
  {
    id: 'thank_you_2',
    category: 'thank_you',
    title: 'Thank You - Specific Product',
    content: 'Thank you for taking the time to review {product_name}! We\'re so glad you loved it. Your support helps us continue to deliver quality products and services. We can\'t wait to see you again!',
    variables: ['{product_name}'],
  },
  {
    id: 'thank_you_3',
    category: 'thank_you',
    title: 'Thank You - First Time Customer',
    content: 'Welcome to our family, {customer_name}! Thank you for choosing us and for your kind words. We\'re honored to have you as a customer and hope this is the first of many great experiences together!',
    variables: ['{customer_name}'],
  },
  {
    id: 'thank_you_4',
    category: 'thank_you',
    title: 'Thank You - Loyal Customer',
    content: 'Thank you for your continued support and loyalty, {customer_name}! Customers like you are the reason we love what we do. We appreciate your business and look forward to many more visits!',
    variables: ['{customer_name}'],
  },

  // Apology Templates
  {
    id: 'apology_1',
    category: 'apology',
    title: 'Apology - General',
    content: 'We sincerely apologize for not meeting your expectations. Your feedback is invaluable to us, and we\'re taking immediate steps to address the issues you\'ve raised. We hope you\'ll give us another chance to provide you with the excellent service you deserve.',
  },
  {
    id: 'apology_2',
    category: 'apology',
    title: 'Apology - Service Issue',
    content: 'We\'re truly sorry to hear about your experience with our service. This is not the standard we hold ourselves to, and we\'re working hard to ensure this doesn\'t happen again. Please reach out to us directly so we can make this right.',
  },
  {
    id: 'apology_3',
    category: 'apology',
    title: 'Apology - Product Quality',
    content: 'Thank you for bringing this to our attention, {customer_name}. We apologize that {product_name} didn\'t meet your expectations. We take quality very seriously and would like to discuss this further with you. Please contact us at your earliest convenience.',
    variables: ['{customer_name}', '{product_name}'],
  },
  {
    id: 'apology_4',
    category: 'apology',
    title: 'Apology - Wait Time',
    content: 'We sincerely apologize for the long wait time during your visit. We understand how valuable your time is, and we\'re implementing changes to improve our service speed. Thank you for your patience and understanding.',
  },

  // Follow-up Templates
  {
    id: 'follow_up_1',
    category: 'follow_up',
    title: 'Follow-up - Issue Resolution',
    content: 'Thank you for your feedback, {customer_name}. We\'ve reviewed your concerns and have taken steps to address them. We\'d love to hear from you again to ensure we\'ve resolved the issue to your satisfaction. Please don\'t hesitate to reach out.',
    variables: ['{customer_name}'],
  },
  {
    id: 'follow_up_2',
    category: 'follow_up',
    title: 'Follow-up - Invitation to Return',
    content: 'We appreciate your honest feedback and hope you\'ll give us another opportunity to serve you better. We\'ve made improvements based on customer input like yours, and we\'d love to show you the difference. Your next visit is on us!',
  },
  {
    id: 'follow_up_3',
    category: 'follow_up',
    title: 'Follow-up - Request for Details',
    content: 'Thank you for your review. We\'d like to learn more about your experience so we can improve. Could you please contact us directly? We\'re committed to making things right and ensuring every customer has a great experience.',
  },

  // Resolution Templates
  {
    id: 'resolution_1',
    category: 'resolution',
    title: 'Resolution - Refund Offered',
    content: 'We\'re sorry to hear about your experience, {customer_name}. We\'d like to make this right by offering you a full refund. Please contact our customer service team, and we\'ll process this immediately. We value your business and hope to serve you better in the future.',
    variables: ['{customer_name}'],
  },
  {
    id: 'resolution_2',
    category: 'resolution',
    title: 'Resolution - Replacement Offered',
    content: 'Thank you for bringing this to our attention. We\'d like to replace {product_name} at no charge to you. Please reach out to us, and we\'ll arrange for a replacement right away. Your satisfaction is our priority.',
    variables: ['{product_name}'],
  },
  {
    id: 'resolution_3',
    category: 'resolution',
    title: 'Resolution - Discount/Credit',
    content: 'We apologize for the inconvenience you experienced. As a gesture of goodwill, we\'d like to offer you a discount on your next visit. Please contact us to claim your credit. We look forward to providing you with a better experience next time!',
  },
  {
    id: 'resolution_4',
    category: 'resolution',
    title: 'Resolution - Manager Contact',
    content: 'Thank you for your feedback, {customer_name}. We take your concerns very seriously. Our manager would like to speak with you personally to discuss this matter and find a resolution. Please expect a call from us within 24 hours.',
    variables: ['{customer_name}'],
  },
];

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: ResponseTemplate['category']): ResponseTemplate[] {
  return defaultTemplates.filter(t => t.category === category);
}

/**
 * Get all template categories
 */
export function getTemplateCategories(): Array<{ value: ResponseTemplate['category']; label: string }> {
  return [
    { value: 'thank_you', label: '🙏 Thank You' },
    { value: 'apology', label: '😔 Apology' },
    { value: 'follow_up', label: '📞 Follow-up' },
    { value: 'resolution', label: '✅ Resolution' },
    { value: 'custom', label: '✏️ Custom' },
  ];
}

/**
 * Replace variables in template content
 */
export function fillTemplateVariables(
  content: string,
  variables: Record<string, string>
): string {
  let result = content;
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replace(new RegExp(key, 'g'), value);
  });
  return result;
}

/**
 * Get template by ID
 */
export function getTemplateById(id: string): ResponseTemplate | undefined {
  return defaultTemplates.find(t => t.id === id);
}

/**
 * Save custom template to localStorage
 */
export function saveCustomTemplate(template: Omit<ResponseTemplate, 'id'>): ResponseTemplate {
  const customTemplates = getCustomTemplates();
  const newTemplate: ResponseTemplate = {
    ...template,
    id: `custom_${Date.now()}`,
  };
  customTemplates.push(newTemplate);
  localStorage.setItem('review_response_templates', JSON.stringify(customTemplates));
  return newTemplate;
}

/**
 * Get custom templates from localStorage
 */
export function getCustomTemplates(): ResponseTemplate[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem('review_response_templates');
  return stored ? JSON.parse(stored) : [];
}

/**
 * Get all templates (default + custom)
 */
export function getAllTemplates(): ResponseTemplate[] {
  return [...defaultTemplates, ...getCustomTemplates()];
}

/**
 * Delete custom template
 */
export function deleteCustomTemplate(id: string): void {
  const customTemplates = getCustomTemplates();
  const filtered = customTemplates.filter(t => t.id !== id);
  localStorage.setItem('review_response_templates', JSON.stringify(filtered));
}

