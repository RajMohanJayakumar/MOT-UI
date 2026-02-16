// Export UI hooks
export * from './useMediaQuery';
export * from './useTouchHandlers';
export * from './useDebounce';

// ============================================
// useDisclosure Hook
// ============================================

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  enhancedChatService,
  ChatConversation,
  ChatMessage,
  websocketService,
  WS_EVENTS,
  browserNotificationService,
} from '@mot/api-client';

export interface UseDisclosureReturn {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
  setIsOpen: (value: boolean) => void;
}

/**
 * useDisclosure hook for managing open/close state
 * Useful for modals, drawers, dropdowns, etc.
 *
 * @param defaultIsOpen - Initial open state (default: false)
 * @returns Object with isOpen state and control functions
 *
 * @example
 * const { isOpen, onOpen, onClose, onToggle } = useDisclosure();
 * <Modal isOpen={isOpen} onClose={onClose}>...</Modal>
 */
export function useDisclosure(defaultIsOpen = false): UseDisclosureReturn {
  const [isOpen, setIsOpen] = useState(defaultIsOpen);

  const onOpen = useCallback(() => setIsOpen(true), []);
  const onClose = useCallback(() => setIsOpen(false), []);
  const onToggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return { isOpen, onOpen, onClose, onToggle, setIsOpen };
}

// Note: useTheme is exported from providers/ThemeProvider.tsx
// Re-export here for convenience (avoid duplicates)

// ============================================
// Messaging Types
// ============================================

export type UserType = 'customer' | 'business' | 'admin';
export type ConversationFilter = 'all' | 'support' | 'business' | 'customers' | 'unassigned';

export interface TypingUser {
  id: number;
  name?: string;
  type: UserType;
}

export interface SearchResult {
  messageId: number;
  conversationId: number;
  text: string;
  matchIndex: number;
  totalMatches: number;
}

export interface UseMessagingOptions {
  /** The type of user using this hook */
  userType: UserType;
  /** The user's ID */
  userId: number;
  /** The user's name (for typing indicators) */
  userName?: string;
  /** Business ID (for business users or filtering) */
  businessId?: number;
  /** Customer ID (for customer users or filtering) */
  customerId?: number;
  /** Enable WebSocket connection */
  enableWebSocket?: boolean;
  /** Enable browser notifications */
  enableNotifications?: boolean;
  /** Auto-fetch conversations on mount */
  autoFetch?: boolean;
  /** Query key prefix for React Query */
  queryKeyPrefix?: string;
}

export interface UseMessagingReturn {
  // Conversation state
  conversations: ChatConversation[];
  selectedConversation: ChatConversation | null;
  selectedConversationId: number | null;
  isLoadingConversations: boolean;
  conversationsError: Error | null;

  // Message state
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  messagesError: Error | null;

  // UI state
  filter: ConversationFilter;
  typingUsers: TypingUser[];
  searchResults: SearchResult[];
  searchQuery: string;
  isMobileView: boolean;
  unreadCount: number;

  // Actions
  selectConversation: (id: number | null) => void;
  setFilter: (filter: ConversationFilter) => void;
  setIsMobileView: (isMobile: boolean) => void;

  // Message actions
  sendMessage: (text: string, messageType?: 'text' | 'image' | 'file') => Promise<void>;
  editMessage: (messageId: number, text: string) => Promise<void>;
  deleteMessage: (messageId: number) => Promise<void>;
  markAsRead: () => Promise<void>;

  // Typing actions
  startTyping: () => void;
  stopTyping: () => void;

  // Search actions
  searchMessages: (query: string) => Promise<void>;
  clearSearch: () => void;
  navigateSearchResult: (direction: 'next' | 'prev') => void;
  currentSearchIndex: number;

  // Conversation actions
  createConversation: (data: Partial<ChatConversation>) => Promise<ChatConversation>;
  closeConversation: (id: number) => Promise<void>;
  archiveConversation: (id: number) => Promise<void>;

  // Reaction actions
  addReaction: (messageId: number, emoji: string) => Promise<void>;
  removeReaction: (messageId: number, reactionId: number) => Promise<void>;

  // Refetch
  refetchConversations: () => void;
  refetchMessages: () => void;
}

// ============================================
// useMessaging Hook
// ============================================

