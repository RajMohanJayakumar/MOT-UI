/**
 * Custom Field Types
 * Type definitions for custom fields and their values
 */

export type CustomFieldType = 'text' | 'textarea' | 'number' | 'date' | 'datetime' | 'boolean' | 'select' | 'multiselect' | 'file' | 'image' | 'url' | 'email' | 'phone';

export type CustomFieldTargetEntity = 'order' | 'service' | 'customer' | 'queue_entry' | 'booking';

export type CustomFieldPhase = 'creation' | 'in_progress' | 'post_handover' | 'any';

export interface CustomFieldDefinition {
  id: number;
  businessId: number;
  branchId?: number;
  fieldName: string;
  fieldLabel: string;
  fieldType: CustomFieldType;
  targetEntity: CustomFieldTargetEntity;
  phase: CustomFieldPhase;
  isRequired: boolean;
  isActive: boolean;
  displayOrder: number;
  options?: string[]; // For select/multiselect types
  validationRules?: CustomFieldValidation;
  defaultValue?: string;
  helpText?: string;
  placeholder?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomFieldValidation {
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  pattern?: string;
  allowedFileTypes?: string[];
  maxFileSize?: number;
}

export interface CustomFieldValue {
  id: number;
  definitionId: number;
  entityType: CustomFieldTargetEntity;
  entityId: number;
  value?: string;
  fileUrl?: string;
  createdBy: number;
  updatedBy?: number;
  createdAt: string;
  updatedAt: string;
  definition?: CustomFieldDefinition;
}

export interface CustomFieldWithValue {
  definition: CustomFieldDefinition;
  value?: CustomFieldValue;
}

export interface CreateCustomFieldDefinitionRequest {
  fieldName: string;
  fieldLabel: string;
  fieldType: CustomFieldType;
  targetEntity: CustomFieldTargetEntity;
  phase: CustomFieldPhase;
  isRequired?: boolean;
  displayOrder?: number;
  options?: string[];
  validationRules?: CustomFieldValidation;
  defaultValue?: string;
  helpText?: string;
  placeholder?: string;
}

export interface UpdateCustomFieldDefinitionRequest {
  fieldLabel?: string;
  isRequired?: boolean;
  isActive?: boolean;
  displayOrder?: number;
  options?: string[];
  validationRules?: CustomFieldValidation;
  defaultValue?: string;
  helpText?: string;
  placeholder?: string;
}

export interface SetCustomFieldValueRequest {
  definitionId: number;
  value?: string;
  fileUrl?: string;
}

export interface BulkSetCustomFieldValuesRequest {
  entityType: CustomFieldTargetEntity;
  entityId: number;
  values: SetCustomFieldValueRequest[];
}

