import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Types
export interface Bill {
  id: number;
  bill_number: string;
  business_id: number;
  branch_id?: number;
  customer_id?: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  bill_type: 'order' | 'appointment' | 'service' | 'subscription' | 'custom';
  reference_type?: string;
  reference_id?: number;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  service_charge: number;
  delivery_fee: number;
  tip_amount: number;
  adjustment_amount: number;
  total_amount: number;
  paid_amount: number;
  balance_due: number;
  payment_status: 'unpaid' | 'partially_paid' | 'paid' | 'refunded' | 'cancelled';
  payment_method?: string;
  payment_terms?: string;
  due_date?: string;
  status: 'draft' | 'issued' | 'sent' | 'viewed' | 'paid' | 'overdue' | 'cancelled' | 'refunded';
  currency: string;
  notes?: string;
  customer_notes?: string;
  terms_and_conditions?: string;
  is_printed: boolean;
  print_count: number;
  last_printed_at?: string;
  pdf_url?: string;
  pdf_generated_at?: string;
  issued_at?: string;
  sent_at?: string;
  viewed_at?: string;
  paid_at?: string;
  cancelled_at?: string;
  created_at: string;
  updated_at: string;
  items?: BillItem[];
  taxes?: BillTax[];
  payments?: BillPayment[];
  business?: any;
  branch?: any;
  customer?: any;
}

export interface BillItem {
  id: number;
  bill_id: number;
  item_type: string;
  item_id?: number;
  item_name: string;
  item_description?: string;
  quantity: number;
  unit?: string;
  unit_price: number;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_rate: number;
  discount_amount: number;
  total: number;
  sort_order: number;
}

export interface BillTax {
  id: number;
  bill_id: number;
  tax_name: string;
  tax_type: string;
  tax_rate: number;
  taxable_amount: number;
  tax_amount: number;
  sort_order: number;
}

export interface BillPayment {
  id: number;
  bill_id: number;
  payment_id?: number;
  payment_method: string;
  amount: number;
  transaction_id?: string;
  payment_gateway?: string;
  payment_status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_date?: string;
  notes?: string;
  created_at: string;
}

export interface CreateBillRequest {
  business_id: number;
  branch_id?: number;
  customer_id?: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  bill_type: string;
  reference_type?: string;
  reference_id?: number;
  items: CreateBillItem[];
  taxes?: CreateBillTax[];
  service_charge?: number;
  delivery_fee?: number;
  tip_amount?: number;
  adjustment_amount?: number;
  payment_terms?: string;
  due_date?: string;
  currency?: string;
  notes?: string;
  customer_notes?: string;
  terms_and_conditions?: string;
}

export interface CreateBillItem {
  item_type: string;
  item_id?: number;
  item_name: string;
  item_description?: string;
  quantity: number;
  unit?: string;
  unit_price: number;
  tax_rate?: number;
  discount_rate?: number;
  discount_amount?: number;
}

export interface CreateBillTax {
  tax_name: string;
  tax_type: string;
  tax_rate: number;
  taxable_amount: number;
}

export interface BillFilter {
  business_id?: number;
  branch_id?: number;
  customer_id?: number;
  bill_type?: string;
  status?: string;
  payment_status?: string;
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  max_amount?: number;
  search?: string;
}

export interface BillListResponse {
  bills: Bill[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

// API Service
export const billingService = {
  // Create a new bill
  createBill: async (businessId: number, branchId: number, data: Omit<CreateBillRequest, 'business_id' | 'branch_id'>): Promise<Bill> => {
    const response = await axios.post(`${API_BASE_URL}/businesses/${businessId}/branches/${branchId}/bills`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  // Create a quick bill (simplified)
  createQuickBill: async (businessId: number, branchId: number, data: any): Promise<Bill> => {
    const response = await axios.post(`${API_BASE_URL}/businesses/${businessId}/branches/${branchId}/quick-bills`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  // Get bill by ID
  getBill: async (billId: number): Promise<Bill> => {
    const response = await axios.get(`${API_BASE_URL}/bills/${billId}`, {
      withCredentials: true,
    });
    return response.data.data;
  },

  // Get bills with filtering
  getBills: async (businessId: number, filter?: Omit<BillFilter, 'business_id'>, page = 1, limit = 50): Promise<BillListResponse> => {
    const params = new URLSearchParams();
    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, value.toString());
        }
      });
    }
    params.append('page', page.toString());
    params.append('limit', limit.toString());

    const response = await axios.get(`${API_BASE_URL}/businesses/${businessId}/bills?${params.toString()}`, {
      withCredentials: true,
    });
    return response.data.data;
  },

  // Issue a bill
  issueBill: async (billId: number): Promise<void> => {
    await axios.post(`${API_BASE_URL}/bills/${billId}/issue`, {}, {
      withCredentials: true,
    });
  },

  // Record print
  recordPrint: async (billId: number): Promise<void> => {
    await axios.post(`${API_BASE_URL}/bills/${billId}/print`, {}, {
      withCredentials: true,
    });
  },

  // Record payment
  recordPayment: async (billId: number, payment: Partial<BillPayment>): Promise<void> => {
    await axios.post(`${API_BASE_URL}/bills/${billId}/payment`, payment, {
      withCredentials: true,
    });
  },

  // Cancel bill
  cancelBill: async (billId: number): Promise<void> => {
    await axios.post(`${API_BASE_URL}/bills/${billId}/cancel`, {}, {
      withCredentials: true,
    });
  },

  // Delete bill
  deleteBill: async (billId: number): Promise<void> => {
    await axios.delete(`${API_BASE_URL}/bills/${billId}`, {
      withCredentials: true,
    });
  },

  // Generate bill from order
  generateBillFromOrder: async (orderId: number): Promise<Bill> => {
    const response = await axios.post(`${API_BASE_URL}/orders/${orderId}/generate-bill`, {}, {
      withCredentials: true,
    });
    return response.data.data;
  },

  // Get business billing stats
  getBusinessStats: async (businessId: number): Promise<any> => {
    const response = await axios.get(`${API_BASE_URL}/businesses/${businessId}/billing-stats`, {
      withCredentials: true,
    });
    return response.data.data;
  },
};

// Helper functions
export const formatCurrency = (amount: number, currency = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);
};

