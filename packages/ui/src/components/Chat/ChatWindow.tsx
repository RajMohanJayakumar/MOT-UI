'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, X, FileText, Image as ImageIcon, Download, Smile, Mic } from 'lucide-react';
import { Button } from '../Button';
import { Input } from '../Input';
import { Spinner } from '../Spinner';
import { VoiceRecorder } from './VoiceRecorder';

export interface ChatReaction {
  emoji: string;
  count: number;
  reactors: Array<{
    reactor_type: 'business' | 'customer' | 'admin';
    reactor_id: number;
  }>;
}

export interface ChatMessage {
  id: number;
  sender_type: 'business' | 'customer' | 'admin';
  sender_name?: string;
  message_text: string;
  message_type?: 'text' | 'image' | 'file' | 'system';
  file_url?: string;
  file_name?: string;
  file_size?: number;
  file_mime_type?: string;
  thumbnail_url?: string;
  created_at: string;
  is_deleted: boolean;
  is_edited?: boolean;
  reactions?: Record<string, ChatReaction>;
}

export interface ChatWindowProps {
  messages: ChatMessage[];
  currentUserType: 'business' | 'customer' | 'admin';
  currentUserId: number;
	  onSendMessage: (_message: string, _attachments?: File[]) => Promise<void>;
	  onTyping?: (_isTyping: boolean) => void;
	  onAddReaction?: (_messageId: number, _emoji: string) => Promise<void>;
	  onRemoveReaction?: (_messageId: number, _emoji: string) => Promise<void>;
  isLoading?: boolean;
  placeholder?: string;
  className?: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  currentUserType,
  currentUserId,
  onSendMessage,
  onTyping,
  onAddReaction,
  onRemoveReaction,
  isLoading = false,
  placeholder = 'Type a message...',
  className = '',
}) => {
  const [messageText, setMessageText] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState<number | null>(null);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const commonEmojis = ['👍', '❤️', '😊', '😂', '🎉', '👏', '🔥', '✅'];

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleTyping = (text: string) => {
    setMessageText(text);
    
    if (onTyping) {
      onTyping(true);
      
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set new timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        onTyping(false);
      }, 1000);
    }
  };

  const handleSend = async () => {
    if (!messageText.trim() && attachments.length === 0) return;
    
    setIsSending(true);
    try {
      await onSendMessage(messageText, attachments);
      setMessageText('');
      setAttachments([]);
      if (onTyping) onTyping(false);
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments(Array.from(e.target.files));
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const getSenderColor = (senderType: string) => {
    switch (senderType) {
      case 'admin':
        return 'bg-purple-100 text-purple-900';
      case 'business':
        return 'bg-blue-100 text-blue-900';
      case 'customer':
        return 'bg-green-100 text-green-900';
      default:
        return 'bg-gray-100 text-gray-900';
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const isImageFile = (mimeType?: string) => {
    return mimeType?.startsWith('image/');
  };

  const isAudioFile = (mimeType?: string) => {
    return mimeType?.startsWith('audio/');
  };

  const getFileIcon = (mimeType?: string) => {
    if (isImageFile(mimeType)) return <ImageIcon size={20} />;
    if (isAudioFile(mimeType)) return <Mic size={20} />;
    return <FileText size={20} />;
  };

  const handleReaction = async (messageId: number, emoji: string) => {
    const message = messages.find(m => m.id === messageId);
    if (!message || !message.reactions) return;

    const reaction = message.reactions[emoji];
    const hasReacted = reaction?.reactors.some(
      r => r.reactor_type === currentUserType && r.reactor_id === currentUserId
    );

    try {
      if (hasReacted && onRemoveReaction) {
        await onRemoveReaction(messageId, emoji);
      } else if (!hasReacted && onAddReaction) {
        await onAddReaction(messageId, emoji);
      }
    } catch (error) {
      console.error('Failed to handle reaction:', error);
    }
    setShowEmojiPicker(null);
  };

  const handleVoiceRecordingComplete = async (audioBlob: Blob, duration: number) => {
    try {
      setIsSending(true);
      // Convert blob to File
      const audioFile = new File([audioBlob], `voice-${Date.now()}.webm`, {
        type: 'audio/webm',
      });
      await onSendMessage(`🎤 Voice message (${Math.floor(duration)}s)`, [audioFile]);
      setShowVoiceRecorder(false);
    } catch (error) {
      console.error('Failed to send voice message:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Spinner size="lg" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex justify-center items-center h-full text-gray-500">
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.sender_type === currentUserType;
            
            return (
              <div
                key={message.id}
                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[70%] ${isOwnMessage ? 'items-end' : 'items-start'} flex flex-col`}>
                  {!isOwnMessage && message.sender_name && (
                    <span className={`text-xs font-medium mb-1 px-2 py-1 rounded ${getSenderColor(message.sender_type)}`}>
                      {message.sender_name} ({message.sender_type})
                    </span>
                  )}
                  <div
                    className={`rounded-lg px-4 py-2 ${
                      isOwnMessage
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-900'
                    }`}
                  >
                    {message.is_deleted ? (
                      <em className="text-gray-500">This message was deleted</em>
                    ) : (
                      <>
                        {/* File Attachment */}
                        {message.file_url && (
                          <div className="mb-2">
                            {isImageFile(message.file_mime_type) ? (
                              // Image preview
                              <a href={message.file_url} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={message.thumbnail_url || message.file_url}
                                  alt={message.file_name || 'Image'}
                                  className="max-w-xs rounded cursor-pointer hover:opacity-90 transition-opacity"
                                />
                              </a>
                            ) : isAudioFile(message.file_mime_type) ? (
                              // Audio player for voice messages
                              <div className="max-w-xs">
                                <audio src={message.file_url} controls className="w-full" />
                              </div>
                            ) : (
                              // File download button
                              <a
                                href={message.file_url}
                                download={message.file_name}
                                className={`flex items-center gap-2 p-2 rounded ${
                                  isOwnMessage ? 'bg-blue-700' : 'bg-gray-300'
                                } hover:opacity-90 transition-opacity`}
                              >
                                {getFileIcon(message.file_mime_type)}
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium truncate">
                                    {message.file_name || 'File'}
                                  </div>
                                  {message.file_size && (
                                    <div className="text-xs opacity-75">
                                      {formatFileSize(message.file_size)}
                                    </div>
                                  )}
                                </div>
                                <Download size={16} />
                              </a>
                            )}
                          </div>
                        )}

                        {/* Message Text */}
                        {message.message_text && (
                          <p className="whitespace-pre-wrap break-words">{message.message_text}</p>
                        )}

                        {/* Edited indicator */}
                        {message.is_edited && (
                          <span className="text-xs opacity-75 italic mt-1 block">
                            (edited)
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Reactions */}
                  {message.reactions && Object.keys(message.reactions).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.entries(message.reactions).map(([emoji, reaction]) => {
                        const hasReacted = reaction.reactors.some(
                          r => r.reactor_type === currentUserType && r.reactor_id === currentUserId
                        );
                        return (
                          <button
                            key={emoji}
                            onClick={() => handleReaction(message.id, emoji)}
                            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-colors ${
                              hasReacted
                                ? 'bg-blue-100 border border-blue-500'
                                : 'bg-gray-100 border border-gray-300 hover:bg-gray-200'
                            }`}
                          >
                            <span>{emoji}</span>
                            <span className="font-medium">{reaction.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Emoji Picker Button */}
                  {onAddReaction && (
                    <div className="relative mt-1">
                      <button
                        onClick={() => setShowEmojiPicker(showEmojiPicker === message.id ? null : message.id)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <Smile size={16} />
                      </button>

                      {/* Emoji Picker Dropdown */}
                      {showEmojiPicker === message.id && (
                        <div className="absolute bottom-full left-0 mb-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 flex gap-1 z-10">
                          {commonEmojis.map(emoji => (
                            <button
                              key={emoji}
                              onClick={() => handleReaction(message.id, emoji)}
                              className="hover:bg-gray-100 rounded p-1 transition-colors text-lg"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t p-4 bg-white">
        {/* Voice Recorder */}
        {showVoiceRecorder ? (
          <VoiceRecorder
            onRecordingComplete={handleVoiceRecordingComplete}
            onCancel={() => setShowVoiceRecorder(false)}
          />
        ) : (
          <>
            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {attachments.map((file, index) => (
                  <div key={index} className="flex items-center gap-2 bg-gray-100 px-3 py-1 rounded">
                    <span className="text-sm">{file.name}</span>
                    <button onClick={() => removeAttachment(index)} className="text-gray-500 hover:text-gray-700">
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileSelect}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSending}
              >
                <Paperclip size={18} />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowVoiceRecorder(true)}
                disabled={isSending}
              >
                <Mic size={18} />
              </Button>
              <Input
                value={messageText}
                onChange={(e) => handleTyping(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={placeholder}
                disabled={isSending}
                className="flex-1"
              />
              <Button onClick={handleSend} disabled={isSending || (!messageText.trim() && attachments.length === 0)}>
                {isSending ? <Spinner size="sm" /> : <Send size={18} />}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

