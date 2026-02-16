import { apiClient } from '../core/http-client';

// ============================================
// INTERFACES
// ============================================

export interface Language {
  id: number;
  language_code: string;
  language_name: string;
  native_name: string;
  is_rtl: boolean;
  is_active: boolean;
  is_default: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Translation {
  id: number;
  language_id: number;
  translation_key: string;
  translation_value: string;
  context?: string;
  is_verified: boolean;
  verified_by?: number;
  verified_at?: string;
  created_at: string;
  updated_at: string;
}

export interface UserLanguagePreference {
  id: number;
  user_id: number;
  language_id: number;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface BusinessLanguage {
  id: number;
  business_id: number;
  language_id: number;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TranslatableContent {
  id: number;
  content_type: string;
  content_id: number;
  field_name: string;
  language_id: number;
  translated_value: string;
  is_verified: boolean;
  verified_by?: number;
  verified_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TranslationRequest {
  id: number;
  content_type: string;
  content_id: number;
  source_language_id: number;
  target_language_id: number;
  source_text: string;
  translated_text?: string;
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'rejected' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  requested_by: number;
  assigned_to?: number;
  assigned_at?: string;
  completed_at?: string;
  rejected_at?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface LanguageCoverageStats {
  language_id: number;
  language_code: string;
  language_name: string;
  total_keys: number;
  translated_keys: number;
  verified_keys: number;
  coverage_percentage: number;
  verified_percentage: number;
}

// ============================================
// ENHANCED I18N SERVICE
// ============================================

class EnhancedI18nService {
  // Language Management
  async createLanguage(data: Partial<Language>): Promise<Language> {
    return apiClient.post('/i18n/languages', data);
  }

  async updateLanguage(id: number, data: Partial<Language>): Promise<Language> {
    return apiClient.put(`/i18n/languages/${id}`, data);
  }

  async deleteLanguage(id: number): Promise<void> {
    return apiClient.delete(`/i18n/languages/${id}`);
  }

  async getLanguage(id: number): Promise<Language> {
    return apiClient.get(`/i18n/languages/${id}`);
  }

  async getLanguages(params?: {
    is_active?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ languages: Language[]; total: number }> {
    return apiClient.get('/i18n/languages', { params });
  }

  async getActiveLanguages(): Promise<Language[]> {
    return apiClient.get('/i18n/languages/active');
  }

  async setDefaultLanguage(data: {
    language_id: number;
  }): Promise<Language> {
    return apiClient.post('/i18n/languages/default', data);
  }

  // Translation Management
  async createTranslation(data: Partial<Translation>): Promise<Translation> {
    return apiClient.post('/i18n/translations', data);
  }

  async updateTranslation(id: number, data: Partial<Translation>): Promise<Translation> {
    return apiClient.put(`/i18n/translations/${id}`, data);
  }

  async deleteTranslation(id: number): Promise<void> {
    return apiClient.delete(`/i18n/translations/${id}`);
  }

  async getTranslation(id: number): Promise<Translation> {
    return apiClient.get(`/i18n/translations/${id}`);
  }

  async getTranslations(params?: {
    language_id?: number;
    translation_key?: string;
    is_verified?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ translations: Translation[]; total: number }> {
    return apiClient.get('/i18n/translations', { params });
  }

  async getTranslationByKey(key: string, params?: {
    language_code?: string;
  }): Promise<Translation> {
    return apiClient.get(`/i18n/translations/key/${key}`, { params });
  }

  async verifyTranslation(id: number): Promise<Translation> {
    return apiClient.post(`/i18n/translations/${id}/verify`);
  }

  async bulkCreateTranslations(data: {
    translations: Array<Partial<Translation>>;
  }): Promise<{
    created: number;
    failed: number;
    errors?: string[];
  }> {
    return apiClient.post('/i18n/translations/bulk', data);
  }

  // User Language Preferences
  async setUserLanguagePreference(data: {
    language_id: number;
    is_primary?: boolean;
  }): Promise<UserLanguagePreference> {
    return apiClient.post('/i18n/user-preferences', data);
  }

  async getUserLanguagePreference(): Promise<UserLanguagePreference> {
    return apiClient.get('/i18n/user-preferences');
  }

  async deleteUserLanguagePreference(): Promise<void> {
    return apiClient.delete('/i18n/user-preferences');
  }

  // Business Language Settings
  async setBusinessLanguage(data: {
    business_id: number;
    language_id: number;
    is_default?: boolean;
  }): Promise<BusinessLanguage> {
    return apiClient.post('/i18n/business-languages', data);
  }

  async updateBusinessLanguage(id: number, data: Partial<BusinessLanguage>): Promise<BusinessLanguage> {
    return apiClient.put(`/i18n/business-languages/${id}`, data);
  }

  async deleteBusinessLanguage(id: number): Promise<void> {
    return apiClient.delete(`/i18n/business-languages/${id}`);
  }

  async getBusinessLanguages(params?: {
    business_id?: number;
    is_active?: boolean;
  }): Promise<BusinessLanguage[]> {
    return apiClient.get('/i18n/business-languages', { params });
  }

  // Translatable Content
  async createTranslatableContent(data: Partial<TranslatableContent>): Promise<TranslatableContent> {
    return apiClient.post('/i18n/translatable-content', data);
  }

  async updateTranslatableContent(id: number, data: Partial<TranslatableContent>): Promise<TranslatableContent> {
    return apiClient.put(`/i18n/translatable-content/${id}`, data);
  }

  async deleteTranslatableContent(id: number): Promise<void> {
    return apiClient.delete(`/i18n/translatable-content/${id}`);
  }

  async getTranslatableContent(id: number): Promise<TranslatableContent> {
    return apiClient.get(`/i18n/translatable-content/${id}`);
  }

  async verifyTranslatableContent(id: number): Promise<TranslatableContent> {
    return apiClient.post(`/i18n/translatable-content/${id}/verify`);
  }

  // Translation Requests
  async createTranslationRequest(data: Partial<TranslationRequest>): Promise<TranslationRequest> {
    return apiClient.post('/i18n/translation-requests', data);
  }

  async updateTranslationRequest(id: number, data: Partial<TranslationRequest>): Promise<TranslationRequest> {
    return apiClient.put(`/i18n/translation-requests/${id}`, data);
  }

  async assignTranslationRequest(id: number, data: {
    assigned_to: number;
  }): Promise<TranslationRequest> {
    return apiClient.post(`/i18n/translation-requests/${id}/assign`, data);
  }

  async getTranslationRequest(id: number): Promise<TranslationRequest> {
    return apiClient.get(`/i18n/translation-requests/${id}`);
  }

  async getTranslationRequests(params?: {
    status?: string;
    priority?: string;
    source_language_id?: number;
    target_language_id?: number;
    assigned_to?: number;
    page?: number;
    limit?: number;
  }): Promise<{ requests: TranslationRequest[]; total: number }> {
    return apiClient.get('/i18n/translation-requests', { params });
  }

  async completeTranslationRequest(id: number, data: {
    translated_text: string;
  }): Promise<TranslationRequest> {
    return apiClient.post(`/i18n/translation-requests/${id}/complete`, data);
  }

  async rejectTranslationRequest(id: number, data: {
    rejection_reason: string;
  }): Promise<TranslationRequest> {
    return apiClient.post(`/i18n/translation-requests/${id}/reject`, data);
  }

  async cancelTranslationRequest(id: number): Promise<TranslationRequest> {
    return apiClient.post(`/i18n/translation-requests/${id}/cancel`);
  }

  // Statistics
  async getLanguageCoverageStats(params?: {
    language_id?: number;
  }): Promise<LanguageCoverageStats[]> {
    return apiClient.get('/i18n/stats/coverage', { params });
  }
}

export const enhancedI18nService = new EnhancedI18nService();

