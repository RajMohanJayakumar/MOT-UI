'use client';

/**
 * CreateVisitModal - Unified wizard for creating Orders, Services, or Queue entries
 * Automatically creates CustomerActivity for tracking with QR code and PIN
 */

import { useState, useEffect, useMemo } from 'react';
import {
  X, Search, User, Phone, Mail, Plus, Minus, ShoppingCart, Loader2, Trash2,
  Users, ChevronRight, ChevronLeft, Check, QrCode, Key, Copy, CheckCircle,
  ShoppingBag, Wrench, LayoutGrid,
} from 'lucide-react';
import { Button, cn } from '@mot/ui';
import { QRCodeSVG } from 'qrcode.react';
import { useCustomerSearch, type CustomerSearchResult } from '../hooks/useBusiness';
import { useCreateOrder, type CreateOrderRequest, type CreateOrderItemRequest } from '../hooks/useBusinessOrders';
import { useCreateQueueEntry, type CreateQueueEntryRequest } from '../hooks/useBusinessQueue';
import { useOrderItems, useOrderCategories } from '../hooks/useOrderItems';
import { useServices, useServiceCategories } from '../hooks/useServices';
import { useCreateCustomerActivity } from '../hooks/useProcessStages';
import { useTaxGroups } from '../hooks/useTax';
import type { TaxGroup, TaxComponent } from '@mot/api-client';
import { StationPicker, type StationPickerValue } from './manage/StationPicker';


// Types
type VisitType = 'order' | 'service' | 'queue';
type WizardStep = 'type' | 'customer' | 'items' | 'options' | 'confirmation';

interface CartItem {
  item_id: number;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
  type: 'order_item' | 'service';
}

interface CreateVisitModalProps {
  businessId: number;
  branchId?: number;
  onClose: () => void;
  onSuccess?: (_result: VisitResult) => void;
  initialType?: VisitType;
}

interface VisitResult {
  type: VisitType;
  id: number;
  trackingToken?: string;
  pin?: string;
  qrCodeUrl?: string;
  orderNumber?: string;
  queueNumber?: string;
}

