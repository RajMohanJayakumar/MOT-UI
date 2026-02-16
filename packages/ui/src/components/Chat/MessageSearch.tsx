'use client';

import React, { useState, useCallback } from 'react';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';
import { Input } from '../Input';
import { Button } from '../Button';
import { Spinner } from '../Spinner';

export interface SearchResult {
  id: number;
  message_text: string;
  sender_type: 'business' | 'customer' | 'admin';
  sender_name?: string;
  created_at: string;
  conversation_id: number;
}

export interface MessageSearchProps {
  onSearch: (query: string) => Promise<SearchResult[]>;
  onResultClick?: (result: SearchResult) => void;
  onClose?: () => void;
  placeholder?: string;
  className?: string;
}

export const MessageSearch: React.FC<MessageSearchProps> = ({
  onSearch,
  onResultClick,
  onClose,
  placeholder = 'Search messages...',
  className = '',
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    try {
      const searchResults = await onSearch(query);
      setResults(searchResults);
      setCurrentIndex(0);
      setHasSearched(true);
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, [query, onSearch]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    } else if (e.key === 'Escape' && onClose) {
      onClose();
    }
  };

  const navigateResults = (direction: 'up' | 'down') => {
    if (results.length === 0) return;
    let newIndex = currentIndex;
    if (direction === 'up') {
      newIndex = currentIndex > 0 ? currentIndex - 1 : results.length - 1;
    } else {
      newIndex = currentIndex < results.length - 1 ? currentIndex + 1 : 0;
    }
    setCurrentIndex(newIndex);
    if (onResultClick) {
      onResultClick(results[newIndex]);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const highlightMatch = (text: string) => {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? <mark key={i} className="bg-yellow-200 rounded px-0.5">{part}</mark> : part
    );
  };

  return (
    <div className={`bg-white border-b p-3 ${className}`}>
      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="pl-10 pr-4"
            autoFocus
          />
        </div>
        {isLoading ? (
          <Spinner size="sm" />
        ) : (
          <>
            {results.length > 0 && (
              <span className="text-sm text-gray-500 whitespace-nowrap">
                {currentIndex + 1} / {results.length}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={() => navigateResults('up')} disabled={results.length === 0}>
              <ChevronUp size={18} />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigateResults('down')} disabled={results.length === 0}>
              <ChevronDown size={18} />
            </Button>
          </>
        )}
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X size={18} />
          </Button>
        )}
      </div>

      {hasSearched && results.length === 0 && !isLoading && (
        <p className="text-sm text-gray-500 mt-2 text-center">No messages found for "{query}"</p>
      )}

      {results.length > 0 && (
        <div className="mt-2 max-h-48 overflow-y-auto border rounded-lg divide-y">
          {results.map((result, index) => (
            <button
              key={result.id}
              onClick={() => { setCurrentIndex(index); onResultClick?.(result); }}
              className={`w-full text-left p-2 hover:bg-gray-50 transition-colors ${index === currentIndex ? 'bg-blue-50' : ''}`}
            >
              <div className="flex justify-between items-start text-xs text-gray-500 mb-1">
                <span className="font-medium capitalize">{result.sender_name || result.sender_type}</span>
                <span>{formatDate(result.created_at)}</span>
              </div>
              <p className="text-sm text-gray-700 truncate">{highlightMatch(result.message_text)}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