export const getBillStatusColor = (status: string): string => {
  const colors: Record<string, string> = {
    draft: 'gray',
    issued: 'blue',
    sent: 'cyan',
    viewed: 'purple',
    paid: 'green',
    overdue: 'red',
    cancelled: 'gray',
    refunded: 'orange',
  };
  return colors[status] || 'gray';
};

export const getPaymentStatusColor = (status: string): string => {
  const colors: Record<string, string> = {
    unpaid: 'red',
    partially_paid: 'orange',
    paid: 'green',
    refunded: 'purple',
    cancelled: 'gray',
  };
  return colors[status] || 'gray';
};

// ============================================
// BILLING CONFIG TEMPLATE TYPES
// ============================================
//
// BILLING CONFIG OVERVIEW:
// -------------------------
// Billing configuration controls how orders are calculated (taxes, charges, discounts)
// and how receipts are generated and delivered.
//
// SCOPE & INHERITANCE:
// --------------------
// - BUSINESS scope: Default configuration for all branches
// - BRANCH scope: Branch-specific overrides (optional)
// - Resolution: Branch config is used if available, otherwise falls back to Business config
//
// VERSIONING:
// -----------
// - Each template can have multiple versions (DRAFT, ACTIVE, ARCHIVED)
// - Only one version can be ACTIVE at a time per template
// - Publishing a new version automatically archives the previous active version

/**
 * Scope type for billing configuration.
 * - BUSINESS: Default configuration for all branches in the business
 * - BRANCH: Branch-specific configuration that overrides business defaults
 */
export type BillingScopeType = 'BUSINESS' | 'BRANCH';

/**
 * Status of a billing configuration version.
 * - DRAFT: Work in progress, can be edited
 * - ACTIVE: Currently in use for billing calculations
 * - ARCHIVED: Previously active, kept for history
 */
export type BillingConfigStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

/**
 * Channel for receipt delivery.
 * - SMS: Text message to customer's phone
 * - WHATSAPP: WhatsApp message to customer
 * - EMAIL: Email to customer's email address
 * - PRINT: Physical receipt printed on a printer
 */
export type ReceiptChannel = 'SMS' | 'WHATSAPP' | 'EMAIL' | 'PRINT';

/**
 * Events that can trigger receipt generation.
 * - ORDER_CREATED: When a new order is placed
 * - PAYMENT_RECEIVED: When payment is recorded
 * - ORDER_COMPLETED: When order is marked as completed
 */
export type BillingEventType = 'ORDER_CREATED' | 'PAYMENT_RECEIVED' | 'ORDER_COMPLETED';

/** Type of printer hardware */
export type PrinterType = 'THERMAL' | 'DOT_MATRIX' | 'INKJET' | 'LASER';

/** Connection status of a printer */
export type PrinterConnectionStatus = 'ONLINE' | 'OFFLINE' | 'ERROR';

/**
 * Tax rule applied to orders.
 *
 * @example
 * // GST 18% on all items
 * { id: 'uuid', name: 'GST', rate: 18, tax_type: 'PERCENTAGE', applies_to: 'ALL', enabled: true }
 *
 * // Fixed ₹50 tax on services only
 * { id: 'uuid', name: 'Service Tax', rate: 50, tax_type: 'FIXED', applies_to: 'SERVICE', enabled: true }
 */
