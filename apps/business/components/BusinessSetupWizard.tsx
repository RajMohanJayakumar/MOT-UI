'use client';

import { useState, useEffect } from 'react';
import { Building2, Phone, Mail, Loader2, CheckCircle2, AlertCircle, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { Button } from '@mot/ui';
import { apiClient, googleMapsService, type ParsedAddress } from '@mot/api-client';
import { AddressAutocomplete } from './AddressAutocomplete';
import { useAuthStore } from '@mot/auth';

// Initialize Google Maps with API key
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
if (GOOGLE_MAPS_API_KEY) {
  googleMapsService.initialize(GOOGLE_MAPS_API_KEY);
}

interface BusinessCategory {
  id: number;
  name: string;
  description: string;
  icon: string;
}

const WIZARD_STEPS = [
  { id: 1, title: 'Business Info', description: 'Category & basic details' },
  { id: 2, title: 'Contact', description: 'Phone & email' },
  { id: 3, title: 'Location', description: 'Business address' },
];

interface BusinessSetupWizardProps {
  existingBusinessId?: number;
}

/**
 * Business Setup Wizard
 *
 * Multi-step wizard for business owners to create their business profile.
 * If existingBusinessId is provided, updates the existing placeholder business.
 * Step 1: Business Category, Name, Description
 * Step 2: Contact Information (Phone, Email)
 * Step 3: Location/Address
 */
export function BusinessSetupWizard({ existingBusinessId }: BusinessSetupWizardProps) {
  const { user, validateUser } = useAuthStore();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [addressSearchValue, setAddressSearchValue] = useState('');

  const [formData, setFormData] = useState({
    category_id: 0,
    name: '',
    description: '',
    phone_number: user?.phone_number || '',
    email: user?.email || '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    zip_code: '',
    country: 'USA',
    latitude: 0,
    longitude: 0,
  });

  // Handle address selection from autocomplete
  const handleAddressSelect = (address: ParsedAddress) => {
    setFormData((prev) => ({
      ...prev,
      address_line1: address.address_line1,
      address_line2: address.address_line2,
      city: address.city,
      state: address.state,
      zip_code: address.zip_code,
      country: address.country || 'USA',
      latitude: address.latitude,
      longitude: address.longitude,
    }));
  };

  // Fetch categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await apiClient.get('/business/categories');
        // Response is now the categories array directly after HTTP client interceptor
        const categories = Array.isArray(response) ? response : (response as any)?.data || [];
        setCategories(categories as BusinessCategory[]);
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, []);

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Validate current step before proceeding
  const validateStep = (step: number): boolean => {
    setError('');
    switch (step) {
      case 1:
        if (formData.category_id === 0) {
          setError('Please select a business category');
          return false;
        }
        if (!formData.name.trim()) {
          setError('Please enter your business name');
          return false;
        }
        if (!formData.description.trim()) {
          setError('Please enter a business description');
          return false;
        }
        return true;
      case 2:
        if (!formData.phone_number.trim()) {
          setError('Please enter a phone number');
          return false;
        }
        if (!formData.email.trim()) {
          setError('Please enter an email address');
          return false;
        }
        return true;
      case 3:
        if (!formData.address_line1.trim()) {
          setError('Please enter your business address');
          return false;
        }
        if (!formData.city.trim()) {
          setError('Please enter your city');
          return false;
        }
        if (!formData.state.trim()) {
          setError('Please enter your state');
          return false;
        }
        if (!formData.zip_code.trim()) {
          setError('Please enter your ZIP code');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 3));
    }
  };

  const handleBack = () => {
    setError('');
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;

    setIsLoading(true);
    setError('');

    try {
      // Use PUT to update existing placeholder business, or POST to create new
      // When creating a new business (no existingBusinessId), pass force_new: true
      // This tells the backend to always create a new business instead of updating an existing one
      const requestData = existingBusinessId
        ? formData
        : { ...formData, force_new: true };

      const response = existingBusinessId
        ? await apiClient.put(`/business/${existingBusinessId}`, formData)
        : await apiClient.post('/business', requestData);

      // The response interceptor extracts the data from the backend response
      // On success, response is the business object with an id property
      // On error, response has is_error: true and success: false
      const isSuccess = response && (response.id || response.success === true);
      const isError = response && (response.is_error === true || response.success === false);

      if (isSuccess && !isError) {
        // Refresh auth state to get updated business contexts
        await validateUser();

        // Wait for Zustand persist middleware to save to localStorage
        // This is necessary because window.location.href triggers a full page reload
        // and the persist middleware writes asynchronously
        await new Promise(resolve => setTimeout(resolve, 500));

        // Redirect to dashboard after successful setup
        window.location.href = '/dashboard';
      } else {
        setError(response?.message || 'Failed to save business');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save business. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step indicator component
  const StepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {WIZARD_STEPS.map((step, index) => (
        <div key={step.id} className="flex items-center">
          <div className="flex flex-col items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                currentStep > step.id
                  ? 'bg-green-500 text-white'
                  : currentStep === step.id
                  ? 'bg-orange-500 text-white'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {currentStep > step.id ? <Check className="w-5 h-5" /> : step.id}
            </div>
            <span className={`text-xs mt-1 font-medium ${
              currentStep >= step.id ? 'text-foreground' : 'text-muted-foreground'
            }`}>
              {step.title}
            </span>
          </div>
          {index < WIZARD_STEPS.length - 1 && (
            <div className={`w-16 h-1 mx-2 rounded ${
              currentStep > step.id ? 'bg-green-500' : 'bg-muted'
            }`} />
          )}
        </div>
      ))}
    </div>
  );

  // Step content - rendered inline to avoid focus loss on re-render
  const renderStep1 = (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Business Category *
        </label>
        {loadingCategories ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <select
            value={formData.category_id}
            onChange={(e) => updateFormData('category_id', parseInt(e.target.value))}
            className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value={0}>Select a category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Business Name *
        </label>
        <div className="relative">
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            value={formData.name}
            onChange={(e) => updateFormData('name', e.target.value)}
            placeholder="Enter your business name"
            className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Description *
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => updateFormData('description', e.target.value)}
          rows={3}
          placeholder="Describe your business"
          className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>
    </div>
  );

  const renderStep2 = (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Phone Number *
        </label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="tel"
            value={formData.phone_number}
            onChange={(e) => updateFormData('phone_number', e.target.value)}
            placeholder="+1 (555) 123-4567"
            className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Email *
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="email"
            value={formData.email}
            onChange={(e) => updateFormData('email', e.target.value)}
            placeholder="business@example.com"
            className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>
    </div>
  );

  const renderStep3 = (
    <div className="space-y-6">
      {/* Address Autocomplete - Google Places */}
      {GOOGLE_MAPS_API_KEY && (
        <AddressAutocomplete
          value={addressSearchValue}
          onChange={setAddressSearchValue}
          onAddressSelect={handleAddressSelect}
          label="Search Address"
          placeholder="Start typing your business address..."
          countryRestriction="us"
        />
      )}

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Address Line 1 *
        </label>
        <input
          type="text"
          value={formData.address_line1}
          onChange={(e) => updateFormData('address_line1', e.target.value)}
          placeholder="Street address"
          className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Address Line 2
        </label>
        <input
          type="text"
          value={formData.address_line2}
          onChange={(e) => updateFormData('address_line2', e.target.value)}
          placeholder="Apartment, suite, etc. (optional)"
          className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            City *
          </label>
          <input
            type="text"
            value={formData.city}
            onChange={(e) => updateFormData('city', e.target.value)}
            placeholder="City"
            className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            State *
          </label>
          <input
            type="text"
            value={formData.state}
            onChange={(e) => updateFormData('state', e.target.value)}
            placeholder="State"
            className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            ZIP Code *
          </label>
          <input
            type="text"
            value={formData.zip_code}
            onChange={(e) => updateFormData('zip_code', e.target.value)}
            placeholder="12345"
            className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-orange-100 dark:from-gray-900 dark:via-background dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="bg-card border border-border rounded-2xl shadow-xl p-6 md:p-8">
          {/* Icon */}
          <div className="mx-auto w-16 h-16 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mb-6">
            <Building2 className="w-8 h-8 text-orange-600 dark:text-orange-400" />
          </div>

          {/* Title */}
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2 text-center">
            Create Your Business
          </h1>
          <p className="text-muted-foreground mb-6 text-center">
            {WIZARD_STEPS[currentStep - 1].description}
          </p>

          {/* Step Indicator */}
          <StepIndicator />

          {/* Info Banner - only on step 1 */}
          {currentStep === 1 && (
            <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-foreground mb-1">
                    You can start setting up immediately!
                  </p>
                  <p className="text-muted-foreground">
                    While your business is pending approval, you can add services, invite staff, and configure everything.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Step Content */}
          <div className="mb-8">
            {currentStep === 1 && renderStep1}
            {currentStep === 2 && renderStep2}
            {currentStep === 3 && renderStep3}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between gap-4">
            {currentStep > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                className="flex items-center gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>
            ) : (
              <div />
            )}

            {currentStep < 3 ? (
              <Button
                type="button"
                onClick={handleNext}
                className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white flex items-center gap-2"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white flex items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Create Business
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

