'use client';

/**
 * MultiSelect Component
 * Dropdown with multiple selection support and checkboxes
 */

import React, { useState, useRef, useEffect } from 'react';
import { clsx } from 'clsx';

export interface MultiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface MultiSelectProps {
  label?: string;
  error?: string;
  helperText?: string;
  options: MultiSelectOption[];
  value: string[];
	  onChange: (_value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const MultiSelect = React.forwardRef<HTMLDivElement, MultiSelectProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      options,
      value = [],
      onChange,
      placeholder = 'Select options...',
      disabled,
      required,
      id,
      size = 'md',
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const selectId = id || `multiselect-${Math.random().toString(36).substr(2, 9)}`;

    const sizeClasses = {
      sm: 'py-1.5 px-3 text-sm',
      md: 'py-2 px-3 text-base',
      lg: 'py-2.5 px-4 text-lg',
    };

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleToggle = (optionValue: string) => {
      if (disabled) return;
      
      const newValue = value.includes(optionValue)
        ? value.filter((v) => v !== optionValue)
        : [...value, optionValue];
      
      onChange(newValue);
    };

    const handleSelectAll = () => {
      if (disabled) return;
      const allValues = options.filter(opt => !opt.disabled).map(opt => opt.value);
      onChange(value.length === allValues.length ? [] : allValues);
    };

    const selectedLabels = options
      .filter((opt) => value.includes(opt.value))
      .map((opt) => opt.label)
      .join(', ');

    return (
      <div className="w-full" ref={ref}>
        {label && (
          <label
            htmlFor={selectId}
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {label}
            {required && <span className="ml-1 text-red-500">*</span>}
          </label>
        )}

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            id={selectId}
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            className={clsx(
              'w-full rounded-md border bg-white text-left transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-50',
              sizeClasses[size],
              error
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-primary focus:ring-primary',
              className
            )}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
          >
            <span className={clsx('block truncate', !selectedLabels && 'text-text-muted')}>
              {selectedLabels || placeholder}
            </span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
              <svg
                className={clsx('h-5 w-5 text-text-muted transition-transform', isOpen && 'rotate-180')}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
          </button>

          {isOpen && (
            <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
              <div className="border-b border-gray-200 px-3 py-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-sm text-primary hover:text-primary-dark"
                >
                  {value.length === options.filter(opt => !opt.disabled).length ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              {options.map((option) => (
                <div
                  key={option.value}
                  className={clsx(
                    'relative cursor-pointer select-none py-2 pl-10 pr-4 hover:bg-gray-100',
                    option.disabled && 'cursor-not-allowed opacity-50'
                  )}
                  onClick={() => !option.disabled && handleToggle(option.value)}
                >
                  <span className={clsx('block truncate', value.includes(option.value) && 'font-medium')}>
                    {option.label}
                  </span>
                  {value.includes(option.value) && (
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-primary">
                      <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <p className="mt-1 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        {helperText && !error && (
          <p className="mt-1 text-sm text-text-muted">{helperText}</p>
        )}
      </div>
    );
  }
);

MultiSelect.displayName = 'MultiSelect';