export interface TaxRule {
  /** Unique identifier (UUID) for this tax rule */
  id: string;
  /** Display name shown on receipts (e.g., "GST", "VAT", "Service Tax") */
  name: string;
  /** Tax rate value. For PERCENTAGE: the percentage (e.g., 18 for 18%). For FIXED: the amount. */
  rate: number;
  /** How the tax is calculated: PERCENTAGE of subtotal or FIXED amount */
  tax_type: 'PERCENTAGE' | 'FIXED';
  /** Which item categories this tax applies to */
  applies_to: 'ALL' | 'FOOD' | 'SERVICE' | 'PRODUCT';
  /** Whether this tax rule is currently active */
  enabled: boolean;
}

/**
 * Service charge rule added to orders.
 *
 * @example
 * // 10% service charge
 * { id: 'uuid', name: 'Service Charge', charge_type: 'PERCENTAGE', rate: 10, enabled: true }
 *
 * // Fixed ₹50 delivery fee
 * { id: 'uuid', name: 'Delivery Fee', charge_type: 'FIXED', rate: 50, enabled: true }
 */
export interface ServiceChargeRule {
  /** Unique identifier (UUID) for this service charge */
  id: string;
  /** Display name shown on receipts (e.g., "Service Charge", "Delivery Fee") */
  name: string;
  /** How the charge is calculated: PERCENTAGE of subtotal or FIXED amount */
  charge_type: 'PERCENTAGE' | 'FIXED';
  /** Charge value. For PERCENTAGE: the percentage. For FIXED: the amount. */
  rate: number;
  /** Whether this service charge is currently active */
  enabled: boolean;
}

/**
 * Discount rule that can be applied to orders.
 *
 * @example
 * // 10% loyalty discount (auto-applied)
 * { id: 'uuid', name: 'Loyalty Discount', discount_type: 'PERCENTAGE', rate: 10, auto_apply: true, enabled: true }
 *
 * // ₹100 off coupon (manually applied)
 * { id: 'uuid', name: 'Welcome Coupon', discount_type: 'FIXED', rate: 100, auto_apply: false, enabled: true }
 */
export interface DiscountRule {
  /** Unique identifier (UUID) for this discount */
  id: string;
  /** Display name shown on receipts (e.g., "Loyalty Discount", "First Order") */
  name: string;
  /** How the discount is calculated: PERCENTAGE of subtotal or FIXED amount */
  discount_type: 'PERCENTAGE' | 'FIXED';
  /** Discount value. For PERCENTAGE: the percentage (e.g., 10 for 10% off). For FIXED: the amount. */
  rate: number;
  /** If true, discount is automatically applied to all orders. If false, must be manually applied. */
  auto_apply: boolean;
  /** Whether this discount is currently active */
  enabled: boolean;
}

/**
 * Billing rules configuration for calculating order totals.
 *
 * Calculation order:
 * 1. Start with item subtotal
 * 2. Apply discounts (if any)
 * 3. Add service charges
 * 4. Calculate and add taxes
 * 5. Apply rounding
 */
export interface BillingRulesConfig {
  /** List of tax rules to apply. Multiple taxes can be applied (e.g., CGST + SGST). */
  taxes: TaxRule[];
  /** List of service charges to apply (e.g., service charge, delivery fee). */
  service_charges: ServiceChargeRule[];
  /** List of available discounts. Can be auto-applied or manually applied. */
  discounts: DiscountRule[];
  /**
   * How the final total is rounded.
   * - NONE: No rounding, keep exact decimal value
   * - UP: Always round up (e.g., 10.01 → 11)
   * - DOWN: Always round down (e.g., 10.99 → 10)
   * - NEAREST: Round to nearest value (e.g., 10.4 → 10, 10.6 → 11)
   */
  rounding_mode: 'NONE' | 'UP' | 'DOWN' | 'NEAREST';
  /** Number of decimal places for currency display. Common: 0 (INR), 2 (USD). Range: 0-4. */
  decimal_places: number;
}

/** Print routing rule for directing receipts to specific printers */
export interface PrintRoutingRule {
  /** Logical key of the printer to use */
  printer_key: string;
  /** Events that trigger printing to this printer */
  event_types: BillingEventType[];
  /** Number of copies to print */
  copies: number;
}

/**
 * Receipt template for a specific channel and event.
 *
 * Templates use placeholder syntax for dynamic content:
 * - {{order.number}} - Order number
 * - {{customer.name}} - Customer name
 * - {{items}} ... {{/items}} - Loop over order items
 * - {{total}} - Grand total
 *
 * @example
 * // SMS order confirmation
 * {
 *   id: 'uuid',
 *   channel: 'SMS',
 *   event_triggers: ['ORDER_CREATED'],
 *   name: 'Order Confirmation',
 *   template_body: 'Order #{{order.number}} confirmed! Total: {{total}}',
 *   enabled: true
 * }
 */
