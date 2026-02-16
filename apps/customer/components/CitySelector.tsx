'use client';

import React, { useState, useRef, useEffect } from 'react';
import { MapPin, ChevronDown, Check } from 'lucide-react';
import { cn } from '@mot/ui';
import type { CityInfo } from '@mot/api-client';

interface CitySelectorProps {
  cities: CityInfo[];
  selectedCity: string | null;
  onCityChange: (_city: string | null) => void;
  className?: string;
}

/**
 * CitySelector - Swiggy/Zomato style city selector
 * 
 * Features:
 * - Dropdown with city list
 * - Shows business count per city
 * - "All Cities" option
 * - Mobile-friendly touch targets
 * - Sticky positioning option
 */
export function CitySelector({ cities, selectedCity, onCityChange, className }: CitySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleCitySelect = (city: string | null) => {
    onCityChange(city);
    setIsOpen(false);
  };

  const getDisplayText = () => {
    if (!selectedCity) return 'All Cities';
    const cityInfo = cities.find(c => c.city === selectedCity);
    return cityInfo ? `${cityInfo.city}, ${cityInfo.state}` : selectedCity;
  };

  return (
    <div ref={dropdownRef} className={cn('relative', className)}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5',
          'bg-white border border-gray-300 rounded-lg',
          'hover:border-primary-500 hover:bg-gray-50',
          'transition-all duration-200',
          'text-sm md:text-base font-medium text-gray-700',
          'min-h-[44px] touch-manipulation',
          isOpen && 'border-primary-500 bg-gray-50'
        )}
        aria-label="Select city"
        aria-expanded={isOpen}
      >
        <MapPin className="w-4 h-4 md:w-5 md:h-5 text-primary-600" />
        <span className="max-w-[120px] md:max-w-[200px] truncate">
          {getDisplayText()}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-gray-500 transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={cn(
            'absolute top-full left-0 mt-2 w-64 md:w-80',
            'bg-white border border-gray-200 rounded-lg shadow-lg',
            'max-h-[400px] overflow-y-auto',
            'z-50',
            'animate-in fade-in slide-in-from-top-2 duration-200'
          )}
        >
          {/* All Cities Option */}
          <button
            onClick={() => handleCitySelect(null)}
            className={cn(
              'w-full flex items-center justify-between px-4 py-3',
              'hover:bg-gray-50 transition-colors',
              'text-left border-b border-gray-100',
              'min-h-[44px] touch-manipulation',
              !selectedCity && 'bg-primary-50'
            )}
          >
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-gray-400" />
              <div>
                <div className="font-medium text-gray-900">All Cities</div>
                <div className="text-xs text-gray-500">
                  {cities.reduce((sum, c) => sum + c.business_count, 0)} businesses
                </div>
              </div>
            </div>
            {!selectedCity && <Check className="w-5 h-5 text-primary-600" />}
          </button>

          {/* City List */}
          {cities.map((cityInfo) => (
            <button
              key={`${cityInfo.city}-${cityInfo.state}`}
              onClick={() => handleCitySelect(cityInfo.city)}
              className={cn(
                'w-full flex items-center justify-between px-4 py-3',
                'hover:bg-gray-50 transition-colors',
                'text-left border-b border-gray-100 last:border-b-0',
                'min-h-[44px] touch-manipulation',
                selectedCity === cityInfo.city && 'bg-primary-50'
              )}
            >
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-gray-400" />
                <div>
                  <div className="font-medium text-gray-900">
                    {cityInfo.city}
                  </div>
                  <div className="text-xs text-gray-500">
                    {cityInfo.state}, {cityInfo.country} • {cityInfo.business_count} businesses
                  </div>
                </div>
              </div>
              {selectedCity === cityInfo.city && (
                <Check className="w-5 h-5 text-primary-600" />
              )}
            </button>
          ))}

          {/* Empty State */}
          {cities.length === 0 && (
            <div className="px-4 py-8 text-center text-gray-500">
              <MapPin className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No cities available</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

