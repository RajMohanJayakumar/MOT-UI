import { apiClient } from '../core/http-client';

// ============================================
// INTERFACES
// ============================================

export interface ChatConversation {
  id: number;
  business_id: number;
  customer_id: number;
  branch_id?: number;
  admin_id?: number;
  subject?: string;
  status: 'active' | 'closed' | 'archived';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  conversation_type?: 'support' | 'booking' | 'order' | 'general';
  unread_count_business: number;
  unread_count_customer: number;
  unread_count_admin: number;
  last_message_id?: number;
  last_message_text?: string;
  last_message_at?: string;
  last_message_sender_type?: 'business' | 'customer' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_type: 'business' | 'customer' | 'admin';
  sender_name?: string;
  message_text: string;
  message_type: 'text' | 'image' | 'file' | 'system';
  attachment_url?: string;
  file_url?: string;
  file_name?: string;
  file_size?: number;
  file_mime_type?: string;
  thumbnail_url?: string;
  is_read: boolean;
  is_edited: boolean;
  is_deleted: boolean;
  read_at?: string;
  edited_at?: string;
  deleted_at?: string;
  reactions?: Record<string, {
    emoji: string;
    count: number;
    reactors: Array<{
      reactor_type: 'business' | 'customer' | 'admin';
      reactor_id: number;
    }>;
  }>;
  created_at: string;
}

export interface TypingIndicator {
  conversation_id: number;
  user_id: number;
  user_type: 'business' | 'customer' | 'admin';
  is_typing: boolean;
  started_at: string;
}

export interface MessageReaction {
  id: number;
  message_id: number;
  user_id: number;
  user_type: 'business' | 'customer' | 'admin';
  reaction_type: string;
  created_at: string;
}

export interface ConversationParticipant {
  id: number;
  conversation_id: number;
  user_id: number;
  user_type: 'business' | 'customer' | 'admin';
  role: 'owner' | 'participant' | 'observer';
  joined_at: string;
  left_at?: string;
}

export interface ChatStats {
  total_conversations: number;
  active_conversations: number;
  closed_conversations: number;
  archived_conversations: number;
  total_messages: number;
  unread_messages: number;
  average_response_time: number;
}

export interface MessageTemplate {
  id: number;
  business_id?: number;
  user_id?: number;
  user_type: 'business' | 'customer' | 'admin';
  title: string;
  message: string;
  category?: string;
  shortcut?: string;
  is_system: boolean;
  is_shared: boolean;
  is_active: boolean;
  sort_order: number;
  use_count: number;
  last_used_at?: string;
  created_at: string;
  updated_at: string;
}

