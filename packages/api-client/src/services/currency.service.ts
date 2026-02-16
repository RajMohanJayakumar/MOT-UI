/**
 * Currency Service - MOT Platform
 * Handles currency CRUD operations
 */

import { apiClient } from '../core/http-client';

export interface Currency {
  id: number;
  code: string;
  name: string;
  symbol: string;
  decimal_places: number;
  is_active: boolean;
  exchange_rate?: number;
  created_at: string;
  updated_at: string;
}

export interface CurrencyCreateRequest {
  code: string;
  name: string;
  symbol: string;
  decimal_places?: number;
  is_active?: boolean;
  exchange_rate?: number;
}

export interface CurrencyUpdateRequest {
  code?: string;
  name?: string;
  symbol?: string;
  decimal_places?: number;
  is_active?: boolean;
  exchange_rate?: number;
}

class CurrencyService {
  /**
   * Create a new currency
   */
  async createCurrency(data: CurrencyCreateRequest): Promise<Currency> {
    return apiClient.post('/currencies', data);
  }

  /**
   * Get currency by ID
   */
  async getCurrency(id: number): Promise<Currency> {
    return apiClient.get(`/currencies/${id}`);
  }

  /**
   * List all currencies
   */
  async getCurrencies(params?: {
    page?: number;
    limit?: number;
    is_active?: boolean;
  }): Promise<{ currencies: Currency[]; total: number }> {
    return apiClient.get('/currencies', { params });
  }

  /**
   * Get active currencies only
   */
  async getActiveCurrencies(): Promise<Currency[]> {
    return apiClient.get('/currencies/active');
  }

  /**
   * Update currency
   */
  async updateCurrency(id: number, data: CurrencyUpdateRequest): Promise<Currency> {
    return apiClient.put(`/currencies/${id}`, data);
  }

  /**
   * Delete currency
   */
  async deleteCurrency(id: number): Promise<void> {
    return apiClient.delete(`/currencies/${id}`);
  }

  /**
   * Get currency by code
   */
  async getCurrencyByCode(code: string): Promise<Currency> {
    return apiClient.get(`/currencies/code/${code}`);
  }

  /**
   * Update exchange rates
   */
  async updateExchangeRates(rates: Array<{ currency_id: number; exchange_rate: number }>): Promise<void> {
    return apiClient.post('/currencies/exchange-rates', { rates });
  }

  /**
   * Convert amount between currencies
   */
  async convertAmount(data: {
    amount: number;
    from_currency_id: number;
    to_currency_id: number;
  }): Promise<{ amount: number; rate: number }> {
    return apiClient.post('/currencies/convert', data);
  }
}

export const currencyService = new CurrencyService();
export default currencyService;