export function CreateVisitModal({ businessId, branchId, onClose, onSuccess, initialType }: CreateVisitModalProps) {
  // Wizard state
  const [step, setStep] = useState<WizardStep>(initialType ? 'items' : 'type');
  const [visitType, setVisitType] = useState<VisitType>(initialType || 'order');

  // Customer state - unified flow (no guest/existing split)
  // Note: selectedCustomer and matchedCustomer are part of customer matching feature (to be completed)
  const [selectedCustomer] = useState<CustomerSearchResult | null>(null);
  const [customerData, setCustomerData] = useState({
    name: '',
    phone: '',
    email: '',
  });
  const [, setMatchedCustomer] = useState<CustomerSearchResult | null>(null);

  // Cart/Items state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  // Options state
  const [options, setOptions] = useState({
    order_type: 'dine_in' as 'dine_in' | 'takeaway' | 'delivery' | 'pickup',
    party_size: 1,
    notes: '',
    add_to_queue: false,
    queue_type: 'general',
  });

  // Station assignment state
  const [stationValue, setStationValue] = useState<StationPickerValue>({
    stationId: undefined,
    assignmentMode: 'unassigned',
  });

  // Result state
  const [result, setResult] = useState<VisitResult | null>(null);
  const [copied, setCopied] = useState<'pin' | 'link' | null>(null);

  // API hooks - search by phone or email for auto-matching
  const searchQuery = customerData.phone.length >= 3 ? customerData.phone :
                      customerData.email.length >= 3 ? customerData.email : '';
  const { data: searchResults } = useCustomerSearch(businessId, searchQuery);
  const { data: orderItems, isLoading: itemsLoading } = useOrderItems(businessId, { branchId });
  // Always fetch services to check if there are any (for auto-skip logic)
  const { data: services, isLoading: servicesLoading } = useServices(businessId, { branchId });
  const { data: orderCategories } = useOrderCategories(businessId, { branchId, enabled: visitType === 'order' });
  const { data: serviceCategories } = useServiceCategories(businessId, { branchId, enabled: visitType === 'service' });
  const createOrder = useCreateOrder();
  const createQueueEntry = useCreateQueueEntry();
  const createActivity = useCreateCustomerActivity();

  // Tax groups for tax calculation
  const { data: taxGroups } = useTaxGroups(businessId);

  // Check if there are any services - if not, skip type selection and go straight to order
  const hasServices = useMemo(() => (services || []).length > 0, [services]);
  const hasOrderItems = useMemo(() => (orderItems || []).length > 0, [orderItems]);

  // Auto-skip to items step with order type if no services available
  useEffect(() => {
    if (!initialType && step === 'type' && !servicesLoading && !hasServices && hasOrderItems) {
      setVisitType('order');
      setStep('items');
    }
  }, [initialType, step, servicesLoading, hasServices, hasOrderItems]);

  // Categories based on visit type
  const categories = useMemo(() => {
    return visitType === 'service' ? (serviceCategories || []) : (orderCategories || []);
  }, [visitType, orderCategories, serviceCategories]);

  // All items based on visit type (search filtering done in ItemsStep with local state)
  const allItems = useMemo((): any[] => {
    return visitType === 'service' ? (services || []) : (orderItems || []);
  }, [orderItems, services, visitType]);

  // Get default tax group
  const defaultTaxGroup = useMemo((): TaxGroup | null => {
    if (!taxGroups || taxGroups.length === 0) return null;
    return taxGroups.find((tg: TaxGroup) => tg.is_default && tg.is_active) ||
           taxGroups.find((tg: TaxGroup) => tg.is_active) || null;
  }, [taxGroups]);

  // Calculate totals with tax
  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  // Calculate tax breakdown
  const taxCalculation = useMemo(() => {
    if (!defaultTaxGroup || subtotal === 0) {
      return { taxAmount: 0, taxBreakdown: [], total: subtotal, taxType: null, taxRate: 0 };
    }

    const taxRate = defaultTaxGroup.total_rate;
    const taxType = defaultTaxGroup.tax_type;
    let taxableAmount: number;
    let taxAmount: number;
    let total: number;

    if (taxType === 'inclusive') {
      // Tax is included in the price
      taxableAmount = subtotal / (1 + taxRate / 100);
      taxAmount = subtotal - taxableAmount;
      total = subtotal;
    } else {
      // Tax is exclusive (added on top)
      taxableAmount = subtotal;
      taxAmount = subtotal * taxRate / 100;
      total = subtotal + taxAmount;
    }

    // Calculate component breakdown
    const taxBreakdown = (defaultTaxGroup.components || []).map((comp: TaxComponent) => ({
      name: comp.name,
      rate: comp.rate,
      amount: taxableAmount * comp.rate / 100,
    }));

    return { taxAmount, taxBreakdown, total, taxType, taxRate };
  }, [defaultTaxGroup, subtotal]);

  // Auto-match customer when phone/email matches
  useEffect(() => {
    if (searchResults && searchResults.length > 0 && !selectedCustomer) {
      // Check for exact match on phone or email
      const exactMatch = searchResults.find((c: CustomerSearchResult) =>
        (customerData.phone && c.phone_number === customerData.phone) ||
        (customerData.email && c.email?.toLowerCase() === customerData.email.toLowerCase())
      );
      if (exactMatch) {
        setMatchedCustomer(exactMatch);
      } else {
        setMatchedCustomer(null);
      }
    } else {
      setMatchedCustomer(null);
    }
  }, [searchResults, customerData.phone, customerData.email, selectedCustomer]);

  // Handlers
  
  const addToCart = (item: any) => {
    const itemType = visitType === 'service' ? 'service' : 'order_item';
    setCart(prev => {
      const existing = prev.find(c => c.item_id === item.id && c.type === itemType);
      if (existing) {
        return prev.map(c => c.item_id === item.id && c.type === itemType ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, {
        item_id: item.id,
        name: item.name,
        price: item.base_price || item.price || 0,
        quantity: 1,
        type: itemType,
      }];
    });
  };
  
  const updateQuantity = (itemId: number, delta: number) => {
    setCart(prev => prev.map(c => {
      if (c.item_id === itemId) {
        const newQty = c.quantity + delta;
        return newQty > 0 ? { ...c, quantity: newQty } : c;
      }
      return c;
    }).filter(c => c.quantity > 0));
  };
  
  const removeFromCart = (itemId: number) => {
    setCart(prev => prev.filter(c => c.item_id !== itemId));
  };
  
  const copyToClipboard = async (text: string, type: 'pin' | 'link') => {
    await navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSubmit = async () => {
    try {
      const customerInfo = selectedCustomer ? {
        customer_user_id: selectedCustomer.id,
        customer_name: selectedCustomer.name,
        customer_phone: selectedCustomer.phone_number,
        customer_email: selectedCustomer.email,
      } : {
        customer_name: customerData.name,
        customer_phone: customerData.phone || undefined,
        customer_email: customerData.email || undefined,
      };

      let visitResult: VisitResult;

      if (visitType === 'order') {
        const orderItems: CreateOrderItemRequest[] = cart.map(c => ({
          item_id: c.item_id,
          item_name: c.name,
          quantity: c.quantity,
          unit_price: c.price,
          special_instructions: c.notes,
        }));

        const orderData: CreateOrderRequest = {
          business_id: businessId,
          branch_id: branchId,
          order_type: options.order_type,
          notes: options.notes || undefined,
          items: orderItems,
          tax_amount: taxCalculation.taxAmount,
          // Station assignment
          station_id: stationValue.stationId,
          station_assignment_mode: stationValue.assignmentMode,
          ...customerInfo,
        };

        const order = await createOrder.mutateAsync(orderData);
        visitResult = {
          type: 'order',
          id: order.id,
          orderNumber: order.order_number,
          trackingToken: (order as any).tracking_token,
          pin: order.completion_pin,
          qrCodeUrl: order.completion_qr_code,
        };

        // Always create queue entry for orders (customer is on-site)
        // queue_type must be 'general', 'service', 'item', or 'booking' - use 'item' for orders
        await createQueueEntry.mutateAsync({
          businessId,
          data: {
            branch_id: branchId,
            queue_type: 'item',
            party_size: options.party_size,
            notes: `Order #${order.order_number}`,
            ...customerInfo,
          },
        });
      } else {
        // Service - create queue entry with service type
        const queueData: CreateQueueEntryRequest = {
          branch_id: branchId,
          queue_type: 'service',
          party_size: options.party_size,
          notes: cart.map(c => `${c.quantity}x ${c.name}`).join(', '),
          // Station assignment
          station_id: stationValue.stationId,
          station_assignment_mode: stationValue.assignmentMode,
          ...customerInfo,
        };

        const entry = await createQueueEntry.mutateAsync({ businessId, data: queueData });
        visitResult = {
          type: 'service',
          id: entry.id,
          queueNumber: entry.token_number,
          trackingToken: (entry as any).tracking_token,
          pin: (entry as any).completion_pin,
        };
      }

      setResult(visitResult);
      setStep('confirmation');
    } catch (err: any) {
      console.error('Failed to create visit:', err);
      alert(`Failed to create: ${err.message || 'Unknown error'}`);
    }
  };

  const handleDone = () => {
    if (result) onSuccess?.(result);
    onClose();
  };

  const canProceed = () => {
    switch (step) {
      case 'type': return true;
      case 'items': return cart.length > 0;
      case 'options': return true;
      default: return false;
    }
  };

  const nextStep = () => {
    const steps: WizardStep[] = ['type', 'items', 'options', 'confirmation'];
    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 2) {
      setStep(steps[currentIndex + 1]);
    } else if (step === 'options') {
      handleSubmit();
    }
  };

  const prevStep = () => {
    const steps: WizardStep[] = ['type', 'items', 'options'];
    const currentIndex = steps.indexOf(step);
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1]);
    }
  };

  const isLoading = createOrder.isPending || createQueueEntry.isPending || createActivity.isPending;

  const stepTitles: Record<WizardStep, string> = {
    type: 'What would you like to create?',
    customer: 'Customer Information',
    items: visitType === 'service' ? 'Select Services' : 'Add Items',
    options: 'Additional Options',
    confirmation: 'Success!',
  };

  // Steps to display in the wizard (excluding customer step)
  const displaySteps: WizardStep[] = ['type', 'items', 'options'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50" data-testid="create-visit-modal">
      <div className="bg-background rounded-2xl shadow-xl max-w-5xl w-full max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">{stepTitles[step]}</h2>
            {step !== 'confirmation' && (
              <div className="flex items-center gap-2 mt-2">
                {displaySteps.map((s, i) => (
                  <div key={s} className="flex items-center gap-1">
                    <div className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium",
                      step === s ? "bg-primary text-white" :
                      (displaySteps.indexOf(step) > i) ? "bg-green-500 text-white" :
                      "bg-muted text-text-muted"
                    )}>
                      {(displaySteps.indexOf(step) > i) ? <Check className="w-3 h-3" /> : i + 1}
                    </div>
                    {i < displaySteps.length - 1 && <div className="w-8 h-0.5 bg-muted" />}
                  </div>
                ))}
              </div>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* Step 1: Type Selection */}
          {step === 'type' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
              {[
                { type: 'order' as VisitType, icon: ShoppingBag, title: 'New Order', desc: 'Create an order with items.' },
                { type: 'service' as VisitType, icon: Wrench, title: 'New Service', desc: 'Book a service appointment.' },
              ].map(({ type, icon: Icon, title, desc }) => (
                <button
                  key={type}
                  onClick={() => { setVisitType(type); setStep('items'); }}
                  className={cn(
                    "p-6 rounded-2xl border-2 text-left transition-all hover:shadow-md",
                    visitType === type ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                  )}
                  data-testid={`visit-type-${type}`}
                >
                  <Icon className="w-8 h-8 text-primary mb-3" />
                  <h3 className="font-semibold text-lg">{title}</h3>
                  <p className="text-sm text-text-muted mt-1">{desc}</p>
                </button>
              ))}
            </div>
          )}

          {/* Step 2: Items */}
          {step === 'items' && <ItemsStep />}

          {/* Step 3: Options (includes optional customer info) */}
          {/* NOTE: Options content is inlined here to prevent input focus loss.
              When defined as a nested function, React recreates the component on every
              parent state change, causing inputs to unmount/remount and lose focus. */}
          {step === 'options' && (
            <div className="space-y-6 max-w-lg mx-auto">
              {visitType === 'order' && (
                <div>
                  <label className="block text-sm font-medium text-text mb-2">Order Type</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['dine_in', 'takeaway', 'delivery', 'pickup'] as const).map((type) => (
                      <button key={type} type="button" onClick={() => setOptions({ ...options, order_type: type })}
                        className={cn("py-2 px-3 rounded-lg text-sm font-medium transition-colors capitalize",
                          options.order_type === type ? "bg-primary text-white" : "bg-muted hover:bg-muted/80 text-text")}>
                        {type.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Station Assignment for dine-in orders */}
              {visitType === 'order' && options.order_type === 'dine_in' && branchId && (
                <div>
                  <label className="block text-sm font-medium text-text mb-2">Station Assignment (Optional)</label>
                  <StationPicker
                    value={stationValue}
                    onChange={setStationValue}
                    branchId={branchId}
                  />
                  <p className="text-xs text-text-muted mt-1">
                    Assign a station now or let the system auto-assign when the customer is called.
                  </p>
                </div>
              )}

              {/* Station Assignment for services */}
              {visitType === 'service' && branchId && (
                <div>
                  <label className="block text-sm font-medium text-text mb-2">Station Assignment (Optional)</label>
                  <StationPicker
                    value={stationValue}
                    onChange={setStationValue}
                    branchId={branchId}
                  />
                  <p className="text-xs text-text-muted mt-1">
                    Assign a station now or let the system auto-assign when the customer is called.
                  </p>
                </div>
              )}

              {/* Party size for services */}
              {visitType === 'service' && (
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Party Size</label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                    <input type="number" min="1" max="50" value={options.party_size}
                      onChange={(e) => setOptions({ ...options, party_size: parseInt(e.target.value) || 1 })}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                  </div>
                </div>
              )}

              {/* Info about automatic queue */}
              <div className="flex items-center gap-3 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <Users className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" />
                <p className="text-sm text-green-700 dark:text-green-300">
                  Customer will be automatically added to the queue for tracking.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">Notes (optional)</label>
                <textarea value={options.notes} onChange={(e) => setOptions({ ...options, notes: e.target.value })}
                  placeholder="Special requests or notes..."
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none" />
              </div>

              {/* Optional Customer Info */}
              <div className="space-y-3 pt-2 border-t border-border">
                <label className="block text-sm font-medium text-text">Customer Info (optional)</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <input type="text" value={customerData.name}
                    onChange={(e) => setCustomerData({ ...customerData, name: e.target.value })}
                    placeholder="Customer name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    data-testid="visit-customer-name" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                    <input type="tel" value={customerData.phone}
                      onChange={(e) => setCustomerData({ ...customerData, phone: e.target.value })}
                      placeholder="Phone"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      data-testid="visit-customer-phone" />
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                    <input type="email" value={customerData.email}
                      onChange={(e) => setCustomerData({ ...customerData, email: e.target.value })}
                      placeholder="Email"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      data-testid="visit-customer-email" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Confirmation */}
          {step === 'confirmation' && <ConfirmationStep />}
        </div>

        {/* Footer */}
        {step !== 'confirmation' && (
          <div className="flex justify-between p-4 sm:p-6 border-t border-border shrink-0">
            <Button variant="outline" onClick={step === 'type' ? onClose : prevStep} disabled={isLoading}>
              {step === 'type' ? 'Cancel' : <><ChevronLeft className="w-4 h-4 mr-1" /> Back</>}
            </Button>
            <Button onClick={nextStep} disabled={!canProceed() || isLoading} data-testid="visit-next-step">
              {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {step === 'options' ? 'Create' : <>Next <ChevronRight className="w-4 h-4 ml-1" /></>}
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  // Sub-components defined inline for access to parent state
  function ItemsStep() {
    // Local search state - this prevents parent re-render from affecting the input
    const [localSearch, setLocalSearch] = useState('');

    // Filter items based on search and category
    const filteredItems = useMemo(() => {
      let items = [...allItems];
      if (selectedCategoryId !== null) {
        items = items.filter((item) => item.category_id === selectedCategoryId);
      }
      if (localSearch.trim()) {
        const query = localSearch.toLowerCase();
        items = items.filter((item: any) =>
          item.name?.toLowerCase().includes(query) ||
          item.sku?.toLowerCase().includes(query)
        );
      }
      return items;
    }, [allItems, localSearch, selectedCategoryId]);

    // Get cart quantity for an item
    const getCartQty = (itemId: number) => cart.find(c => c.item_id === itemId)?.quantity || 0;

    return (
      <div className="flex flex-col lg:flex-row gap-4 h-full min-h-[400px]">
        {/* Category Sidebar - Left side */}
        <div className="lg:w-40 shrink-0 flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto lg:max-h-[55vh] pb-2 lg:pb-0 scrollbar-thin">
          {/* All Items button */}
          <button
            type="button"
            onClick={() => setSelectedCategoryId(null)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all touch-manipulation",
              "min-w-[90px] lg:min-w-0 lg:w-full",
              selectedCategoryId === null
                ? "bg-primary text-white shadow-sm"
                : "bg-muted hover:bg-muted/80 text-text"
            )}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>All Items</span>
          </button>
          {/* Category buttons */}
          {categories.map((category: any) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedCategoryId(category.id)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all touch-manipulation",
                "min-w-[90px] lg:min-w-0 lg:w-full text-left",
                selectedCategoryId === category.id
                  ? "bg-primary text-white shadow-sm"
                  : "bg-muted hover:bg-muted/80 text-text"
              )}
            >
              <span className="truncate">{category.name}</span>
            </button>
          ))}
        </div>

        {/* Main Items Area */}
        <div className="flex-1 flex flex-col min-h-0 min-w-0">
          {/* Search bar - uses local state to prevent focus loss */}
          <div className="relative mb-3 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted pointer-events-none" />
            <input
              type="text"
              placeholder={`Search ${visitType === 'service' ? 'services' : 'items'}...`}
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-border bg-surface text-base focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              autoComplete="off"
              data-testid="item-search-input"
            />
          </div>

          {/* Items Grid */}
          <div className="flex-1 overflow-y-auto rounded-xl border border-border bg-muted/20 p-3">
            {(itemsLoading || servicesLoading) ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-text-muted">
                <ShoppingBag className="w-12 h-12 mb-2 opacity-50" />
                <p className="text-sm">No {visitType === 'service' ? 'services' : 'items'} found</p>
                {(localSearch || selectedCategoryId) && (
                  <button
                    type="button"
                    onClick={() => { setLocalSearch(''); setSelectedCategoryId(null); }}
                    className="text-xs mt-2 text-primary hover:underline"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
                {filteredItems.slice(0, 50).map((item: any) => {
                  const cartQty = getCartQty(item.id);
                  const price = item.base_price || item.price || 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addToCart(item)}
                      className={cn(
                        "relative flex flex-col p-3 rounded-xl border-2 transition-all text-left touch-manipulation",
                        "active:scale-95 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/50",
                        "min-h-[90px] sm:min-h-[100px]",
                        cartQty > 0
                          ? "border-primary bg-primary/10 shadow-sm"
                          : "border-border bg-background hover:border-primary/50"
                      )}
                      data-testid={`item-${item.id}`}
                    >
                      {cartQty > 0 && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center shadow-md">
                          {cartQty}
                        </div>
                      )}
                      <p className="font-semibold text-sm leading-tight line-clamp-2 flex-1">{item.name}</p>
                      {item.sku && (
                        <p className="text-xs text-text-muted mt-1 truncate">{item.sku}</p>
                      )}
                      <p className="text-primary font-bold text-base mt-2">${price.toFixed(2)}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Cart - Right side */}
        <div className="w-full lg:w-80 lg:max-h-[55vh] rounded-xl border border-border bg-background shadow-lg flex flex-col shrink-0">
          <div className="px-4 py-3 border-b border-border shrink-0">
            <h3 className="font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                Cart
              </span>
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                {cart.reduce((sum, i) => sum + i.quantity, 0)} items
              </span>
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2 min-h-0 scrollbar-thin">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-24 text-text-muted">
                <ShoppingCart className="w-8 h-8 mb-2 opacity-30" />
                <p className="text-sm">Tap items to add</p>
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((item) => (
                  <div key={item.item_id} className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-sm flex-1 line-clamp-1">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.item_id)}
                        className="p-1 text-red-500 hover:bg-red-100 rounded transition-colors touch-manipulation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.item_id, -1)}
                          className="w-7 h-7 rounded-lg bg-background border border-border flex items-center justify-center hover:bg-muted active:scale-95 transition-all touch-manipulation"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-semibold text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.item_id, 1)}
                          className="w-7 h-7 rounded-lg bg-background border border-border flex items-center justify-center hover:bg-muted active:scale-95 transition-all touch-manipulation"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="font-bold text-sm">${(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Footer with Tax */}
          <div className="border-t border-border p-3 shrink-0 bg-muted/30 space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-text-muted">Subtotal</span>
              <span className="font-medium">${subtotal.toFixed(2)}</span>
            </div>

            {/* Tax breakdown */}
            {taxCalculation.taxAmount > 0 && (
              <>
                {taxCalculation.taxBreakdown.length > 0 ? (
                  taxCalculation.taxBreakdown.map((tax, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs text-text-muted">
                      <span>{tax.name} ({tax.rate}%)</span>
                      <span>${tax.amount.toFixed(2)}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex justify-between items-center text-xs text-text-muted">
                    <span>Tax ({taxCalculation.taxRate}%{taxCalculation.taxType === 'inclusive' ? ' incl.' : ''})</span>
                    <span>${taxCalculation.taxAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t border-border/50 pt-2 flex justify-between items-center">
                  <span className="font-semibold text-text">Total</span>
                  <span className="font-bold text-lg text-primary">${taxCalculation.total.toFixed(2)}</span>
                </div>
              </>
            )}

            {/* No tax configured - show subtotal as total */}
            {taxCalculation.taxAmount === 0 && subtotal > 0 && (
              <div className="flex justify-between items-center pt-1">
                <span className="font-semibold text-text">Total</span>
                <span className="font-bold text-lg text-primary">${subtotal.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // NOTE: OptionsStep was removed and its content inlined at render site
  // to prevent input focus loss when parent state changes.

  function ConfirmationStep() {
    if (!result) return null;

    const trackingUrl = result.trackingToken ? `${window.location.origin}/track/${result.trackingToken}` : null;

    return (
      <div className="text-center space-y-6 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>

        <div>
          <h3 className="text-xl font-semibold">
            {result.type === 'order' ? `Order #${result.orderNumber}` :
             result.type === 'queue' ? `Queue #${result.queueNumber}` :
             'Service Booked'}
          </h3>
          <p className="text-text-muted mt-1">Successfully created</p>
        </div>

        {result.pin && (
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Key className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium text-primary">Completion PIN</span>
            </div>
            <div className="flex items-center justify-center gap-3">
              <span className="text-3xl font-mono font-bold tracking-widest">{result.pin}</span>
              <button onClick={() => copyToClipboard(result.pin!, 'pin')}
                className="p-2 rounded-lg hover:bg-primary/10 transition-colors">
                {copied === 'pin' ? <Check className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5 text-primary" />}
              </button>
            </div>
            <p className="text-xs text-text-muted mt-2">Customer needs this PIN to complete pickup</p>
          </div>
        )}

        {result.qrCodeUrl && (
          <div className="p-4 rounded-xl bg-muted/50 border border-border">
            <div className="flex items-center justify-center gap-2 mb-3">
              <QrCode className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium">QR Code for Customer</span>
            </div>
            <div className="flex justify-center">
              <div className="bg-white p-3 rounded-lg shadow-sm">
                <QRCodeSVG
                  value={result.qrCodeUrl}
                  size={150}
                  level="M"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
            </div>
            <p className="text-xs text-text-muted mt-2">Customer can scan this to track their order</p>
          </div>
        )}

        {trackingUrl && (
          <div className="p-4 rounded-xl bg-muted/50 border border-border">
            <div className="flex items-center justify-center gap-2 mb-2">
              <QrCode className="w-5 h-5 text-text-muted" />
              <span className="text-sm font-medium">Tracking Link</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-background rounded-lg">
              <input type="text" readOnly value={trackingUrl}
                className="flex-1 text-xs bg-transparent border-none focus:outline-none truncate" />
              <button onClick={() => copyToClipboard(trackingUrl, 'link')}
                className="p-1.5 rounded hover:bg-muted transition-colors shrink-0">
                {copied === 'link' ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-text-muted" />}
              </button>
            </div>
          </div>
        )}

        <Button onClick={handleDone} className="w-full" data-testid="visit-done">
          Done
        </Button>
      </div>
    );
  }
}

