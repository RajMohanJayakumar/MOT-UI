'use client';

import React from 'react';

export interface TypingUser {
  id: number;
  name?: string;
  type: 'business' | 'customer' | 'admin';
}

export interface TypingIndicatorProps {
  typingUsers: TypingUser[];
  className?: string;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  typingUsers,
  className = '',
}) => {
  if (typingUsers.length === 0) return null;

  const getTypingText = () => {
    if (typingUsers.length === 1) {
      const user = typingUsers[0];
      const name = user.name || (user.type === 'admin' ? 'Support' : user.type === 'business' ? 'Business' : 'Customer');
      return `${name} is typing`;
    }
    if (typingUsers.length === 2) {
      const names = typingUsers.map(u => u.name || u.type).join(' and ');
      return `${names} are typing`;
    }
    return `${typingUsers.length} people are typing`;
  };

  return (
    <div className={`flex items-center gap-2 px-4 py-2 text-sm text-gray-500 ${className}`}>
      <div className="flex gap-1">
        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <span>{getTypingText()}</span>
    </div>
  );
};