export interface ReceiptTemplate {
  /** Unique identifier (UUID) for this template */
  id: string;
  /** Delivery channel for this receipt */
  channel: ReceiptChannel;
  /** @deprecated Use event_triggers instead */
  event_type?: BillingEventType;
  /** Events that trigger this template. A template can be triggered by multiple events. */
  event_triggers: BillingEventType[];
  /** Display name for this template (e.g., "Order Confirmation SMS") */
  name: string;
  /** Optional description of what this template is for */
  description?: string;
  /** Whether this template is currently active */
  enabled: boolean;
  /** Template content with placeholders. Use {{placeholder}} syntax. */
  template_body?: string;
  /** Print routing rules for PRINT channel */
  print_routing?: PrintRoutingRule[];
}

/**
 * Receipt and notification settings.
 *
 * Controls:
 * - Which receipts are sent and when (templates)
 * - Printing defaults (copies)
 * - Auto-send behavior (SMS, email on order creation)
 */
export interface ReceiptSettingsConfig {
  /** List of receipt templates for different channels and events */
  templates: ReceiptTemplate[];
  /** Number of copies to print by default (1-5) */
  default_print_copies: number;
  /** Automatically print when an order is created */
  auto_print_on_order: boolean;
  /** Automatically send SMS when an order is created */
  auto_send_sms: boolean;
  /** Automatically send email when an order is created */
  auto_send_email: boolean;
}

/**
 * Complete billing configuration payload.
 *
 * This is the main configuration stored in billing_config_versions.
 *
 * SCOPE & INHERITANCE:
 * - Configurations can be set at BUSINESS level (default for all branches)
 * - Branches can have their own configuration that overrides the business default
 * - When resolving config for a branch, the system first looks for branch-specific config,
 *   then falls back to business config if none exists
 *
 * VERSIONING:
 * - Each configuration template can have multiple versions
 * - Only one version is ACTIVE at a time
 * - Draft versions can be edited and tested before publishing
 * - Publishing a new version automatically archives the previous active version
 */
export interface BillingConfigPayload {
  /** Billing calculation rules (taxes, charges, discounts, rounding) */
  billing_rules: BillingRulesConfig;
  /** Receipt and notification settings */
  receipt_settings: ReceiptSettingsConfig;
}

/**
 * Billing configuration template.
 *
 * A template is a named container for billing configuration versions.
 * Each business/branch can have multiple templates, but only one can be the default.
 * The default template's active version is used for billing calculations.
 */
export interface BillingConfigTemplate {
  /** Unique identifier */
  id: number;
  /** Scope type: BUSINESS (default for all branches) or BRANCH (branch-specific) */
  scope_type: BillingScopeType;
  /** ID of the business or branch this template belongs to */
  scope_id: number;
  /** Business ID (for BRANCH scope, references the parent business) */
  business_id?: number;
  /** Display name for this template (e.g., "Standard Billing", "Dine-in Config") */
  name: string;
  /** Optional description of what this template is for */
  description?: string;
  /** If true, this template's active version is used for billing calculations */
  is_default: boolean;
  /** User ID who created this template */
  created_by: number;
  /** ISO timestamp when created */
  created_at: string;
  /** ISO timestamp when last updated */
  updated_at: string;
  /** List of versions for this template */
  versions?: BillingConfigVersion[];
}

/**
 * A version of a billing configuration.
 *
 * Versions allow you to:
 * - Create drafts and test before publishing
 * - Keep history of previous configurations
 * - Roll back if needed (by publishing an archived version)
 *
 * Lifecycle: DRAFT → ACTIVE → ARCHIVED
 */
export interface BillingConfigVersion {
  /** Unique identifier */
  id: number;
  /** ID of the parent template */
  template_id: number;
  /** Version number (auto-incremented per template) */
  version_number: number;
  /** Current status: DRAFT (editable), ACTIVE (in use), ARCHIVED (historical) */
  status: BillingConfigStatus;
  /** If this version was created from another, the source version ID */
  source_version_id?: number;
  /** The actual billing configuration */
  config_payload: BillingConfigPayload;
  /** User ID who created this version */
  created_by: number;
  /** ISO timestamp when created */
  created_at: string;
  /** ISO timestamp when last updated */
  updated_at: string;
  /** ISO timestamp when published (status changed to ACTIVE) */
  published_at?: string;
  /** User ID who published this version */
  published_by?: number;
}

/**
 * Printer configuration for a branch.
 *
 * Each branch can have multiple printers configured with logical keys
 * that can be referenced in receipt templates for print routing.
 */
export interface BranchPrinter {
  /** Unique identifier */
  id: number;
  /** Branch this printer belongs to */
  branch_id: number;
  /** Logical key used to reference this printer in templates (e.g., "kitchen", "counter") */
  logical_key: string;
  /** Display name for this printer */
  name: string;
  /** Hardware identifier (e.g., MAC address, serial number) */
  device_identifier?: string;
  /** Type of printer hardware */
  printer_type: PrinterType;
  /** Current connection status */
  connection_status: PrinterConnectionStatus;
  /** IP address for network printers */
  ip_address?: string;
  /** Port for network printers */
  port?: number;
  /** Whether this printer is currently active */
  is_active: boolean;
  /** Additional printer-specific settings */
  settings?: Record<string, unknown>;
  /** ISO timestamp when created */
  created_at: string;
  /** ISO timestamp when last updated */
  updated_at: string;
}

