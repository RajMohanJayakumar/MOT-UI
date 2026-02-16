'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedChatService, ChatMessage as APIChatMessage, mediaService, browserNotificationService, websocketService } from '@mot/api-client';
import { ChatWindow, ConversationList, ChatMessage, ConversationHeader, TypingIndicator, QuickReplies, MessageSearch } from '@mot/ui';
import type { TypingUser, QuickReply, SearchResult } from '@mot/ui';
import { Button, Spinner, Badge, Input } from '@mot/ui';
import { MessageCircle, Plus, HelpCircle, Store, Search, X, Filter } from 'lucide-react';
import { useAuth } from '@mot/auth';

type ConversationFilter = 'all' | 'support' | 'business';

export default function HelpCenterPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [, setShowNewConversation] = useState(false);
  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [showSearch, setShowSearch] = useState(false);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [showMobileChat, setShowMobileChat] = useState(false);

  // Fetch conversations
  const { data: conversationsData, isLoading: isLoadingConversations } = useQuery({
    queryKey: ['help-conversations', user?.id],
    queryFn: () => enhancedChatService.listConversations({
      customer_id: user?.id,
      status: 'active',
    }),
    enabled: !!user?.id,
  });

  const allConversations = conversationsData?.conversations || [];

  // Filter conversations based on selected filter
  const conversations = useMemo(() => {
    if (filter === 'all') return allConversations;
    if (filter === 'support') return allConversations.filter(c => c.conversation_type === 'support' || c.admin_id);
    if (filter === 'business') return allConversations.filter(c => c.conversation_type !== 'support' && !c.admin_id && c.business_id);
    return allConversations;
  }, [allConversations, filter]);

  // Get selected conversation details
  const selectedConversation = useMemo(() =>
    allConversations.find(c => c.id === selectedConversationId),
    [allConversations, selectedConversationId]
  );

  // Fetch messages for selected conversation
  const { data: messagesData, isLoading: isLoadingMessages } = useQuery({
    queryKey: ['help-messages', selectedConversationId],
    queryFn: () => enhancedChatService.listMessages(selectedConversationId!),
    enabled: !!selectedConversationId,
  });

  const messages = useMemo(() => messagesData?.messages || [], [messagesData?.messages]);

  // Fetch message templates for customer
  const { data: templatesData } = useQuery({
    queryKey: ['customer-message-templates'],
    queryFn: () => enhancedChatService.listMessageTemplates({
      user_type: 'customer',
      include_system: true,
    }),
    enabled: !!user?.id,
  });

  // Convert templates to QuickReply format
  const quickReplies: QuickReply[] = useMemo(() => {
    const templates = templatesData?.templates || [];
    if (templates.length > 0) {
      return templates.map(t => ({
        id: t.id.toString(),
        title: t.title,
        message: t.message,
        category: t.category,
      }));
    }
    // Fallback to default quick replies if no templates
    return [
      { id: 'thanks', title: 'Thank you!', message: 'Thank you so much!' },
      { id: 'ok', title: 'Okay', message: 'Okay, got it!' },
      { id: 'help', title: 'Need help', message: 'I need some help with this.' },
      { id: 'later', title: 'Check later', message: "I'll check on this later, thanks!" },
    ];
  }, [templatesData?.templates]);

  // Create new conversation mutation
  const createConversationMutation = useMutation({
    mutationFn: (subject: string) =>
      enhancedChatService.createConversation({
        business_id: 1, // Default business ID for help center
        customer_id: user!.id,
        subject,
      }),
    onSuccess: (newConversation) => {
      queryClient.invalidateQueries({ queryKey: ['help-conversations'] });
      setSelectedConversationId(newConversation.id);
      setShowNewConversation(false);
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async ({ messageText, fileUrl, fileName, fileSize, fileMimeType }: {
      messageText: string;
      fileUrl?: string;
      fileName?: string;
      fileSize?: number;
      fileMimeType?: string;
    }) =>
      enhancedChatService.sendMessage({
        conversation_id: selectedConversationId!,
        message_text: messageText,
        sender_type: 'customer',
        sender_id: user!.id,
        message_type: fileUrl ? (fileMimeType?.startsWith('image/') ? 'image' : 'file') : 'text',
        file_url: fileUrl,
        file_name: fileName,
        file_size: fileSize,
        file_mime_type: fileMimeType,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['help-messages', selectedConversationId] });
      queryClient.invalidateQueries({ queryKey: ['help-conversations'] });
    },
  });

  // Add reaction mutation
  const addReactionMutation = useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: number; emoji: string }) =>
      enhancedChatService.addReaction(messageId, emoji),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['help-messages', selectedConversationId] });
    },
  });

  // Remove reaction mutation
  const removeReactionMutation = useMutation({
    mutationFn: ({ messageId, reactionId }: { messageId: number; reactionId: number }) =>
      enhancedChatService.removeReaction(messageId, reactionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['help-messages', selectedConversationId] });
    },
  });

  // Mark messages as read when conversation is selected
  useEffect(() => {
    if (selectedConversationId && messages.length > 0) {
      const unreadMessageIds = messages
        .filter((msg: APIChatMessage) => !msg.is_read && msg.sender_type !== 'customer')
        .map((msg: APIChatMessage) => msg.id);

      if (unreadMessageIds.length > 0) {
        enhancedChatService.markMessagesAsRead({
          conversation_id: selectedConversationId,
          message_ids: unreadMessageIds,
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: ['help-conversations'] });
        });
      }
    }
  }, [selectedConversationId, messages, queryClient]);

  // Request notification permission on mount
  useEffect(() => {
    if (browserNotificationService.isSupported()) {
      browserNotificationService.requestPermission();
    }
  }, []);

  // WebSocket for real-time updates
  useEffect(() => {
    if (!user?.id) return;

    const handleNewMessage = (data: { conversation_id: number; sender_type: string; sender_id: number; sender_name?: string; message_text: string }) => {
      // Only show notification if message is not from current user and window is not focused
      if (data.sender_type !== 'customer' && data.sender_id !== user.id && !document.hasFocus()) {
        browserNotificationService.showChatNotification(
          data.sender_name || (data.sender_type === 'admin' ? 'Support Team' : 'Business'),
          data.message_text,
          data.conversation_id,
          () => {
            setSelectedConversationId(data.conversation_id);
            setShowMobileChat(true);
          }
        );
      }

      // Invalidate queries to refresh messages
      queryClient.invalidateQueries({ queryKey: ['help-conversations'] });
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: ['help-messages', selectedConversationId] });
      }
    };

    const handleTypingStart = (data: { conversation_id: number; user_id: number; user_name?: string; user_type: string }) => {
      if (data.conversation_id === selectedConversationId && data.user_type !== 'customer') {
        setTypingUsers(prev => {
          if (prev.some(u => u.id === data.user_id)) return prev;
          return [...prev, { id: data.user_id, name: data.user_name, type: data.user_type as 'business' | 'admin' }];
        });
      }
    };

    const handleTypingStop = (data: { conversation_id: number; user_id: number }) => {
      if (data.conversation_id === selectedConversationId) {
        setTypingUsers(prev => prev.filter(u => u.id !== data.user_id));
      }
    };

    // Subscribe to WebSocket events
    websocketService.on('chat:new_message', handleNewMessage);
    websocketService.on('chat:typing_start', handleTypingStart);
    websocketService.on('chat:typing_stop', handleTypingStop);

    return () => {
      websocketService.off('chat:new_message', handleNewMessage);
      websocketService.off('chat:typing_start', handleTypingStart);
      websocketService.off('chat:typing_stop', handleTypingStop);
    };
  }, [user?.id, selectedConversationId, queryClient]);

  // Clear typing users when conversation changes
  useEffect(() => {
    setTypingUsers([]);
  }, [selectedConversationId]);

  const handleSendMessage = async (messageText: string, attachments?: File[]) => {
    if (!selectedConversationId) return;

    // Upload files if any
    let fileUrl, fileName, fileSize, fileMimeType;
    if (attachments && attachments.length > 0) {
      const file = attachments[0]; // Take first file
      const uploadResult = await mediaService.uploadFile({
        file,
        is_public: false,
        metadata: { context: 'chat' },
      });
      fileUrl = uploadResult.file_url;
      fileName = file.name;
      fileSize = file.size;
      fileMimeType = file.type;
    }

    await sendMessageMutation.mutateAsync({
      messageText,
      fileUrl,
      fileName,
      fileSize,
      fileMimeType,
    });
  };

  const handleAddReaction = async (messageId: number, emoji: string) => {
    await addReactionMutation.mutateAsync({ messageId, emoji });
  };

  const handleRemoveReaction = async (messageId: number, emoji: string) => {
    // Find the reaction ID for this emoji from the current user
    const message = messages.find((m: APIChatMessage) => m.id === messageId);
    if (!message?.reactions) return;

    const reaction = message.reactions[emoji];
    const userReaction = reaction?.reactors.find(
      r => r.reactor_type === 'customer' && r.reactor_id === user!.id
    );

    if (userReaction) {
      await removeReactionMutation.mutateAsync({ messageId, reactionId: userReaction.reactor_id });
    }
  };

  const handleCreateConversation = () => {
    const subject = prompt('Enter a subject for your help request:');
    if (subject) {
      createConversationMutation.mutate(subject);
    }
  };

  const handleSearch = useCallback(async (query: string): Promise<SearchResult[]> => {
    if (!user?.id || !query.trim()) return [];
    try {
      const results = await enhancedChatService.searchMessages({
        customer_id: user.id,
        query,
        limit: 20,
      });
      return results.messages?.map((msg: APIChatMessage) => ({
        id: msg.id,
        message_text: msg.message_text,
        sender_type: msg.sender_type,
        sender_name: msg.sender_type === 'admin' ? 'Support Team' : msg.sender_type === 'business' ? 'Business' : 'You',
        created_at: msg.created_at,
        conversation_id: msg.conversation_id,
      })) || [];
    } catch (error) {
      console.error('Search failed:', error);
      return [];
    }
  }, [user?.id]);

  const handleSearchResultClick = useCallback((result: SearchResult) => {
    setSelectedConversationId(result.conversation_id);
    setShowMobileChat(true);
    setShowSearch(false);
    // TODO: Scroll to the specific message
  }, []);

  const handleQuickReply = useCallback((reply: QuickReply) => {
    if (selectedConversationId) {
      handleSendMessage(reply.message);
    }
  }, [selectedConversationId]);

  const handleConversationSelect = useCallback((conversationId: number) => {
    setSelectedConversationId(conversationId);
    setShowMobileChat(true);
  }, []);

  const handleBackToList = useCallback(() => {
    setShowMobileChat(false);
  }, []);

  // Get conversation title for header
  const getConversationTitle = () => {
    if (!selectedConversation) return 'Chat';
    if (selectedConversation.conversation_type === 'support' || selectedConversation.admin_id) {
      return 'Support Team';
    }
    return selectedConversation.business_name || 'Business';
  };

  const getConversationSubtitle = () => {
    if (!selectedConversation) return '';
    return selectedConversation.subject || selectedConversation.conversation_type || '';
  };

  // Convert API messages to ChatWindow format
  const chatMessages: ChatMessage[] = messages.map((msg: APIChatMessage) => ({
    id: msg.id,
    sender_type: msg.sender_type,
    sender_name: msg.sender_type === 'admin' ? 'Support Team' : msg.sender_type === 'business' ? 'Business' : 'You',
    message_text: msg.message_text,
    message_type: msg.message_type,
    file_url: msg.file_url,
    file_name: msg.file_name,
    file_size: msg.file_size,
    file_mime_type: msg.file_mime_type,
    thumbnail_url: msg.thumbnail_url,
    created_at: msg.created_at,
    is_deleted: msg.is_deleted,
    is_edited: msg.is_edited,
    reactions: msg.reactions,
  }));

  if (!user) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  // Calculate unread counts
  const totalUnread = allConversations.reduce((sum, conv) => sum + (conv.unread_count_customer || 0), 0);

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header - Desktop */}
      <div className="hidden md:flex bg-surface border-b px-6 py-4 justify-between items-center">
        <div className="flex items-center gap-3">
          <MessageCircle className="text-primary" size={32} />
          <div>
            <h1 className="text-2xl font-bold text-text">Messages</h1>
            <p className="text-sm text-text-muted">
              Chat with support and businesses
              {totalUnread > 0 && (
                <Badge variant="danger" size="sm" className="ml-2">{totalUnread} unread</Badge>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowSearch(!showSearch)}>
            <Search size={18} />
          </Button>
          <Button onClick={handleCreateConversation} disabled={createConversationMutation.isPending}>
            <Plus size={18} className="mr-2" />
            New Request
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <MessageSearch
          onSearch={handleSearch}
          onResultClick={handleSearchResultClick}
          onClose={() => setShowSearch(false)}
          placeholder="Search messages..."
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Conversations List - Desktop & Mobile (when chat not shown) */}
        <div className={`${showMobileChat ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 bg-surface md:border-r`}>
          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-2 border-b border-border bg-surface">
            <button
              onClick={() => setFilter('all')}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors ${
                filter === 'all' ? 'bg-primary text-white' : 'text-text-muted hover:bg-muted'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('support')}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-1 ${
                filter === 'support' ? 'bg-primary text-white' : 'text-text-muted hover:bg-muted'
              }`}
            >
              <HelpCircle size={14} />
              Support
            </button>
            <button
              onClick={() => setFilter('business')}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-1 ${
                filter === 'business' ? 'bg-primary text-white' : 'text-text-muted hover:bg-muted'
              }`}
            >
              <Store size={14} />
              Business
            </button>
          </div>

          {/* Mobile Header */}
          <div className="md:hidden flex items-center justify-between p-4 border-b border-border">
            <h1 className="text-lg font-bold text-text">Messages</h1>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowSearch(!showSearch)}>
                <Search size={18} />
              </Button>
              <Button size="sm" onClick={handleCreateConversation} disabled={createConversationMutation.isPending}>
                <Plus size={18} />
              </Button>
            </div>
          </div>

          <ConversationList
            conversations={conversations}
            currentUserType="customer"
            selectedConversationId={selectedConversationId || undefined}
            onSelectConversation={handleConversationSelect}
            isLoading={isLoadingConversations}
            emptyMessage={filter === 'all'
              ? "No messages yet. Click '+' to start a conversation."
              : filter === 'support'
              ? "No support conversations."
              : "No business conversations."}
            className="flex-1 overflow-y-auto"
          />
        </div>

        {/* Chat Window - Desktop & Mobile (when chat shown) */}
        <div className={`${showMobileChat ? 'flex' : 'hidden md:flex'} flex-col flex-1 bg-surface`}>
          {selectedConversationId ? (
            <>
              {/* Conversation Header */}
              <ConversationHeader
                title={getConversationTitle()}
                subtitle={getConversationSubtitle()}
                status={selectedConversation?.status}
                onBack={handleBackToList}
                onSearch={() => setShowSearch(true)}
                showBackButton={true}
                showSearchButton={true}
                showCallButtons={false}
                showMoreOptions={false}
              />

              {/* Chat Messages */}
              <div className="flex-1 overflow-hidden flex flex-col">
                <ChatWindow
                  messages={chatMessages}
                  currentUserType="customer"
                  currentUserId={user.id}
                  onSendMessage={handleSendMessage}
                  onAddReaction={handleAddReaction}
                  onRemoveReaction={handleRemoveReaction}
                  isLoading={isLoadingMessages}
                  placeholder="Type your message..."
                  className="flex-1"
                />

                {/* Typing Indicator */}
                {typingUsers.length > 0 && (
                  <TypingIndicator typingUsers={typingUsers} />
                )}

                {/* Quick Replies - Using Message Templates */}
                <QuickReplies
                  replies={quickReplies}
                  onSelect={handleQuickReply}
                  collapsible={true}
                  defaultExpanded={false}
                />
              </div>
            </>
          ) : (
            <div className="hidden md:flex flex-col justify-center items-center h-full text-text-muted">
              <MessageCircle size={64} className="mb-4 opacity-50" />
              <p className="text-lg">Select a conversation to start chatting</p>
              <p className="text-sm mt-2">Or create a new support request</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

