'use client';

/**
 * CustomFieldsForm Component - MOT UI Foundation
 * Renders a dynamic form based on custom field definitions
 * Supports various field types including text, number, date, select, file, etc.
 */

import React, { useState, useCallback } from 'react';
import { clsx } from 'clsx';
import type { CustomFieldWithValue, CustomFieldDefinition } from '@mot/types';

export interface CustomFieldsFormProps {
  fields: CustomFieldWithValue[];
	  onChange: (_definitionId: number, _value: string | undefined, _fileUrl?: string) => void;
	  onFileUpload?: (_definitionId: number, _file: File) => Promise<string>;
  disabled?: boolean;
  className?: string;
}

interface FieldInputProps {
  definition: CustomFieldDefinition;
  value?: string;
  fileUrl?: string;
	  onChange: (_value: string | undefined, _fileUrl?: string) => void;
	  onFileUpload?: (_file: File) => Promise<string>;
  disabled?: boolean;
}

const FieldInput: React.FC<FieldInputProps> = ({
  definition,
  value,
  fileUrl,
  onChange,
  onFileUpload,
  disabled,
}) => {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onFileUpload) {
      setUploading(true);
      try {
        const url = await onFileUpload(file);
        onChange(undefined, url);
      } catch (error) {
        console.error('File upload failed:', error);
      } finally {
        setUploading(false);
      }
    }
  }, [onFileUpload, onChange]);

  const baseInputClass = 'w-full px-3 py-2 text-sm border border-input-border rounded-md bg-input-bg text-text focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed';

  const renderInput = () => {
	    switch (definition.fieldType) {
	      case 'textarea':
        return (
          <textarea
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={definition.placeholder}
            disabled={disabled}
            className={clsx(baseInputClass, 'min-h-[80px] resize-y')}
            rows={3}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={definition.placeholder}
            disabled={disabled}
            min={definition.validationRules?.minValue}
            max={definition.validationRules?.maxValue}
            className={baseInputClass}
          />
        );

      case 'date':
        return (
          <input
            type="date"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={baseInputClass}
          />
        );

      case 'datetime':
        return (
          <input
            type="datetime-local"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={baseInputClass}
          />
        );

      case 'boolean':
        return (
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={value === 'true'}
              onChange={(e) => onChange(e.target.checked ? 'true' : 'false')}
              disabled={disabled}
              className="w-4 h-4 rounded border-input-border text-primary focus:ring-primary/50"
            />
            <span className="text-sm text-text">{definition.helpText || 'Yes'}</span>
          </label>
        );

      case 'select':
        return (
          <select
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={baseInputClass}
          >
            <option value="">{definition.placeholder || 'Select an option'}</option>
            {definition.options?.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        );

	      case 'multiselect': {
	        const selectedValues = value ? value.split(',') : [];
	        return (
	          <div className="space-y-1">
	            {definition.options?.map((opt) => (
	              <label key={opt} className="flex items-center gap-2 cursor-pointer">
	                <input
	                  type="checkbox"
	                  checked={selectedValues.includes(opt)}
	                  onChange={(e) => {
	                    const newValues = e.target.checked
	                      ? [...selectedValues, opt]
	                      : selectedValues.filter((v) => v !== opt);
	                    onChange(newValues.join(','));
	                  }}
	                  disabled={disabled}
	                  className="w-4 h-4 rounded border-input-border text-primary focus:ring-primary/50"
	                />
	                <span className="text-sm text-text">{opt}</span>
	              </label>
	            ))}
	          </div>
	        );
	      }

      case 'file':
      case 'image':
        return (
          <div className="space-y-2">
            {fileUrl && (
              <div className="flex items-center gap-2">
                {definition.fieldType === 'image' ? (
                  <img src={fileUrl} alt="Uploaded" className="w-20 h-20 object-cover rounded" />
                ) : (
                  <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                    View file
                  </a>
                )}
              </div>
            )}
            <input
              type="file"
              onChange={handleFileChange}
              disabled={disabled || uploading}
              accept={definition.fieldType === 'image' ? 'image/*' : definition.validationRules?.allowedFileTypes?.join(',')}
              className="text-sm text-text file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
            />
            {uploading && <span className="text-xs text-text-muted">Uploading...</span>}
          </div>
        );

      case 'url':
        return (
          <input
            type="url"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={definition.placeholder || 'https://'}
            disabled={disabled}
            className={baseInputClass}
          />
        );

      case 'email':
        return (
          <input
            type="email"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={definition.placeholder || 'email@example.com'}
            disabled={disabled}
            className={baseInputClass}
          />
        );

      case 'phone':
        return (
          <input
            type="tel"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={definition.placeholder || '+1 (555) 000-0000'}
            disabled={disabled}
            className={baseInputClass}
          />
        );

      default:
        return (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={definition.placeholder}
            disabled={disabled}
            maxLength={definition.validationRules?.maxLength}
            className={baseInputClass}
          />
        );
    }
  };

  return renderInput();
};

export const CustomFieldsForm: React.FC<CustomFieldsFormProps> = ({
  fields,
  onChange,
  onFileUpload,
  disabled,
  className,
}) => {
  if (fields.length === 0) {
    return null;
  }

  return (
    <div className={clsx('space-y-4', className)}>
      {fields.map(({ definition, value }) => (
        <div key={definition.id} className="space-y-1">
          <label className="block text-sm font-medium text-text">
            {definition.fieldLabel}
            {definition.isRequired && <span className="text-error ml-1">*</span>}
          </label>
          <FieldInput
            definition={definition}
            value={value?.value}
            fileUrl={value?.fileUrl}
            onChange={(val, fileUrl) => onChange(definition.id, val, fileUrl)}
            onFileUpload={onFileUpload ? (file) => onFileUpload(definition.id, file) : undefined}
            disabled={disabled}
          />
          {definition.helpText && definition.fieldType !== 'boolean' && (
            <p className="text-xs text-text-muted">{definition.helpText}</p>
          )}
        </div>
      ))}
    </div>
  );
};

CustomFieldsForm.displayName = 'CustomFieldsForm';