// ============================================
// REQUEST TYPES
// ============================================

/** Request to create a new billing config template */
export interface CreateBillingConfigTemplateRequest {
  /** Scope type: BUSINESS or BRANCH */
  scope_type: BillingScopeType;
  /** ID of the business or branch */
  scope_id: number;
  /** Business ID (required for BRANCH scope) */
  business_id?: number;
  /** Display name for the template */
  name: string;
  /** Optional description */
  description?: string;
  /** Set as default template for this scope */
  is_default?: boolean;
}

/** Request to update a billing config template */
export interface UpdateBillingConfigTemplateRequest {
  /** New display name */
  name?: string;
  /** New description */
  description?: string;
  /** Set as default template */
  is_default?: boolean;
}

/** Request to create a new billing config version */
export interface CreateBillingConfigVersionRequest {
  /** ID of the parent template */
  template_id: number;
  /** The billing configuration */
  config_payload: BillingConfigPayload;
}

/** Request to update a billing config version (only DRAFT versions can be updated) */
export interface UpdateBillingConfigVersionRequest {
  /** Updated billing configuration */
  config_payload?: BillingConfigPayload;
}

/** Request to import a billing config from business to branch */
export interface ImportBillingConfigRequest {
  /** ID of the source template to copy from */
  source_template_id: number;
  /** ID of the target branch */
  target_branch_id: number;
  /** Name for the new template (defaults to source name + " (Copy)") */
  new_name?: string;
}

/** Request to create a new branch printer */
export interface CreateBranchPrinterRequest {
  /** Branch ID */
  branch_id: number;
  /** Logical key for referencing in templates */
  logical_key: string;
  /** Display name */
  name: string;
  /** Hardware identifier */
  device_identifier?: string;
  /** Printer type */
  printer_type: PrinterType;
  /** IP address for network printers */
  ip_address?: string;
  /** Port for network printers */
  port?: number;
  /** Initial connection status */
  connection_status?: PrinterConnectionStatus;
  /** Whether printer is active */
  is_active?: boolean;
  /** Additional settings */
  settings?: Record<string, unknown>;
}

/** Request to update a branch printer */
export interface UpdateBranchPrinterRequest {
  /** New logical key */
  logical_key?: string;
  /** New display name */
  name?: string;
  /** New hardware identifier */
  device_identifier?: string;
  /** New printer type */
  printer_type?: PrinterType;
  /** New IP address */
  ip_address?: string;
  /** New port */
  port?: number;
  /** New connection status */
  connection_status?: PrinterConnectionStatus;
  /** New active status */
  is_active?: boolean;
  /** New settings */
  settings?: Record<string, unknown>;
}

// ============================================
// RESPONSE TYPES
// ============================================

/**
 * Resolved billing configuration for a scope.
 *
 * When requesting config for a branch, the system:
 * 1. First looks for a branch-specific default template with an active version
 * 2. If not found, falls back to the business default template
 * 3. The `source` field indicates where the config came from
 */
export interface ResolvedBillingConfig {
  /** The template that was resolved */
  template: BillingConfigTemplate;
  /** The active version of the template */
  version: BillingConfigVersion;
  /** Where the config came from: BRANCH (branch-specific), BUSINESS (fallback), DEFAULT (system default) */
  source: 'BRANCH' | 'BUSINESS' | 'DEFAULT';
}

/** Request to preview a receipt template with sample data */
export interface PreviewReceiptRequest {
  /** ID of the template to preview */
  template_id: string;
  /** Channel to preview for */
  channel: ReceiptChannel;
  /** Event type to simulate */
  event_type: BillingEventType;
  /** Custom sample data to use for placeholders */
  sample_data?: Record<string, unknown>;
  /** If provided, preview this body directly instead of looking up by template_id */
  template_body?: string;
}

/** Response from receipt preview */
export interface PreviewReceiptResponse {
  /** Rendered plain text version */
  rendered_text: string;
  /** Rendered HTML version */
  rendered_html: string;
  /** Debug information about the preview */
  debug_info?: {
    template_id: string;
    channel: ReceiptChannel;
    placeholders: string[];
    sample_data: Record<string, unknown>;
  };
}

/**
 * Template placeholder information.
 *
 * Placeholders are used in receipt templates to insert dynamic content.
 * Use {{key}} syntax in templates.
 */
export interface TemplatePlaceholder {
  /** Placeholder key (e.g., "order.number", "customer.name") */
  key: string;
  /** Human-readable description of what this placeholder contains */
  description: string;
  /** Category for grouping in UI */
  category: 'order' | 'customer' | 'items' | 'totals' | 'business' | 'branch' | 'payment' | 'misc';
  /** Sample value for preview */
  sample: string;
}