/**
 * Comprehensive messaging hook that consolidates all messaging logic
 * for reuse across Customer, Business, and Admin apps.
 *
 * @example
 * const {
 *   conversations,
 *   messages,
 *   selectedConversation,
 *   sendMessage,
 *   selectConversation,
 *   typingUsers,
 * } = useMessaging({
 *   userType: 'customer',
 *   userId: user.id,
 *   userName: user.name,
 *   enableWebSocket: true,
 *   enableNotifications: true,
 * });
 */
export function useMessaging(options: UseMessagingOptions): UseMessagingReturn {
  const {
    userType,
    userId,
    userName,
    businessId,
    customerId,
    enableWebSocket = true,
    enableNotifications = true,
    autoFetch = true,
    queryKeyPrefix = 'messaging',
  } = options;

  const queryClient = useQueryClient();

  // State
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState(0);
  const [isMobileView, setIsMobileView] = useState(false);

  // Refs for typing indicator debounce
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  // Query keys
  const conversationsKey = [queryKeyPrefix, 'conversations', userType, businessId, customerId];
  const messagesKey = [queryKeyPrefix, 'messages', selectedConversationId];

  // ============================================
  // Conversations Query
  // ============================================

  const {
    data: conversationsData,
    isLoading: isLoadingConversations,
    error: conversationsError,
    refetch: refetchConversations,
  } = useQuery({
    queryKey: conversationsKey,
    queryFn: async () => {
      const params: Record<string, unknown> = {};
      if (businessId) params.business_id = businessId;
      if (customerId) params.customer_id = customerId;
      const result = await enhancedChatService.listConversations(params as Parameters<typeof enhancedChatService.listConversations>[0]);
      return result.conversations || [];
    },
    enabled: autoFetch,
    refetchInterval: enableWebSocket ? false : 30000, // Poll if WebSocket disabled
  });

  const allConversations = conversationsData || [];

  // Filter conversations based on filter state
  const conversations = useMemo(() => {
    if (filter === 'all') return allConversations;

    switch (filter) {
      case 'support':
        return allConversations.filter(c => c.conversation_type === 'support' || c.admin_id);
      case 'business':
        return allConversations.filter(c => c.conversation_type !== 'support' && !c.admin_id && c.business_id);
      case 'customers':
        return allConversations.filter(c => c.customer_id && !c.admin_id);
      case 'unassigned':
        return allConversations.filter(c => !c.admin_id && c.conversation_type === 'support');
      default:
        return allConversations;
    }
  }, [allConversations, filter]);

  // Get selected conversation object
  const selectedConversation = useMemo(() => {
    return conversations.find(c => c.id === selectedConversationId) || null;
  }, [conversations, selectedConversationId]);

  // Calculate total unread count
  const unreadCount = useMemo(() => {
    const countField = userType === 'business'
      ? 'unread_count_business'
      : userType === 'admin'
        ? 'unread_count_admin'
        : 'unread_count_customer';
    return allConversations.reduce((sum, c) => sum + (c[countField] || 0), 0);
  }, [allConversations, userType]);

  // ============================================
  // Messages Query
  // ============================================

  const {
    data: messagesData,
    isLoading: isLoadingMessages,
    error: messagesError,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: messagesKey,
    queryFn: async () => {
      if (!selectedConversationId) return [];
      const result = await enhancedChatService.listMessages(selectedConversationId, { limit: 100 });
      return result.messages || [];
    },
    enabled: !!selectedConversationId,
  });

  const messages = messagesData || [];

  // ============================================
  // Mutations
  // ============================================

  const sendMessageMutation = useMutation({
    mutationFn: async ({ text, messageType = 'text' }: { text: string; messageType?: 'text' | 'image' | 'file' }) => {
      if (!selectedConversationId) throw new Error('No conversation selected');
      return enhancedChatService.sendMessage({
        conversation_id: selectedConversationId,
        message_text: text,
        message_type: messageType,
        sender_type: userType,
        sender_id: userId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagesKey });
      queryClient.invalidateQueries({ queryKey: conversationsKey });
    },
  });

  const editMessageMutation = useMutation({
    mutationFn: async ({ messageId, text }: { messageId: number; text: string }) => {
      return enhancedChatService.editMessage(messageId, text);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagesKey });
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: async (messageId: number) => {
      return enhancedChatService.deleteMessage(messageId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagesKey });
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedConversationId) return;
      return enhancedChatService.markMessagesAsRead({ conversation_id: selectedConversationId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: conversationsKey });
    },
  });

  const createConversationMutation = useMutation({
    mutationFn: async (data: Partial<ChatConversation>) => {
      return enhancedChatService.createConversation(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: conversationsKey });
    },
  });

  const closeConversationMutation = useMutation({
    mutationFn: async (id: number) => {
      return enhancedChatService.closeConversation(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: conversationsKey });
    },
  });

  const archiveConversationMutation = useMutation({
    mutationFn: async (id: number) => {
      return enhancedChatService.archiveConversation(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: conversationsKey });
    },
  });

  const addReactionMutation = useMutation({
    mutationFn: async ({ messageId, emoji }: { messageId: number; emoji: string }) => {
      return enhancedChatService.addReaction(messageId, emoji);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagesKey });
    },
  });

  const removeReactionMutation = useMutation({
    mutationFn: async ({ messageId, reactionId }: { messageId: number; reactionId: number }) => {
      return enhancedChatService.removeReaction(messageId, reactionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagesKey });
    },
  });

  // ============================================
  // WebSocket Event Handlers
  // ============================================

  useEffect(() => {
    if (!enableWebSocket) return;

    const handleNewMessage = (data: {
      conversation_id: number;
      sender_type: string;
      sender_id: number;
      sender_name?: string;
      message_text: string
    }) => {
      // Show notification if message is from another user and window not focused
      if (
        enableNotifications &&
        data.sender_type !== userType &&
        data.sender_id !== userId &&
        typeof document !== 'undefined' &&
        !document.hasFocus()
      ) {
        browserNotificationService.showChatNotification(
          data.sender_name || 'Someone',
          data.message_text,
          data.conversation_id,
          () => setSelectedConversationId(data.conversation_id)
        );
      }

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: conversationsKey });
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: messagesKey });
      }
    };

    const handleTypingStart = (data: {
      conversation_id: number;
      user_id: number;
      user_name?: string;
      user_type: string
    }) => {
      if (data.conversation_id === selectedConversationId && data.user_type !== userType) {
        setTypingUsers(prev => {
          if (prev.some(u => u.id === data.user_id)) return prev;
          return [...prev, {
            id: data.user_id,
            name: data.user_name,
            type: data.user_type as UserType
          }];
        });
      }
    };

    const handleTypingStop = (data: {
      conversation_id: number;
      user_id: number;
      user_type: string
    }) => {
      if (data.conversation_id === selectedConversationId) {
        setTypingUsers(prev => prev.filter(u => u.id !== data.user_id));
      }
    };

    const handleConversationUpdated = () => {
      queryClient.invalidateQueries({ queryKey: conversationsKey });
    };

    const handleMessagesRead = (data: { conversation_id: number }) => {
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: messagesKey });
      }
    };

    const handleMessageEdited = (data: { conversation_id: number }) => {
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: messagesKey });
      }
    };

    const handleMessageDeleted = (data: { conversation_id: number }) => {
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: messagesKey });
      }
    };

    const handleReactionAdded = (data: { conversation_id: number }) => {
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: messagesKey });
      }
    };

    const handleReactionRemoved = (data: { conversation_id: number }) => {
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: messagesKey });
      }
    };

    // Subscribe to WebSocket events
    const unsubscribers = [
      websocketService.on(WS_EVENTS.CHAT.MESSAGE_NEW, handleNewMessage),
      websocketService.on(WS_EVENTS.CHAT.TYPING_START, handleTypingStart),
      websocketService.on(WS_EVENTS.CHAT.TYPING_STOP, handleTypingStop),
      websocketService.on(WS_EVENTS.CHAT.CONVERSATION_UPDATED, handleConversationUpdated),
      websocketService.on(WS_EVENTS.CHAT.MESSAGES_READ, handleMessagesRead),
      websocketService.on(WS_EVENTS.CHAT.MESSAGE_EDITED, handleMessageEdited),
      websocketService.on(WS_EVENTS.CHAT.MESSAGE_DELETED, handleMessageDeleted),
      websocketService.on(WS_EVENTS.CHAT.REACTION_ADDED, handleReactionAdded),
      websocketService.on(WS_EVENTS.CHAT.REACTION_REMOVED, handleReactionRemoved),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [
    enableWebSocket,
    enableNotifications,
    userType,
    userId,
    selectedConversationId,
    queryClient,
    conversationsKey,
    messagesKey
  ]);

  // Clear typing users when conversation changes
  useEffect(() => {
    setTypingUsers([]);
    setSearchQuery('');
    setSearchResults([]);
    setCurrentSearchIndex(0);
  }, [selectedConversationId]);

  // ============================================
  // Action Handlers
  // ============================================

  const selectConversation = useCallback((id: number | null) => {
    setSelectedConversationId(id);
  }, []);

  const sendMessage = useCallback(async (text: string, messageType: 'text' | 'image' | 'file' = 'text') => {
    await sendMessageMutation.mutateAsync({ text, messageType });
  }, [sendMessageMutation]);

  const editMessage = useCallback(async (messageId: number, text: string) => {
    await editMessageMutation.mutateAsync({ messageId, text });
  }, [editMessageMutation]);

  const deleteMessage = useCallback(async (messageId: number) => {
    await deleteMessageMutation.mutateAsync(messageId);
  }, [deleteMessageMutation]);

  const markAsRead = useCallback(async () => {
    await markAsReadMutation.mutateAsync();
  }, [markAsReadMutation]);

  const startTyping = useCallback(() => {
    if (!selectedConversationId || isTypingRef.current) return;

    isTypingRef.current = true;
    enhancedChatService.setTypingIndicator(selectedConversationId, true);

    // Auto-stop typing after 5 seconds
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      if (selectedConversationId) {
        enhancedChatService.setTypingIndicator(selectedConversationId, false);
      }
      isTypingRef.current = false;
    }, 5000);
  }, [selectedConversationId]);

  const stopTyping = useCallback(() => {
    if (!selectedConversationId || !isTypingRef.current) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    enhancedChatService.setTypingIndicator(selectedConversationId, false);
    isTypingRef.current = false;
  }, [selectedConversationId]);

  const searchMessages = useCallback(async (query: string) => {
    setSearchQuery(query);

    if (!query.trim() || !selectedConversationId) {
      setSearchResults([]);
      setCurrentSearchIndex(0);
      return;
    }

    try {
      const result = await enhancedChatService.searchMessages(selectedConversationId, query, 50);
      const results: SearchResult[] = (result.messages || []).map((msg, index) => ({
        messageId: msg.id,
        conversationId: msg.conversation_id,
        text: msg.message_text,
        matchIndex: index,
        totalMatches: result.messages?.length || 0,
      }));
      setSearchResults(results);
      setCurrentSearchIndex(results.length > 0 ? 0 : -1);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    }
  }, [selectedConversationId]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults([]);
    setCurrentSearchIndex(0);
  }, []);

  const navigateSearchResult = useCallback((direction: 'next' | 'prev') => {
    if (searchResults.length === 0) return;

    setCurrentSearchIndex(prev => {
      if (direction === 'next') {
        return prev < searchResults.length - 1 ? prev + 1 : 0;
      } else {
        return prev > 0 ? prev - 1 : searchResults.length - 1;
      }
    });
  }, [searchResults.length]);

  const createConversation = useCallback(async (data: Partial<ChatConversation>) => {
    return createConversationMutation.mutateAsync(data);
  }, [createConversationMutation]);

  const closeConversation = useCallback(async (id: number) => {
    await closeConversationMutation.mutateAsync(id);
  }, [closeConversationMutation]);

  const archiveConversation = useCallback(async (id: number) => {
    await archiveConversationMutation.mutateAsync(id);
  }, [archiveConversationMutation]);

  const addReaction = useCallback(async (messageId: number, emoji: string) => {
    await addReactionMutation.mutateAsync({ messageId, emoji });
  }, [addReactionMutation]);

  const removeReaction = useCallback(async (messageId: number, reactionId: number) => {
    await removeReactionMutation.mutateAsync({ messageId, reactionId });
  }, [removeReactionMutation]);

  // ============================================
  // Return Value
  // ============================================

  return {
    // Conversation state
    conversations,
    selectedConversation,
    selectedConversationId,
    isLoadingConversations,
    conversationsError: conversationsError as Error | null,

    // Message state
    messages,
    isLoadingMessages,
    messagesError: messagesError as Error | null,

    // UI state
    filter,
    typingUsers,
    searchResults,
    searchQuery,
    isMobileView,
    unreadCount,

    // Actions
    selectConversation,
    setFilter,
    setIsMobileView,

    // Message actions
    sendMessage,
    editMessage,
    deleteMessage,
    markAsRead,

    // Typing actions
    startTyping,
    stopTyping,

    // Search actions
    searchMessages,
    clearSearch,
    navigateSearchResult,
    currentSearchIndex,

    // Conversation actions
    createConversation,
    closeConversation,
    archiveConversation,

    // Reaction actions
    addReaction,
    removeReaction,

    // Refetch
    refetchConversations,
    refetchMessages,
  };
}

