'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedChatService, ChatMessage as APIChatMessage, mediaService, browserNotificationService, websocketService } from '@mot/api-client';
import { ChatWindow, ConversationList, ChatMessage, Button, ConversationHeader, TypingIndicator, QuickReplies, MessageSearch, Badge } from '@mot/ui';
import type { TypingUser, QuickReply, SearchResult } from '@mot/ui';
import { Spinner } from '@mot/ui';
import { MessageCircle, Headphones, Search, User, Building2, Calendar, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '@mot/auth';

export default function SupportPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'support' | 'unassigned'>('all');
  const [showSearch, setShowSearch] = useState(false);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [showDetailsPanel, setShowDetailsPanel] = useState(false);

  // Fetch all support conversations
  const { data: conversationsData, isLoading: isLoadingConversations } = useQuery({
    queryKey: ['admin-support-conversations', filterType],
    queryFn: () => {
      const params: Record<string, unknown> = {};
      if (filterType === 'support') {
        params.conversation_type = 'support';
      }
      return enhancedChatService.listConversations(params);
    },
    enabled: !!user?.id,
  });

  const allConversations = conversationsData?.conversations || [];

  // Filter unassigned conversations
  const filteredConversations = useMemo(() => {
    if (filterType === 'unassigned') {
      return allConversations.filter(conv => !conv.admin_id);
    }
    return allConversations;
  }, [allConversations, filterType]);

  // Get selected conversation details
  const selectedConversation = useMemo(() =>
    allConversations.find(c => c.id === selectedConversationId),
    [allConversations, selectedConversationId]
  );

  // Fetch messages for selected conversation
  const { data: messagesData, isLoading: isLoadingMessages } = useQuery({
    queryKey: ['admin-support-messages', selectedConversationId],
    queryFn: () => enhancedChatService.listMessages(selectedConversationId!),
    enabled: !!selectedConversationId,
  });

  const messages = useMemo(() => messagesData?.messages || [], [messagesData?.messages]);

  // Fetch message templates for admin
  const { data: templatesData } = useQuery({
    queryKey: ['admin-message-templates'],
    queryFn: () => enhancedChatService.listMessageTemplates({
      user_type: 'admin',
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
      { id: 'greeting', title: 'Greeting', message: 'Hello! Thank you for contacting MOT Support. How can I help you today?' },
      { id: 'investigating', title: 'Investigating', message: 'Thank you for bringing this to our attention. I\'m looking into this issue now.' },
      { id: 'resolved', title: 'Resolved', message: 'Great news! This issue has been resolved. Please let me know if you need any further assistance.' },
      { id: 'escalated', title: 'Escalated', message: 'I\'ve escalated this to our specialized team who will follow up with you shortly.' },
      { id: 'closing', title: 'Closing', message: 'Is there anything else I can help you with? If not, I\'ll close this ticket.' },
    ];
  }, [templatesData?.templates]);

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
        sender_type: 'admin',
        sender_id: user!.id,
        message_type: fileUrl ? (fileMimeType?.startsWith('image/') ? 'image' : 'file') : 'text',
        file_url: fileUrl,
        file_name: fileName,
        file_size: fileSize,
        file_mime_type: fileMimeType,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-messages', selectedConversationId] });
      queryClient.invalidateQueries({ queryKey: ['admin-support-conversations'] });
    },
  });

  // Add reaction mutation
  const addReactionMutation = useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: number; emoji: string }) =>
      enhancedChatService.addReaction(messageId, emoji),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-messages', selectedConversationId] });
    },
  });

  // Remove reaction mutation
  const removeReactionMutation = useMutation({
    mutationFn: ({ messageId, reactionId }: { messageId: number; reactionId: number }) =>
      enhancedChatService.removeReaction(messageId, reactionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-messages', selectedConversationId] });
    },
  });

  // Assign conversation to self mutation
  const assignToSelfMutation = useMutation({
    mutationFn: (conversationId: number) =>
      enhancedChatService.updateConversation(conversationId, {
        admin_id: user!.id,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-conversations'] });
    },
  });

  // Mark messages as read when conversation is selected
  useEffect(() => {
    if (selectedConversationId && messages.length > 0) {
      const unreadMessageIds = messages
        .filter((msg: APIChatMessage) => !msg.is_read && msg.sender_type !== 'admin')
        .map((msg: APIChatMessage) => msg.id);

      if (unreadMessageIds.length > 0) {
        enhancedChatService.markMessagesAsRead({
          conversation_id: selectedConversationId,
          message_ids: unreadMessageIds,
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: ['admin-support-conversations'] });
        });
      }
    }
  }, [selectedConversationId, messages, queryClient]);

  const handleSendMessage = async (messageText: string, attachments?: File[]) => {
    if (!selectedConversationId) return;

    // Auto-assign conversation to self if not assigned
    const selectedConv = conversations.find(c => c.id === selectedConversationId);
    if (selectedConv && !selectedConv.admin_id) {
      await assignToSelfMutation.mutateAsync(selectedConversationId);
    }

    // Upload files if any
    let fileUrl, fileName, fileSize, fileMimeType;
    if (attachments && attachments.length > 0) {
      const file = attachments[0]; // Take first file
      const uploadResult = await mediaService.uploadFile({
        file,
        is_public: false,
        metadata: { entity_type: 'chat' },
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
      r => r.reactor_type === 'admin' && r.reactor_id === user!.id
    );

    if (userReaction) {
      await removeReactionMutation.mutateAsync({ messageId, reactionId: userReaction.reactor_id });
    }
  };

  // Request notification permission on mount
  useEffect(() => {
    if (browserNotificationService.isSupported()) {
      browserNotificationService.requestPermission();
    }
  }, []);

  // Listen for new messages and typing via WebSocket
  useEffect(() => {
    if (!user?.id) return;

    const handleNewMessage = (data: { conversation_id: number; sender_type: string; sender_id: number; sender_name?: string; message_text: string }) => {
      // Only show notification if message is not from current user and window is not focused
      if (data.sender_type !== 'admin' && data.sender_id !== user.id && !document.hasFocus()) {
        const senderName = data.sender_name || (data.sender_type === 'customer' ? 'Customer' : 'Business');
        browserNotificationService.showChatNotification(
          senderName,
          data.message_text,
          data.conversation_id,
          () => {
            setSelectedConversationId(data.conversation_id);
            setShowMobileChat(true);
          }
        );
      }

      // Invalidate queries to refresh messages
      queryClient.invalidateQueries({ queryKey: ['admin-support-conversations'] });
      if (data.conversation_id === selectedConversationId) {
        queryClient.invalidateQueries({ queryKey: ['admin-support-messages', selectedConversationId] });
      }
    };

    const handleTypingStart = (data: { conversation_id: number; user_id: number; user_name?: string; user_type: string }) => {
      if (data.conversation_id === selectedConversationId && data.user_type !== 'admin') {
        setTypingUsers(prev => {
          if (prev.some(u => u.id === data.user_id)) return prev;
          return [...prev, { id: data.user_id, name: data.user_name, type: data.user_type as 'customer' | 'business' }];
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

  // Convert API messages to ChatWindow format
  const chatMessages: ChatMessage[] = messages.map((msg: APIChatMessage) => ({
    id: msg.id,
    sender_type: msg.sender_type,
    sender_name: msg.sender_type === 'admin' ? 'You (Support)' : msg.sender_type === 'business' ? 'Business' : 'Customer',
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

  // Calculate stats
  const totalUnread = filteredConversations.reduce((sum, conv) => sum + conv.unread_count_admin, 0);
  const unassignedCount = allConversations.filter(c => !c.admin_id).length;

  // Search handler
  const handleSearch = useCallback(async (query: string): Promise<SearchResult[]> => {
    if (!query.trim()) return [];
    try {
      const results = await enhancedChatService.searchMessages({
        query,
        limit: 20,
      });
      return results.messages?.map((msg: APIChatMessage) => ({
        id: msg.id,
        message_text: msg.message_text,
        sender_type: msg.sender_type,
        sender_name: msg.sender_type === 'admin' ? 'Support' : msg.sender_type === 'customer' ? 'Customer' : 'Business',
        created_at: msg.created_at,
        conversation_id: msg.conversation_id,
      })) || [];
    } catch (error) {
      console.error('Search failed:', error);
      return [];
    }
  }, []);

  const handleSearchResultClick = useCallback((result: SearchResult) => {
    setSelectedConversationId(result.conversation_id);
    setShowMobileChat(true);
    setShowSearch(false);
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
    if (!selectedConversation) return 'Support Chat';
    if (selectedConversation.customer_id) {
      return selectedConversation.customer_name || 'Customer';
    }
    if (selectedConversation.business_id) {
      return selectedConversation.business_name || 'Business';
    }
    return 'Support Request';
  };

  const getConversationSubtitle = () => {
    if (!selectedConversation) return '';
    const parts = [];
    if (selectedConversation.conversation_type) {
      parts.push(selectedConversation.conversation_type.charAt(0).toUpperCase() + selectedConversation.conversation_type.slice(1));
    }
    if (selectedConversation.subject) {
      parts.push(selectedConversation.subject);
    }
    return parts.join(' - ') || 'General inquiry';
  };

  // Close conversation mutation
  const closeConversationMutation = useMutation({
    mutationFn: (conversationId: number) =>
      enhancedChatService.updateConversation(conversationId, { status: 'closed' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-conversations'] });
    },
  });

  const handleCloseConversation = () => {
    if (selectedConversationId && confirm('Are you sure you want to close this conversation?')) {
      closeConversationMutation.mutate(selectedConversationId);
    }
  };

  if (!user) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header - Desktop */}
      <div className="hidden md:flex bg-surface border-b px-6 py-4 justify-between items-center">
        <div className="flex items-center gap-3">
          <Headphones className="text-primary" size={32} />
          <div>
            <h1 className="text-2xl font-bold text-text">Support Center</h1>
            <p className="text-sm text-text-muted">
              Manage customer and business support requests
              {totalUnread > 0 && (
                <Badge variant="danger" size="sm" className="ml-2">{totalUnread} unread</Badge>
              )}
              {unassignedCount > 0 && (
                <Badge variant="warning" size="sm" className="ml-2">{unassignedCount} unassigned</Badge>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowSearch(!showSearch)}>
            <Search size={18} />
          </Button>
          {/* Filter Buttons */}
          <div className="flex gap-2">
            <Button
              variant={filterType === 'all' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setFilterType('all')}
            >
              All ({allConversations.length})
            </Button>
            <Button
              variant={filterType === 'support' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setFilterType('support')}
            >
              Support Only
            </Button>
            <Button
              variant={filterType === 'unassigned' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setFilterType('unassigned')}
            >
              <AlertCircle size={14} className="mr-1" />
              Unassigned ({unassignedCount})
            </Button>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <MessageSearch
          onSearch={handleSearch}
          onResultClick={handleSearchResultClick}
          onClose={() => setShowSearch(false)}
          placeholder="Search support messages..."
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Conversations List - Desktop & Mobile (when chat not shown) */}
        <div className={`${showMobileChat ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 bg-surface md:border-r`}>
          {/* Mobile Header */}
          <div className="md:hidden flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Headphones className="text-primary" size={24} />
              <h1 className="text-lg font-bold text-text">Support</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowSearch(!showSearch)}>
                <Search size={18} />
              </Button>
            </div>
          </div>

          {/* Mobile Filter Tabs */}
          <div className="md:hidden flex items-center gap-1 p-2 border-b border-border bg-surface">
            <button
              onClick={() => setFilterType('all')}
              className={`flex-1 py-2 px-2 text-xs font-medium rounded-lg transition-colors ${
                filterType === 'all' ? 'bg-primary text-white' : 'text-text-muted hover:bg-muted'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType('support')}
              className={`flex-1 py-2 px-2 text-xs font-medium rounded-lg transition-colors ${
                filterType === 'support' ? 'bg-primary text-white' : 'text-text-muted hover:bg-muted'
              }`}
            >
              Support
            </button>
            <button
              onClick={() => setFilterType('unassigned')}
              className={`flex-1 py-2 px-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1 ${
                filterType === 'unassigned' ? 'bg-primary text-white' : 'text-text-muted hover:bg-muted'
              }`}
            >
              <AlertCircle size={12} />
              Unassigned
            </button>
          </div>

          <ConversationList
            conversations={filteredConversations}
            currentUserType="admin"
            selectedConversationId={selectedConversationId || undefined}
            onSelectConversation={handleConversationSelect}
            isLoading={isLoadingConversations}
            emptyMessage={filterType === 'unassigned' ? "No unassigned requests" : "No support requests"}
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
                onClose={handleCloseConversation}
                showBackButton={true}
                showSearchButton={true}
                showCallButtons={false}
                showCloseButton={selectedConversation?.status === 'active'}
                showMoreOptions={false}
              />

              {/* Conversation Info Banner */}
              {selectedConversation && !selectedConversation.admin_id && (
                <div className="flex items-center justify-between px-4 py-2 bg-amber-50 border-b border-amber-200">
                  <div className="flex items-center gap-2 text-amber-700">
                    <AlertCircle size={16} />
                    <span className="text-sm font-medium">This conversation is not assigned</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => assignToSelfMutation.mutate(selectedConversationId)}
                    disabled={assignToSelfMutation.isPending}
                  >
                    Assign to me
                  </Button>
                </div>
              )}

              {/* Chat Messages */}
              <div className="flex-1 overflow-hidden flex flex-col">
                <ChatWindow
                  messages={chatMessages}
                  currentUserType="admin"
                  currentUserId={user.id}
                  onSendMessage={handleSendMessage}
                  onAddReaction={handleAddReaction}
                  onRemoveReaction={handleRemoveReaction}
                  isLoading={isLoadingMessages}
                  placeholder="Type your response..."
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
              <p className="text-lg">Select a conversation to provide support</p>
              <p className="text-sm mt-2">
                {unassignedCount > 0 ? (
                  <span className="text-amber-600">You have {unassignedCount} unassigned request{unassignedCount > 1 ? 's' : ''}</span>
                ) : (
                  'All requests are currently assigned'
                )}
              </p>
            </div>
          )}
        </div>

        {/* Conversation Details Panel - Desktop only */}
        {selectedConversation && showDetailsPanel && (
          <div className="hidden lg:block w-80 bg-surface border-l overflow-y-auto">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-text">Conversation Details</h3>
            </div>
            <div className="p-4 space-y-4">
              {/* Customer/Business Info */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-text-muted">Contact</h4>
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  {selectedConversation.customer_id ? (
                    <>
                      <User size={20} className="text-primary" />
                      <div>
                        <p className="font-medium text-text">{selectedConversation.customer_name || 'Customer'}</p>
                        <p className="text-xs text-text-muted">Customer</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <Building2 size={20} className="text-primary" />
                      <div>
                        <p className="font-medium text-text">{selectedConversation.business_name || 'Business'}</p>
                        <p className="text-xs text-text-muted">Business</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Status */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-text-muted">Status</h4>
                <div className="flex items-center gap-2">
                  {selectedConversation.status === 'active' ? (
                    <CheckCircle size={16} className="text-green-500" />
                  ) : (
                    <XCircle size={16} className="text-gray-400" />
                  )}
                  <span className="text-sm capitalize">{selectedConversation.status}</span>
                </div>
              </div>

              {/* Created Date */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-text-muted">Created</h4>
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-text-muted" />
                  <span className="text-sm">
                    {new Date(selectedConversation.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-4 border-t border-border">
                <h4 className="text-sm font-medium text-text-muted">Actions</h4>
                {!selectedConversation.admin_id && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => assignToSelfMutation.mutate(selectedConversationId!)}
                    disabled={assignToSelfMutation.isPending}
                  >
                    Assign to me
                  </Button>
                )}
                {selectedConversation.status === 'active' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={handleCloseConversation}
                  >
                    Close conversation
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

