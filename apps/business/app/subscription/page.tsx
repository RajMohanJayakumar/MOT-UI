'use client';

/**
 * Subscription Management Page
 * Handles subscription plans, upgrades, and payment with Razorpay
 */

import { useState, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Check, Crown, Gift, Receipt, Award, Calendar, ArrowRight, Download, X, Table, Menu, CreditCard, Star, Sparkles, LayoutDashboard } from 'lucide-react';
import { Button, Card, Badge, Input, cn } from '@mot/ui';
import { useAuth } from '@mot/auth';
import { subscriptionService } from '@mot/api-client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BusinessGuard } from '@/components/BusinessGuard';

// Navigation modes for subscription page
const SUBSCRIPTION_MODES = [
  {
    id: 'plans',
    label: 'Plans',
    icon: Crown,
    description: 'View and upgrade subscription plans',
    sections: [
      { id: 'current', label: 'Current Plan', icon: LayoutDashboard },
      { id: 'available', label: 'Available Plans', icon: Sparkles },
      { id: 'compare', label: 'Compare Plans', icon: Table },
    ],
  },
  {
    id: 'billing',
    label: 'Billing',
    icon: CreditCard,
    description: 'Manage billing and invoices',
    sections: [
      { id: 'invoices', label: 'Invoices', icon: Receipt },
      { id: 'payment', label: 'Payment Methods', icon: CreditCard },
    ],
  },
  {
    id: 'rewards',
    label: 'Rewards',
    icon: Gift,
    description: 'Earn and redeem reward points',
    sections: [
      { id: 'points', label: 'My Points', icon: Award },
      { id: 'referral', label: 'Referral Program', icon: Star },
    ],
  },
];

