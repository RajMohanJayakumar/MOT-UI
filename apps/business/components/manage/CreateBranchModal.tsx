'use client';

import { useState } from 'react';
import { X, Building2, Users, ExternalLink } from 'lucide-react';
import { googleMapsService, type ParsedAddress } from '@mot/api-client';
import { AddressAutocomplete } from '../AddressAutocomplete';

// Initialize Google Maps with API key
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
if (GOOGLE_MAPS_API_KEY) {
  googleMapsService.initialize(GOOGLE_MAPS_API_KEY);
}

type BranchType = 'owned' | 'franchise';

export interface CreateBranchResult {
  branch_id: number;
  business_id: number;
  branch_name: string;
}

interface CreateBranchModalProps {
  onClose: () => void;
  onSubmit: (_data: unknown) => Promise<CreateBranchResult | void>;
  businessId?: number;
}

export function CreateBranchModal({ onClose, onSubmit, businessId }: CreateBranchModalProps) {
  const [addressSearchValue, setAddressSearchValue] = useState('');
  const [openInNewTab, setOpenInNewTab] = useState(false);
  const [formData, setFormData] = useState({
    branch_name: '',
    branch_type: 'owned' as BranchType,
    owner_email: '',
    phone_number: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    country: 'USA',
    zip_code: '',
    latitude: 0,
    longitude: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await onSubmit(formData);

      // If openInNewTab is selected and we have the branch result, open in new tab
      if (openInNewTab && result && result.branch_id) {
        const branchBusinessId = result.business_id || businessId;
        if (branchBusinessId) {
          window.open(`/my?business_id=${branchBusinessId}&branch_id=${result.branch_id}`, '_blank');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold">Add Branch</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Branch Name *
            </label>
            <input
              type="text"
              required
              value={formData.branch_name}
              onChange={(e) => setFormData({ ...formData, branch_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Branch Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Branch Type *
            </label>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setFormData({ ...formData, branch_type: 'owned', owner_email: '' });
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-colors ${
                  formData.branch_type === 'owned'
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <Building2 className="w-5 h-5" />
                <span className="font-medium">Owned</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormData({ ...formData, branch_type: 'franchise' });
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-colors ${
                  formData.branch_type === 'franchise'
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <Users className="w-5 h-5" />
                <span className="font-medium">Franchise</span>
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {formData.branch_type === 'owned'
                ? 'Owned branches are managed directly by your business.'
                : 'Franchise branches are managed by a separate owner.'}
            </p>
          </div>

          {/* Franchise Owner Email - Only shown for franchise branches */}
          {formData.branch_type === 'franchise' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Franchise Owner Email *
              </label>
              <input
                type="email"
                required
                name="owner_email"
                placeholder="Enter the franchise owner's email address"
                value={formData.owner_email}
                onChange={(e) => setFormData({ ...formData, owner_email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <p className="mt-1 text-xs text-gray-500">
                An invitation will be sent to this email to manage the franchise branch.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Branch Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Address Autocomplete - Google Places */}
          {GOOGLE_MAPS_API_KEY && (
            <AddressAutocomplete
              value={addressSearchValue}
              onChange={setAddressSearchValue}
              onAddressSelect={handleAddressSelect}
              label="Search Address"
              placeholder="Start typing the branch address..."
              countryRestriction="us"
            />
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address Line 1 *
            </label>
            <input
              type="text"
              required
              value={formData.address_line1}
              onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address Line 2
            </label>
            <input
              type="text"
              value={formData.address_line2}
              onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City *
              </label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                State *
              </label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Country *
              </label>
              <input
                type="text"
                required
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ZIP Code *
              </label>
              <input
                type="text"
                required
                value={formData.zip_code}
                onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Open in New Tab Option */}
          <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={openInNewTab}
                onChange={(e) => setOpenInNewTab(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                data-testid="open-branch-in-new-tab-checkbox"
              />
              <span className="text-sm text-gray-600 flex items-center gap-1.5">
                <ExternalLink className="w-4 h-4" />
                Open branch in new tab after creation
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              data-testid="create-branch-submit-button"
            >
              {isSubmitting ? 'Creating...' : 'Create Branch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
