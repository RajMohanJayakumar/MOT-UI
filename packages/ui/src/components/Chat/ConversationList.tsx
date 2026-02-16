'use client';

import React from 'react';
import { MessageCircle, Clock } from 'lucide-react';
import { Badge } from '../Badge';
import { Spinner } from '../Spinner';

export interface Conversation {
  id: number;
  subject?: string;
  conversation_type?: 'support' | 'booking' | 'order' | 'general';
  status: 'active' | 'closed' | 'archived';
  last_message_text?: string;
  last_message_at?: string;
  last_message_sender_type?: 'business' | 'customer' | 'admin';
  unread_count_business: number;
  unread_count_customer: number;
  unread_count_admin: number;
}

export interface ConversationListProps {
  conversations: Conversation[];
  currentUserType: 'business' | 'customer' | 'admin';
  selectedConversationId?: number;
	  onSelectConversation: (_conversationId: number) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  currentUserType,
  selectedConversationId,
  onSelectConversation,
  isLoading = false,
  emptyMessage = 'No conversations yet',
  className = '',
}) => {
  const getUnreadCount = (conversation: Conversation) => {
    switch (currentUserType) {
      case 'admin':
        return conversation.unread_count_admin;
      case 'business':
        return conversation.unread_count_business;
      case 'customer':
        return conversation.unread_count_customer;
      default:
        return 0;
    }
  };

  const formatTime = (dateString?: string) => {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const getConversationTypeColor = (type?: string) => {
    switch (type) {
      case 'support':
        return 'bg-purple-100 text-purple-800';
      case 'booking':
        return 'bg-blue-100 text-blue-800';
      case 'order':
        return 'bg-green-100 text-green-800';
      case 'general':
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className={`flex justify-center items-center h-full ${className}`}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className={`flex flex-col justify-center items-center h-full text-gray-500 ${className}`}>
        <MessageCircle size={48} className="mb-2 opacity-50" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={`overflow-y-auto ${className}`}>
      {conversations.map((conversation) => {
        const unreadCount = getUnreadCount(conversation);
        const isSelected = conversation.id === selectedConversationId;
        
        return (
          <div
            key={conversation.id}
            onClick={() => onSelectConversation(conversation.id)}
            className={`
              p-4 border-b cursor-pointer transition-colors
              ${isSelected ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'hover:bg-gray-50'}
              ${unreadCount > 0 ? 'bg-blue-50/30' : ''}
            `}
          >
            <div className="flex justify-between items-start mb-1">
              <div className="flex items-center gap-2 flex-1">
                <h3 className={`font-medium ${unreadCount > 0 ? 'font-bold' : ''}`}>
                  {conversation.subject || `Conversation #${conversation.id}`}
                </h3>
                {conversation.conversation_type && (
                  <span className={`text-xs px-2 py-0.5 rounded ${getConversationTypeColor(conversation.conversation_type)}`}>
                    {conversation.conversation_type}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {conversation.last_message_at && (
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock size={12} />
                    {formatTime(conversation.last_message_at)}
                  </span>
                )}
                {unreadCount > 0 && (
                  <Badge variant="primary" size="sm">
                    {unreadCount}
                  </Badge>
                )}
              </div>
            </div>
            
            {conversation.last_message_text && (
              <p className={`text-sm text-gray-600 truncate ${unreadCount > 0 ? 'font-medium' : ''}`}>
                {conversation.last_message_sender_type && (
                  <span className="text-xs text-gray-500 mr-1">
                    [{conversation.last_message_sender_type}]
                  </span>
                )}
                {conversation.last_message_text}
              </p>
            )}
            
            {conversation.status !== 'active' && (
              <span className="text-xs text-gray-500 mt-1 inline-block">
                {conversation.status === 'closed' ? '🔒 Closed' : '📦 Archived'}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

