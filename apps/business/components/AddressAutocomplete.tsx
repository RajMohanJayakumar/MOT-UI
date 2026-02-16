'use client';

/**
 * AddressAutocomplete Component
 * Google Places Autocomplete for address input with parsed address fields
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MapPin, Loader2, X } from 'lucide-react';
import { cn } from '@mot/ui';
import {
  googleMapsService,
  type PlacePrediction,
  type ParsedAddress,
} from '@mot/api-client';

export interface AddressAutocompleteProps {
  value: string;
  onChange: (_value: string) => void;
  onAddressSelect: (_address: ParsedAddress) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  countryRestriction?: string | string[];
}

export function AddressAutocomplete({
  value,
  onChange,
  onAddressSelect,
  placeholder = 'Start typing an address...',
  label,
  error,
  disabled,
  required,
  className,
  countryRestriction = 'us',
}: AddressAutocompleteProps) {
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch predictions with debounce
  const fetchPredictions = useCallback(
    async (input: string) => {
      if (input.length < 3) {
        setPredictions([]);
        setIsOpen(false);
        return;
      }

      setIsLoading(true);
      try {
        const results = await googleMapsService.getPlacePredictions(input, {
          types: ['address'],
          componentRestrictions: { country: countryRestriction },
        });
        setPredictions(results);
        setIsOpen(results.length > 0);
        setSelectedIndex(-1);
      } catch (err) {
        console.error('[AddressAutocomplete] Error fetching predictions:', err);
        setPredictions([]);
      } finally {
        setIsLoading(false);
      }
    },
    [countryRestriction]
  );

  // Handle input change with debounce
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      fetchPredictions(newValue);
    }, 300);
  };

  // Handle prediction selection
  const handleSelect = async (prediction: PlacePrediction) => {
    setIsLoading(true);
    try {
      const parsedAddress = await googleMapsService.getParsedAddressFromPlaceId(
        prediction.place_id
      );
      onChange(prediction.description);
      onAddressSelect(parsedAddress);
      setIsOpen(false);
      setPredictions([]);
    } catch (err) {
      console.error('[AddressAutocomplete] Error getting place details:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || predictions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < predictions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && predictions[selectedIndex]) {
          handleSelect(predictions[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const inputId = `address-autocomplete-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-text mb-2"
        >
          {label}
          {required && <span className="ml-1 text-error">*</span>}
        </label>
      )}

      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
          <MapPin className="w-5 h-5" />
        </div>

        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => predictions.length > 0 && setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          className={cn(
            'w-full pl-10 pr-10 py-2 bg-input-bg border border-input-border text-input-text rounded-md',
            'transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-focus-ring focus:border-transparent',
            'disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-text-muted',
            error && 'border-error focus:ring-error',
            className
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          aria-autocomplete="list"
          aria-controls={isOpen ? `${inputId}-listbox` : undefined}
          aria-expanded={isOpen}
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted">
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : value ? (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setPredictions([]);
                setIsOpen(false);
              }}
              className="hover:text-text"
            >
              <X className="w-5 h-5" />
            </button>
          ) : null}
        </div>

        {/* Predictions dropdown */}
        {isOpen && predictions.length > 0 && (
          <div
            ref={dropdownRef}
            id={`${inputId}-listbox`}
            role="listbox"
            className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto"
          >
            {predictions.map((prediction, index) => (
              <button
                key={prediction.place_id}
                type="button"
                role="option"
                aria-selected={index === selectedIndex}
                onClick={() => handleSelect(prediction)}
                className={cn(
                  'w-full px-4 py-3 text-left hover:bg-muted transition-colors',
                  'border-b border-border last:border-b-0',
                  index === selectedIndex && 'bg-muted'
                )}
              >
                <div className="font-medium text-text">
                  {prediction.structured_formatting.main_text}
                </div>
                <div className="text-sm text-text-muted">
                  {prediction.structured_formatting.secondary_text}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p
          id={`${inputId}-error`}
          className="mt-2 text-sm text-error-text flex items-center gap-1"
          role="alert"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