export interface MessageTemplateListResponse {
  templates: MessageTemplate[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

// ============================================
// ENHANCED CHAT SERVICE
// ============================================

class EnhancedChatService {
  // Conversation Management
  async createConversation(data: Partial<ChatConversation>): Promise<ChatConversation> {
    return apiClient.post('/chat/conversations', data);
  }

  async updateConversation(id: number, data: Partial<ChatConversation>): Promise<ChatConversation> {
    return apiClient.put(`/chat/conversations/${id}`, data);
  }

  async getConversation(id: number): Promise<ChatConversation> {
    return apiClient.get(`/chat/conversations/${id}`);
  }

  async listConversations(params?: {
    business_id?: number;
    customer_id?: number;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ conversations: ChatConversation[]; total: number }> {
    return apiClient.get('/chat/conversations', { params });
  }

  /**
   * Get existing conversation with a business or create a new one
   */
  async getOrCreateConversation(data: { business_id: number; subject?: string }): Promise<ChatConversation> {
    // First try to find an existing active conversation
    const result = await this.listConversations({
      business_id: data.business_id,
      status: 'active',
      limit: 1
    });

    if (result.conversations && result.conversations.length > 0) {
      return result.conversations[0];
    }

    // Create a new conversation
    return this.createConversation({
      business_id: data.business_id,
      subject: data.subject || 'Customer Inquiry',
      status: 'active',
      priority: 'medium',
      conversation_type: 'general',
    });
  }

  /**
   * Get messages for a conversation (convenience wrapper)
   */
  async getMessages(conversationId: number, params?: { page?: number; limit?: number }): Promise<{ data: ChatMessage[] }> {
    const result = await this.listMessages(conversationId, params);
    return { data: result.messages || [] };
  }

  async deleteConversation(id: number): Promise<void> {
    return apiClient.delete(`/chat/conversations/${id}`);
  }

  async closeConversation(id: number): Promise<ChatConversation> {
    return apiClient.post(`/chat/conversations/${id}/close`);
  }

  async archiveConversation(id: number): Promise<ChatConversation> {
    return apiClient.post(`/chat/conversations/${id}/archive`);
  }

  // Message Management
  async sendMessage(conversationIdOrData: number | Partial<ChatMessage>, data?: { content: string; content_type?: string }): Promise<ChatMessage> {
    // Support both old API (data object) and new API (conversationId, data)
    if (typeof conversationIdOrData === 'number' && data) {
      return apiClient.post('/chat/messages', {
        conversation_id: conversationIdOrData,
        message_text: data.content,
        message_type: data.content_type || 'text',
      });
    }
    return apiClient.post('/chat/messages', conversationIdOrData);
  }

  async editMessage(id: number, message_text: string): Promise<ChatMessage> {
    return apiClient.put(`/chat/messages/${id}`, { message_text });
  }

  async deleteMessage(id: number): Promise<void> {
    return apiClient.delete(`/chat/messages/${id}`);
  }

  async getMessage(id: number): Promise<ChatMessage> {
    return apiClient.get(`/chat/messages/${id}`);
  }

  async listMessages(conversationId: number, params?: {
    page?: number;
    limit?: number;
    before?: string;
    after?: string;
  }): Promise<{ messages: ChatMessage[]; total: number }> {
    return apiClient.get(`/chat/conversations/${conversationId}/messages`, { params });
  }

  async markMessagesAsRead(data: {
    conversation_id: number;
    message_ids?: number[];
  }): Promise<void> {
    return apiClient.post('/chat/messages/mark-read', data);
  }

  async searchMessages(conversationId: number, query: string, limit?: number): Promise<{ messages: ChatMessage[]; total: number; query: string }> {
    return apiClient.get(`/chat/conversations/${conversationId}/search`, {
      params: { q: query, limit: limit || 50 }
    });
  }

  // Typing Indicators
  async setTypingIndicator(conversationId: number, isTyping: boolean): Promise<void> {
    return apiClient.post(`/chat/conversations/${conversationId}/typing`, { is_typing: isTyping });
  }

  async getTypingIndicators(conversationId: number): Promise<TypingIndicator[]> {
    return apiClient.get(`/chat/conversations/${conversationId}/typing`);
  }

  // Reactions
  async addReaction(messageId: number, reactionType: string): Promise<MessageReaction> {
    return apiClient.post(`/chat/messages/${messageId}/reactions`, { reaction_type: reactionType });
  }

  async removeReaction(messageId: number, reactionId: number): Promise<void> {
    return apiClient.delete(`/chat/messages/${messageId}/reactions/${reactionId}`);
  }

  async getMessageReactions(messageId: number): Promise<MessageReaction[]> {
    return apiClient.get(`/chat/messages/${messageId}/reactions`);
  }

  // Participants
  async addParticipant(conversationId: number, data: Partial<ConversationParticipant>): Promise<ConversationParticipant> {
    return apiClient.post(`/chat/conversations/${conversationId}/participants`, data);
  }

  async updateParticipant(conversationId: number, participantId: number, data: Partial<ConversationParticipant>): Promise<ConversationParticipant> {
    return apiClient.put(`/chat/conversations/${conversationId}/participants/${participantId}`, data);
  }

  async removeParticipant(conversationId: number, participantId: number): Promise<void> {
    return apiClient.delete(`/chat/conversations/${conversationId}/participants/${participantId}`);
  }

  async listParticipants(conversationId: number): Promise<ConversationParticipant[]> {
    return apiClient.get(`/chat/conversations/${conversationId}/participants`);
  }

  // Statistics
  async getChatStats(params?: {
    business_id?: number;
    customer_id?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<ChatStats> {
    return apiClient.get('/chat/stats', { params });
  }

  // Message Templates
  async listMessageTemplates(params?: {
    user_type?: string;
    category?: string;
    business_id?: number;
    include_system?: boolean;
    page?: number;
    limit?: number;
  }): Promise<MessageTemplateListResponse> {
    return apiClient.get('/chat/templates', { params });
  }

  async getMessageTemplate(templateId: number): Promise<MessageTemplate> {
    return apiClient.get(`/chat/templates/${templateId}`);
  }

  async createMessageTemplate(data: {
    business_id?: number;
    user_id?: number;
    user_type?: string;
    title: string;
    message: string;
    category?: string;
    shortcut?: string;
    is_shared?: boolean;
    sort_order?: number;
  }): Promise<MessageTemplate> {
    return apiClient.post('/chat/templates', data);
  }

  async updateMessageTemplate(templateId: number, data: {
    title?: string;
    message?: string;
    category?: string;
    shortcut?: string;
    is_shared?: boolean;
    is_active?: boolean;
    sort_order?: number;
  }): Promise<MessageTemplate> {
    return apiClient.put(`/chat/templates/${templateId}`, data);
  }

  async deleteMessageTemplate(templateId: number): Promise<void> {
    return apiClient.delete(`/chat/templates/${templateId}`);
  }

  async useMessageTemplate(templateId: number): Promise<{ message: string; title: string }> {
    return apiClient.post(`/chat/templates/${templateId}/use`);
  }
}

export const enhancedChatService = new EnhancedChatService();