function SubscriptionPageContent() {
  const queryClient = useQueryClient();
  useAuth(); // Auth context used for authentication check
  const router = useRouter();
  const searchParams = useSearchParams();

  // Navigation state from URL
  const currentMode = searchParams.get('mode') || 'plans';
  const currentSection = searchParams.get('section') || SUBSCRIPTION_MODES.find(m => m.id === currentMode)?.sections[0]?.id || 'current';
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const currentModeConfig = useMemo(() =>
    SUBSCRIPTION_MODES.find(m => m.id === currentMode) || SUBSCRIPTION_MODES[0],
    [currentMode]
  );

  const handleModeChange = (modeId: string) => {
    const mode = SUBSCRIPTION_MODES.find(m => m.id === modeId);
    const firstSection = mode?.sections[0]?.id || '';
    router.push(`/subscription?mode=${modeId}&section=${firstSection}`, { scroll: false });
    setIsMobileSidebarOpen(false);
  };

  const handleSectionChange = (sectionId: string) => {
    router.push(`/subscription?mode=${currentMode}&section=${sectionId}`, { scroll: false });
    setIsMobileSidebarOpen(false);
  };

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlanCode, setSelectedPlanCode] = useState<string | null>(null);
  // Note: razorpayOrder state removed - will be added back when payment gateway is integrated
  const [referralCode, setReferralCode] = useState('');
  const [appliedReferral, setAppliedReferral] = useState<any>(null);
  const [showProration, setShowProration] = useState(false);
  const [prorationPlanCode, setProrationPlanCode] = useState<string | null>(null);

  // Fetch current subscription status
  const { data: currentSubscription } = useQuery({
    queryKey: ['subscription-status'],
    queryFn: () => subscriptionService.getStatus(),
  });

  // Fetch available plans
  const { data: plans, isLoading: plansLoading } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => subscriptionService.getPlans(),
  });

  // Fetch invoices
  const { data: invoicesData } = useQuery({
    queryKey: ['subscription-invoices'],
    queryFn: () => subscriptionService.getInvoices(),
  });

  // Fetch reward points
  const { data: rewardPoints } = useQuery({
    queryKey: ['reward-points'],
    queryFn: () => subscriptionService.getRewardPointsBalance(),
  });

  // Fetch proration preview
  const { data: prorationData, isLoading: prorationLoading } = useQuery({
    queryKey: ['proration-preview', prorationPlanCode, billingCycle],
    queryFn: () => subscriptionService.getProration(prorationPlanCode!, billingCycle),
    enabled: !!prorationPlanCode && showProration,
  });

  // Quick activate mutation (bypasses payment for now - click to enable)
  const quickActivateMutation = useMutation({
    mutationFn: (data: { plan_code: string; billing_cycle: 'monthly' | 'yearly' }) =>
      subscriptionService.quickActivate(data),
    onSuccess: (data) => {
      toast.success(data.message || 'Subscription activated successfully! 🎉');
      queryClient.invalidateQueries({ queryKey: ['subscription-status'] });
      setSelectedPlanCode(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to activate subscription');
      setSelectedPlanCode(null);
    },
  });

  // Note: Razorpay payment mutations removed - will be added back when payment gateway is integrated
  // For now, using quickActivateMutation for immediate plan activation

  // Validate referral code
  const validateReferralMutation = useMutation({
    mutationFn: (code: string) => subscriptionService.validateReferralCode(code),
    onSuccess: (data) => {
      if (data.valid) {
        setAppliedReferral(data);
        toast.success(`Referral code applied! ${data.discount_amount ? `You'll save ₹${data.discount_amount}` : ''}`);
      } else {
        toast.error(data.message || 'Invalid referral code');
      }
    },
  });

  // Handle plan selection - uses quick activate (bypasses payment for now)
  const handleSelectPlan = (planCode: string) => {
    if (currentSubscription?.plan_code === planCode) {
      toast.info('You are already on this plan');
      return;
    }
    setSelectedPlanCode(planCode);
    // Use quick activate instead of Razorpay flow
    quickActivateMutation.mutate({
      plan_code: planCode,
      billing_cycle: billingCycle,
    });
  };

  // Note: Payment handlers removed - will be added back when payment gateway is integrated

  const formatCurrency = (amount: number, currency = 'INR') => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const handleDownloadInvoice = async (invoiceId: number, invoiceNumber: string) => {
    try {
      const blob = await subscriptionService.downloadInvoicePDF(invoiceId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice_${invoiceNumber}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Invoice downloaded successfully');
    } catch (error) {
      toast.error('Failed to download invoice');
    }
  };

  const plansList = plans || [];
  const invoices = invoicesData?.data || [];

  return (
    <main className="min-h-screen bg-background text-text">
      {/* ====== TOP BAR ====== */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            {/* Left: Mobile menu + Title */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
                className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-primary-500" />
                <h1 className="text-lg font-semibold">Subscription</h1>
              </div>
            </div>

            {/* Right: Reward Points Badge */}
            {rewardPoints && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-100 dark:bg-amber-900/30 rounded-full">
                <Award className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-700 dark:text-amber-400">{rewardPoints.available_points} pts</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ====== MODE SWITCHER BAR ====== */}
      <nav className="border-b border-border bg-surface/50">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-1">
            {SUBSCRIPTION_MODES.map((mode) => {
              const isActive = currentMode === mode.id;
              const ModeIcon = mode.icon;

              return (
                <button
                  key={mode.id}
                  onClick={() => handleModeChange(mode.id)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap',
                    isActive
                      ? 'bg-primary-500 text-white shadow-sm'
                      : 'text-text-muted hover:text-text hover:bg-muted/50'
                  )}
                >
                  <ModeIcon className="w-4 h-4" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ====== MAIN LAYOUT: SIDEBAR + CONTENT ====== */}
      <div className="max-w-[1600px] mx-auto flex">
        {/* Mobile Sidebar Overlay */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside className={cn(
          'fixed lg:sticky top-14 lg:top-0 left-0 z-50 lg:z-0 h-[calc(100vh-3.5rem)] w-64 lg:w-56 xl:w-64',
          'bg-surface lg:bg-transparent border-r border-border lg:border-r-0',
          'transform transition-transform duration-200 ease-in-out',
          'lg:translate-x-0 lg:shrink-0',
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}>
          <div className="h-full overflow-y-auto py-4 px-3">
            {/* Mobile close button */}
            <div className="lg:hidden flex items-center justify-between mb-4 px-2">
              <span className="text-sm font-semibold text-text-muted">{currentModeConfig.label}</span>
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg hover:bg-muted/50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode description */}
            <div className="hidden lg:block mb-4 px-2">
              <p className="text-xs text-text-muted">{currentModeConfig.description}</p>
            </div>

            {/* Section list */}
            <nav className="space-y-1">
              {currentModeConfig.sections.map((section) => {
                const isActive = currentSection === section.id;
                const SectionIcon = section.icon;

                return (
                  <button
                    key={section.id}
                    onClick={() => handleSectionChange(section.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left',
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border-l-2 border-primary-500'
                        : 'text-text-muted hover:text-text hover:bg-muted/50'
                    )}
                  >
                    <SectionIcon className={cn('w-4 h-4 shrink-0', isActive && 'text-primary-500')} />
                    <span className="truncate">{section.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">
          <div className="rounded-2xl border border-border bg-surface/80 p-4 lg:p-6 shadow-sm shadow-black/5">
            <SubscriptionContent
              section={currentSection}
              mode={currentMode}
              currentSubscription={currentSubscription}
              rewardPoints={rewardPoints}
              plansList={plansList}
              invoices={invoices}
              billingCycle={billingCycle}
              setBillingCycle={setBillingCycle}
              referralCode={referralCode}
              setReferralCode={setReferralCode}
              appliedReferral={appliedReferral}
              validateReferralMutation={validateReferralMutation}
              handleSelectPlan={handleSelectPlan}
              selectedPlanCode={selectedPlanCode}
              quickActivateMutation={quickActivateMutation}
              showProration={showProration}
              setShowProration={setShowProration}
              prorationPlanCode={prorationPlanCode}
              setProrationPlanCode={setProrationPlanCode}
              prorationData={prorationData}
              prorationLoading={prorationLoading}
              plansLoading={plansLoading}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
              handleDownloadInvoice={handleDownloadInvoice}
            />
          </div>
        </main>
      </div>

      {/* Note: Razorpay Checkout Modal removed - will be added back when payment gateway is integrated */}
    </main>
  );
}

/**
 * Subscription Content Component - Renders appropriate content based on mode and section
 */
function SubscriptionContent({
  section,
  mode,
  currentSubscription,
  rewardPoints,
  plansList,
  invoices,
  billingCycle,
  setBillingCycle,
  referralCode,
  setReferralCode,
  appliedReferral,
  validateReferralMutation,
  handleSelectPlan,
  selectedPlanCode,
  quickActivateMutation,
  showProration: _showProration,
  setShowProration: _setShowProration,
  prorationPlanCode: _prorationPlanCode,
  setProrationPlanCode: _setProrationPlanCode,
  prorationData: _prorationData,
  prorationLoading: _prorationLoading,
  plansLoading,
  formatCurrency,
  formatDate,
  handleDownloadInvoice,
}: {
  section: string;
  mode: string;
  currentSubscription: any;
  rewardPoints: any;
  plansList: any[];
  invoices: any[];
  billingCycle: 'monthly' | 'yearly';
  setBillingCycle: (_cycle: 'monthly' | 'yearly') => void;
  referralCode: string;
  setReferralCode: (_code: string) => void;
  appliedReferral: any;
  validateReferralMutation: any;
  handleSelectPlan: (_planCode: string) => void;
  selectedPlanCode: string | null;
  quickActivateMutation: any;
  showProration: boolean;
  setShowProration: (_show: boolean) => void;
  prorationPlanCode: string | null;
  setProrationPlanCode: (_code: string | null) => void;
  prorationData: any;
  prorationLoading: boolean;
  plansLoading: boolean;
  formatCurrency: (_amount: number, _currency?: string) => string;
  formatDate: (_dateStr: string) => string;
  handleDownloadInvoice: (_invoiceId: number, _invoiceNumber: string) => void;
}) {
  // Plans Mode
  if (mode === 'plans') {
    if (section === 'current') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Current Plan</h2>
            <p className="text-sm text-text-muted">Your active subscription details</p>
          </div>

          {currentSubscription ? (
            <Card className="p-6 bg-gradient-to-r from-primary-50 to-surface dark:from-primary-900/20 dark:to-surface border-primary-200 dark:border-primary-800">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Crown className="w-5 h-5 text-primary-500" />
                    <h3 className="text-xl font-bold">{currentSubscription.plan_name}</h3>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1 text-text-muted">
                      <Calendar className="w-4 h-4" />
                      Renews: {currentSubscription.current_period_end ? formatDate(currentSubscription.current_period_end) : 'N/A'}
                    </span>
                    <Badge variant={currentSubscription.status === 'active' ? 'success' : 'warning'}>
                      {currentSubscription.status}
                    </Badge>
                  </div>
                </div>
                {rewardPoints && (
                  <div className="flex items-center gap-3 p-4 bg-surface rounded-lg border border-border">
                    <Award className="w-8 h-8 text-amber-500" />
                    <div>
                      <p className="text-sm text-text-muted">Reward Points</p>
                      <p className="text-xl font-bold">{rewardPoints.available_points}</p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <Card className="p-8 text-center">
              <Crown className="w-12 h-12 mx-auto mb-4 text-text-muted opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Active Subscription</h3>
              <p className="text-sm text-text-muted mb-4">Choose a plan to get started</p>
            </Card>
          )}
        </div>
      );
    }

    if (section === 'available') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Available Plans</h2>
            <p className="text-sm text-text-muted">Choose the plan that fits your business</p>
          </div>

          {/* Referral Code Input */}
          <Card className="p-4">
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium mb-2">Have a referral code?</label>
                <Input
                  placeholder="Enter referral code"
                  value={referralCode}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setReferralCode(e.target.value.toUpperCase())}
                  disabled={!!appliedReferral}
                />
              </div>
              <Button
                variant="outline"
                onClick={() => validateReferralMutation.mutate(referralCode)}
                disabled={!referralCode || !!appliedReferral || validateReferralMutation.isPending}
              >
                {appliedReferral ? 'Applied ✓' : 'Apply Code'}
              </Button>
            </div>
            {appliedReferral && (
              <p className="text-sm text-emerald-600 mt-2">
                {appliedReferral.code.discount_type === 'percentage'
                  ? `${appliedReferral.code.discount_value}% discount applied!`
                  : `₹${appliedReferral.code.discount_value} discount applied!`}
              </p>
            )}
          </Card>

          {/* Billing Cycle Toggle */}
          <div className="text-center">
            <div className="inline-flex items-center gap-3 bg-muted/50 border border-border rounded-lg p-1">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={cn(
                  'px-6 py-2 rounded-md transition-colors',
                  billingCycle === 'monthly' ? 'bg-primary-500 text-white' : 'text-text-muted'
                )}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={cn(
                  'px-6 py-2 rounded-md transition-colors',
                  billingCycle === 'yearly' ? 'bg-primary-500 text-white' : 'text-text-muted'
                )}
              >
                Yearly <Badge variant="info" className="ml-2">Save 17%</Badge>
              </button>
            </div>
          </div>

          {/* Plans Grid */}
          {plansLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plansList.map((plan: any) => {
                const price = billingCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;
                const isCurrentPlan = currentSubscription?.plan_code === plan.code;
                const isProcessing = selectedPlanCode === plan.code && quickActivateMutation.isPending;

                return (
                  <Card key={plan.id} className={cn('p-6 relative', plan.is_featured && 'border-primary-500 shadow-lg')}>
                    {plan.is_featured && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="bg-primary-500 text-white">
                          <Crown className="w-3 h-3 mr-1" /> Most Popular
                        </Badge>
                      </div>
                    )}
                    <div className="text-center mb-6">
                      <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                      <p className="text-sm text-text-muted mb-4">{plan.description}</p>
                      <div className="mb-4">
                        <span className="text-3xl font-bold">{formatCurrency(price)}</span>
                        <span className="text-text-muted">/{billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
                      </div>
                    </div>
                    <ul className="space-y-2 mb-6">
                      {plan.features?.slice(0, 5).map((feature: string, idx: number) => (
                        <li key={idx} className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      className="w-full"
                      variant={isCurrentPlan ? 'outline' : plan.is_featured ? 'default' : 'outline'}
                      onClick={() => handleSelectPlan(plan.code)}
                      disabled={isCurrentPlan || isProcessing}
                    >
                      {isCurrentPlan ? 'Current Plan' : isProcessing ? 'Processing...' : 'Select Plan'}
                      {!isCurrentPlan && !isProcessing && <ArrowRight className="w-4 h-4 ml-2" />}
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (section === 'compare') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Compare Plans</h2>
            <p className="text-sm text-text-muted">See what&apos;s included in each plan</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium">Feature</th>
                  {plansList.map((plan: any) => (
                    <th key={plan.id} className="text-center py-3 px-4 font-medium">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {['Branches', 'Staff Members', 'Orders/Month', 'Analytics', 'Support'].map((feature) => (
                  <tr key={feature} className="border-b border-border">
                    <td className="py-3 px-4">{feature}</td>
                    {plansList.map((plan: any) => (
                      <td key={plan.id} className="text-center py-3 px-4">
                        <Check className="w-4 h-4 text-emerald-500 mx-auto" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
  }

  // Billing Mode
  if (mode === 'billing') {
    if (section === 'invoices') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Invoices</h2>
            <p className="text-sm text-text-muted">Your billing history and invoices</p>
          </div>

          {invoices.length > 0 ? (
            <div className="space-y-3">
              {invoices.map((invoice: any) => (
                <Card key={invoice.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Receipt className="w-5 h-5 text-text-muted" />
                    <div>
                      <p className="font-medium">{invoice.invoice_number}</p>
                      <p className="text-sm text-text-muted">{formatDate(invoice.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold">{formatCurrency(invoice.amount)}</span>
                    <Badge variant={invoice.status === 'paid' ? 'success' : 'warning'}>
                      {invoice.status}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownloadInvoice(invoice.id, invoice.invoice_number)}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <Receipt className="w-12 h-12 mx-auto mb-4 text-text-muted opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Invoices Yet</h3>
              <p className="text-sm text-text-muted">Your invoices will appear here after your first payment</p>
            </Card>
          )}
        </div>
      );
    }

    if (section === 'payment') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Payment Methods</h2>
            <p className="text-sm text-text-muted">Manage your payment methods</p>
          </div>

          <Card className="p-8 text-center">
            <CreditCard className="w-12 h-12 mx-auto mb-4 text-text-muted opacity-50" />
            <h3 className="text-lg font-medium mb-2">Payment via Razorpay</h3>
            <p className="text-sm text-text-muted">Payments are processed securely through Razorpay. No card details are stored.</p>
          </Card>
        </div>
      );
    }
  }

  // Rewards Mode
  if (mode === 'rewards') {
    if (section === 'points') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">My Points</h2>
            <p className="text-sm text-text-muted">Your reward points balance</p>
          </div>

          <Card className="p-6 bg-gradient-to-r from-amber-50 to-surface dark:from-amber-900/20 dark:to-surface">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <Award className="w-8 h-8 text-amber-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{rewardPoints?.available_points || 0}</p>
                  <p className="text-sm text-text-muted">Available Points</p>
                </div>
              </div>
              <Button variant="outline">Redeem Points</Button>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold mb-4">How to Earn Points</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-3">
                <Gift className="w-5 h-5 text-primary-500" />
                <span>Refer a friend - Earn 500 points when they subscribe</span>
              </li>
              <li className="flex items-center gap-3">
                <Crown className="w-5 h-5 text-primary-500" />
                <span>Upgrade your plan - Earn 10% of payment as points</span>
              </li>
            </ul>
          </Card>
        </div>
      );
    }

    if (section === 'referral') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Referral Program</h2>
            <p className="text-sm text-text-muted">Invite friends and earn rewards</p>
          </div>

          <Card className="p-6">
            <div className="text-center mb-6">
              <Gift className="w-12 h-12 mx-auto mb-4 text-primary-500" />
              <h3 className="text-xl font-bold mb-2">Share & Earn</h3>
              <p className="text-sm text-text-muted">Get 500 points for every friend who subscribes</p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value="YOURCODE123"
                readOnly
                className="text-center font-mono"
              />
              <Button variant="outline">Copy</Button>
            </div>
          </Card>
        </div>
      );
    }
  }

  return (
    <div className="text-center py-8 text-text-muted">
      Select a section from the sidebar
    </div>
  );
}

export default function SubscriptionPage() {
  return (
    <BusinessGuard>
      <SubscriptionPageContent />
    </BusinessGuard>
  );
}
