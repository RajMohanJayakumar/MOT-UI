import { apiClient } from './api-client';

export interface OperationTemplate {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  template_type: string;
  configuration: Record<string, any>;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

class EnhancedOperationTemplateService {
  private baseUrl = '/operation-templates';

  async createTemplate(data: Partial<OperationTemplate>): Promise<OperationTemplate> {
    return apiClient.post(this.baseUrl, data);
  }

  async getTemplate(id: number): Promise<OperationTemplate> {
    return apiClient.get(`${this.baseUrl}/${id}`);
  }

  async listTemplates(params?: { business_id?: number; is_public?: boolean }): Promise<OperationTemplate[]> {
    return apiClient.get(this.baseUrl, { params });
  }

  async updateTemplate(id: number, data: Partial<OperationTemplate>): Promise<OperationTemplate> {
    return apiClient.put(`${this.baseUrl}/${id}`, data);
  }

  async deleteTemplate(id: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${id}`);
  }

  async applyTemplate(templateId: number, businessId: number): Promise<void> {
    await apiClient.post(`${this.baseUrl}/${templateId}/apply/${businessId}`);
  }

  async cloneTemplate(templateId: number, data?: { name?: string }): Promise<OperationTemplate> {
    return apiClient.post(`${this.baseUrl}/${templateId}/clone`, data);
  }
}

export const enhancedOperationTemplateService = new EnhancedOperationTemplateService();