// ============================================
// BILLING CONFIG TEMPLATE API SERVICE
// ============================================

export const billingConfigService = {
  // Template CRUD
  createTemplate: async (data: CreateBillingConfigTemplateRequest): Promise<BillingConfigTemplate> => {
    const response = await axios.post(`${API_BASE_URL}/billing-config-templates`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  getTemplatesByScope: async (scopeType: BillingScopeType, scopeId: number): Promise<BillingConfigTemplate[]> => {
    const response = await axios.get(`${API_BASE_URL}/billing-config-templates`, {
      params: { scope_type: scopeType, scope_id: scopeId },
      withCredentials: true,
    });
    return response.data.data || [];
  },

  getTemplateById: async (templateId: number): Promise<BillingConfigTemplate> => {
    const response = await axios.get(`${API_BASE_URL}/billing-config-templates/${templateId}`, {
      withCredentials: true,
    });
    return response.data.data;
  },

  updateTemplate: async (templateId: number, data: UpdateBillingConfigTemplateRequest): Promise<BillingConfigTemplate> => {
    const response = await axios.put(`${API_BASE_URL}/billing-config-templates/${templateId}`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  deleteTemplate: async (templateId: number): Promise<void> => {
    await axios.delete(`${API_BASE_URL}/billing-config-templates/${templateId}`, {
      withCredentials: true,
    });
  },

  setDefaultTemplate: async (
    templateId: number,
    scopeType: BillingScopeType,
    scopeId: number
  ): Promise<BillingConfigTemplate> => {
    const response = await axios.post(
      `${API_BASE_URL}/billing-config-templates/${templateId}/set-default`,
      {},
      {
        params: { scope_type: scopeType, scope_id: scopeId },
        withCredentials: true,
      }
    );
    return response.data.data;
  },

  // Version CRUD
  createVersion: async (data: CreateBillingConfigVersionRequest): Promise<BillingConfigVersion> => {
    const response = await axios.post(`${API_BASE_URL}/billing-config-versions`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  getVersionById: async (versionId: number): Promise<BillingConfigVersion> => {
    const response = await axios.get(`${API_BASE_URL}/billing-config-versions/${versionId}`, {
      withCredentials: true,
    });
    return response.data.data;
  },

  getVersionsByTemplate: async (templateId: number): Promise<BillingConfigVersion[]> => {
    const response = await axios.get(`${API_BASE_URL}/billing-config-templates/${templateId}/versions`, {
      withCredentials: true,
    });
    return response.data.data || [];
  },

  updateVersion: async (versionId: number, data: UpdateBillingConfigVersionRequest): Promise<BillingConfigVersion> => {
    const response = await axios.put(`${API_BASE_URL}/billing-config-versions/${versionId}`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  deleteVersion: async (versionId: number): Promise<void> => {
    await axios.delete(`${API_BASE_URL}/billing-config-versions/${versionId}`, {
      withCredentials: true,
    });
  },

  publishVersion: async (versionId: number): Promise<BillingConfigVersion> => {
    const response = await axios.post(`${API_BASE_URL}/billing-config-versions/${versionId}/publish`, {}, {
      withCredentials: true,
    });
    return response.data.data;
  },

  archiveVersion: async (versionId: number): Promise<BillingConfigVersion> => {
    const response = await axios.post(`${API_BASE_URL}/billing-config-versions/${versionId}/archive`, {}, {
      withCredentials: true,
    });
    return response.data.data;
  },

  // Import & Resolution
  importFromBusiness: async (data: ImportBillingConfigRequest): Promise<BillingConfigTemplate> => {
    const response = await axios.post(`${API_BASE_URL}/billing-config-templates/import`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  resolveActiveConfig: async (scopeType: BillingScopeType, scopeId: number, businessId: number): Promise<ResolvedBillingConfig> => {
    const response = await axios.get(`${API_BASE_URL}/billing-config/resolve`, {
      params: { scope_type: scopeType, scope_id: scopeId, business_id: businessId },
      withCredentials: true,
    });
    return response.data.data;
  },

  // Preview & Placeholders
  previewReceipt: async (versionId: number, data: PreviewReceiptRequest): Promise<PreviewReceiptResponse> => {
    const response = await axios.post(`${API_BASE_URL}/billing-config-versions/${versionId}/preview`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  getTemplatePlaceholders: async (): Promise<TemplatePlaceholder[]> => {
    const response = await axios.get(`${API_BASE_URL}/billing-config/placeholders`, {
      withCredentials: true,
    });
    return response.data.data || [];
  },

  seedDefaultConfig: async (scopeType: BillingScopeType, scopeId: number): Promise<void> => {
    await axios.post(
      `${API_BASE_URL}/billing-config/seed-default`,
      { scope_type: scopeType, scope_id: scopeId },
      { withCredentials: true }
    );
  },
};

// ============================================
// BRANCH PRINTER API SERVICE
// ============================================

export const branchPrinterService = {
  createPrinter: async (data: CreateBranchPrinterRequest): Promise<BranchPrinter> => {
    const response = await axios.post(`${API_BASE_URL}/branch-printers`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  getPrintersByBranch: async (branchId: number): Promise<BranchPrinter[]> => {
    const response = await axios.get(`${API_BASE_URL}/branches/${branchId}/printers`, {
      withCredentials: true,
    });
    return response.data.data || [];
  },

  getPrinterById: async (printerId: number): Promise<BranchPrinter> => {
    const response = await axios.get(`${API_BASE_URL}/branch-printers/${printerId}`, {
      withCredentials: true,
    });
    return response.data.data;
  },

  updatePrinter: async (printerId: number, data: UpdateBranchPrinterRequest): Promise<BranchPrinter> => {
    const response = await axios.put(`${API_BASE_URL}/branch-printers/${printerId}`, data, {
      withCredentials: true,
    });
    return response.data.data;
  },

  deletePrinter: async (printerId: number): Promise<void> => {
    await axios.delete(`${API_BASE_URL}/branch-printers/${printerId}`, {
      withCredentials: true,
    });
  },
};

// ============================================
// NEW VISUAL BUILDER TYPES
// ============================================

/**
 * How item-level tax interacts with global tax rules.
 * - ITEM_ONLY: Only item-level taxes apply, global tax rules are ignored
 * - ITEM_PLUS_GLOBAL: Item taxes apply first, then global taxes on top
 * - GLOBAL_ONLY: Ignore item taxes, use only global tax rules
 */
export type ItemTaxMode = 'ITEM_ONLY' | 'ITEM_PLUS_GLOBAL' | 'GLOBAL_ONLY';

/**
 * Base for calculating tax.
 * - SUBTOTAL: Calculate on subtotal (before service charges)
 * - SUBTOTAL_PLUS_SERVICE: Calculate on subtotal + service charges
 */
export type TaxRuleBase = 'SUBTOTAL' | 'SUBTOTAL_PLUS_SERVICE';

/**
 * What items the tax applies to.
 * - ALL: All items
 * - SERVICES: Only service items
 * - PRODUCTS: Only product items
 */
export type TaxRuleAppliesTo = 'ALL' | 'SERVICES' | 'PRODUCTS';

/**
 * Base for calculating service charge.
 * - SUBTOTAL: Calculate on subtotal
 * - SUBTOTAL_MINUS_DISCOUNT: Calculate on subtotal after discounts
 */
export type ServiceChargeRuleBase = 'SUBTOTAL' | 'SUBTOTAL_MINUS_DISCOUNT';

/**
 * When discount is applied in the calculation.
 * - BEFORE_TAX: Discount applied before tax calculation
 * - AFTER_TAX: Discount applied after tax calculation
 */
export type DiscountPosition = 'BEFORE_TAX' | 'AFTER_TAX';

/**
 * Condition for applying a discount.
 * - ALWAYS: Always apply
 * - MIN_SUBTOTAL: Apply only if subtotal >= minValue
 */
export type DiscountCondition = 'ALWAYS' | 'MIN_SUBTOTAL';

/**
 * How the final total is rounded.
 * - NONE: No rounding
 * - UP: Always round up
 * - DOWN: Always round down
 * - NEAREST: Round to nearest
 */
export type BillingRoundingMode = 'NONE' | 'UP' | 'DOWN' | 'NEAREST';

/**
 * New tax rule for visual builder.
 */
export interface NewTaxRule {
  id: string;
  label: string;
  type: 'PERCENTAGE' | 'FIXED';
  rate: number;
  base: TaxRuleBase;
  applies_to: TaxRuleAppliesTo;
  enabled: boolean;
}

/**
 * New service charge rule for visual builder.
 */
export interface NewServiceChargeRule {
  id: string;
  label: string;
  type: 'PERCENTAGE' | 'FIXED';
  rate: number;
  base: ServiceChargeRuleBase;
  enabled: boolean;
}

/**
 * New discount rule for visual builder.
 */
export interface NewDiscountRule {
  id: string;
  label: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  position: DiscountPosition;
  condition: DiscountCondition;
  min_value?: number;
  enabled: boolean;
}

/**
 * Rounding configuration.
 */
export interface RoundingConfig {
  mode: BillingRoundingMode;
  precision: number;
}

/**
 * Calculation configuration for the visual builder.
 * Defines how amounts are calculated (taxes, service charges, discounts).
 */
export interface CalculationConfig {
  item_tax_mode: ItemTaxMode;
  service_charges: NewServiceChargeRule[];
  global_taxes: NewTaxRule[];
  order_discounts: NewDiscountRule[];
  rounding: RoundingConfig;
  currency: string;
}

// ============================================
// LAYOUT BUILDER TYPES
// ============================================

/**
 * Section type in the layout.
 */
export type SectionType = 'HEADER' | 'DETAILS' | 'ITEMS' | 'TOTALS' | 'FOOTER';

/**
 * Component kind in a section.
 */
export type ComponentKind =
  | 'BUSINESS_INFO'
  | 'BRANCH_INFO'
  | 'CUSTOMER_INFO'
  | 'ORDER_INFO'
  | 'ITEMS_TABLE'
  | 'SUBTOTAL'
  | 'SERVICE_CHARGES'
  | 'TAX_BREAKDOWN'
  | 'DISCOUNTS'
  | 'GRAND_TOTAL'
  | 'PAYMENT_INFO'
  | 'QR_CODE'
  | 'CUSTOM_TEXT'
  | 'DIVIDER'
  | 'SPACER';

/**
 * Component configuration in a section.
 */
export interface ComponentConfig {
  kind: ComponentKind;
  label?: string;
  visible?: boolean;
  style?: Record<string, string>;
  custom_text?: string;
}

/**
 * Section configuration in the layout.
 */
export interface SectionConfig {
  id: string;
  type: SectionType;
  components: ComponentConfig[];
  visible?: boolean;
}

/**
 * Totals display options.
 */
export interface TotalsDisplayOptions {
  show_subtotal: boolean;
  show_service_charges: boolean;
  show_taxes: boolean;
  show_discounts: boolean;
  highlight_grand_total: boolean;
}

/**
 * Layout configuration for the visual builder.
 * Defines how the receipt/bill looks.
 */
export interface LayoutConfig {
  sections: SectionConfig[];
  totals_display: TotalsDisplayOptions;
}

/**
 * Complete billing template payload for the visual builder.
 */
export interface BillingTemplatePayload {
  calculation: CalculationConfig;
  layout: LayoutConfig;
}

// ============================================
// CALCULATION RESULT TYPES
// ============================================

/**
 * Calculated line item result.
 */
export interface CalculatedLineItem {
  id: string;
  name: string;
  type: string;
  category_id?: number;
  quantity: number;
  unit_price: number;
  line_base: number;
  line_item_tax: number;
  line_total: number;
}

/**
 * Tax breakdown item for billing calculation.
 */
export interface BillingTaxBreakdownItem {
  id: string;
  label: string;
  rate: number;
  base: number;
  amount: number;
}

/**
 * Service charge breakdown item for billing calculation.
 */
export interface BillingServiceChargeBreakdownItem {
  id: string;
  label: string;
  rate: number;
  base: number;
  amount: number;
}

/**
 * Discount breakdown item for billing calculation.
 */
export interface BillingDiscountBreakdownItem {
  id: string;
  label: string;
  type: string;
  value: number;
  position: string;
  amount: number;
}

/**
 * Complete bill calculation result.
 */
export interface BillCalculationResult {
  line_items: CalculatedLineItem[];
  /** Sum of line_base (quantity * unit_price) for all items */
  subtotal_base: number;
  /** Sum of item-level taxes */
  subtotal_item_tax: number;
  /** Sum of line_total (base + item tax) for all items */
  subtotal_with_item_tax: number;
  service_charges: BillingServiceChargeBreakdownItem[];
  total_service_charges: number;
  discounts_before_tax: BillingDiscountBreakdownItem[];
  total_discounts_before_tax: number;
  global_taxes: BillingTaxBreakdownItem[];
  total_global_taxes: number;
  discounts_after_tax: BillingDiscountBreakdownItem[];
  total_discounts_after_tax: number;
  rounding_adjustment: number;
  grand_total: number;
  currency: string;
}

/**
 * Input item for bill calculation.
 */
export interface BillLineItemInput {
  id: string;
  name: string;
  quantity: number;
  unit_price: number;
  item_tax_rate?: number;
  category?: string;
}

/**
 * Default billing template option.
 */
export interface DefaultBillingTemplate {
  id: string;
  name: string;
  description: string;
  calculation: CalculationConfig;
  layout: LayoutConfig;
}

// ============================================
// VISUAL BUILDER API SERVICE
// ============================================

export const billingCalculationService = {
  /**
   * Calculate a bill using the new calculation engine.
   * Use this for live preview in the visual builder.
   */
  calculateBill: async (
    items: BillLineItemInput[],
    config: CalculationConfig
  ): Promise<BillCalculationResult> => {
    const response = await axios.post(
      `${API_BASE_URL}/billing/calculate`,
      { items, config },
      { withCredentials: true }
    );
    return response.data.result;
  },

  /**
   * Get available default billing templates.
   * Use these as starting points for the visual builder.
   */
  getDefaultTemplates: async (): Promise<DefaultBillingTemplate[]> => {
    const response = await axios.get(`${API_BASE_URL}/billing/default-templates`, {
      withCredentials: true,
    });
    return response.data.templates || [];
  },
};
