'use client';

import { useState, useRef, useEffect } from 'react';
import { Smile } from 'lucide-react';

interface EmojiPickerProps {
  value: string;
	  onChange: (_emoji: string) => void;
  placeholder?: string;
  compact?: boolean; // New prop for compact button mode
}

// Emoji with searchable keywords
interface EmojiWithKeywords {
  emoji: string;
  keywords: string[];
}

// Emoji can be an object with keywords or a raw string
type EmojiData = EmojiWithKeywords | string;

// Common emoji categories with searchable keywords
const EMOJI_CATEGORIES: Record<string, EmojiData[]> = {
  'Food & Drink': [
    { emoji: '🍕', keywords: ['pizza', 'food', 'italian', 'cheese'] },
    { emoji: '🍔', keywords: ['burger', 'hamburger', 'food', 'fast food'] },
    { emoji: '🍟', keywords: ['fries', 'french fries', 'food', 'fast food', 'potato'] },
    { emoji: '🌭', keywords: ['hot dog', 'food', 'fast food', 'sausage'] },
    { emoji: '🍿', keywords: ['popcorn', 'snack', 'movie', 'food'] },
    { emoji: '🧂', keywords: ['salt', 'seasoning', 'food'] },
    { emoji: '🥓', keywords: ['bacon', 'food', 'breakfast', 'meat'] },
    { emoji: '🥚', keywords: ['egg', 'food', 'breakfast'] },
    { emoji: '🍳', keywords: ['cooking', 'egg', 'food', 'breakfast', 'fried'] },
    { emoji: '🧇', keywords: ['waffle', 'food', 'breakfast'] },
    { emoji: '🥞', keywords: ['pancakes', 'food', 'breakfast'] },
    { emoji: '🧈', keywords: ['butter', 'food', 'dairy'] },
    { emoji: '🍞', keywords: ['bread', 'food', 'bakery'] },
    { emoji: '🥐', keywords: ['croissant', 'food', 'bakery', 'french'] },
    { emoji: '🥨', keywords: ['pretzel', 'food', 'snack'] },
    { emoji: '🥯', keywords: ['bagel', 'food', 'breakfast', 'bakery'] },
    { emoji: '🥖', keywords: ['baguette', 'bread', 'food', 'french'] },
    { emoji: '🫓', keywords: ['flatbread', 'bread', 'food'] },
    { emoji: '🥪', keywords: ['sandwich', 'food', 'lunch'] },
    { emoji: '🌮', keywords: ['taco', 'food', 'mexican'] },
    { emoji: '🌯', keywords: ['burrito', 'food', 'mexican', 'wrap'] },
    { emoji: '🫔', keywords: ['tamale', 'food', 'mexican'] },
    { emoji: '🥙', keywords: ['stuffed flatbread', 'food', 'pita', 'kebab'] },
    { emoji: '🧆', keywords: ['falafel', 'food', 'middle eastern'] },
    { emoji: '🍖', keywords: ['meat', 'food', 'bone'] },
    { emoji: '🍗', keywords: ['chicken', 'poultry', 'food', 'drumstick'] },
    { emoji: '🥩', keywords: ['steak', 'meat', 'food', 'beef'] },
    { emoji: '🍠', keywords: ['sweet potato', 'food', 'vegetable'] },
    { emoji: '🥟', keywords: ['dumpling', 'food', 'asian'] },
    { emoji: '🥠', keywords: ['fortune cookie', 'food', 'dessert', 'chinese'] },
    { emoji: '🥡', keywords: ['takeout', 'food', 'chinese', 'box'] },
    { emoji: '🍱', keywords: ['bento', 'food', 'japanese', 'lunch'] },
    { emoji: '🍘', keywords: ['rice cracker', 'food', 'japanese', 'snack'] },
    { emoji: '🍙', keywords: ['rice ball', 'food', 'japanese', 'onigiri'] },
    { emoji: '🍚', keywords: ['rice', 'food', 'asian'] },
    { emoji: '🍛', keywords: ['curry', 'food', 'indian', 'asian'] },
    { emoji: '🍜', keywords: ['ramen', 'noodles', 'food', 'japanese', 'soup'] },
    { emoji: '🍝', keywords: ['pasta', 'spaghetti', 'food', 'italian'] },
    { emoji: '🍢', keywords: ['oden', 'food', 'japanese', 'skewer'] },
    { emoji: '🍣', keywords: ['sushi', 'food', 'japanese', 'fish'] },
    { emoji: '🍤', keywords: ['shrimp', 'food', 'seafood', 'fried'] },
    { emoji: '🍥', keywords: ['fish cake', 'food', 'japanese'] },
    { emoji: '🥮', keywords: ['moon cake', 'food', 'chinese', 'dessert'] },
    { emoji: '🍡', keywords: ['dango', 'food', 'japanese', 'dessert', 'sweet'] },
    { emoji: '🥧', keywords: ['pie', 'food', 'dessert', 'bakery'] },
    { emoji: '🧁', keywords: ['cupcake', 'food', 'dessert', 'bakery', 'sweet'] },
    { emoji: '🍰', keywords: ['cake', 'food', 'dessert', 'sweet', 'bakery'] },
    { emoji: '🎂', keywords: ['birthday cake', 'cake', 'food', 'dessert', 'celebration'] },
    { emoji: '🍮', keywords: ['custard', 'pudding', 'food', 'dessert'] },
    { emoji: '🍭', keywords: ['lollipop', 'candy', 'food', 'sweet'] },
    { emoji: '🍬', keywords: ['candy', 'food', 'sweet'] },
    { emoji: '🍫', keywords: ['chocolate', 'food', 'sweet', 'dessert'] },
    { emoji: '🍩', keywords: ['donut', 'doughnut', 'food', 'dessert', 'sweet'] },
    { emoji: '🍪', keywords: ['cookie', 'food', 'dessert', 'sweet', 'bakery'] },
    { emoji: '🌰', keywords: ['chestnut', 'food', 'nut'] },
    { emoji: '🥜', keywords: ['peanuts', 'food', 'nut', 'snack'] },
    { emoji: '🍯', keywords: ['honey', 'food', 'sweet'] },
    { emoji: '🥛', keywords: ['milk', 'drink', 'dairy', 'beverage'] },
    { emoji: '🍼', keywords: ['baby bottle', 'milk', 'drink'] },
    { emoji: '☕', keywords: ['coffee', 'drink', 'beverage', 'hot', 'cafe'] },
    { emoji: '🫖', keywords: ['teapot', 'tea', 'drink', 'beverage'] },
    { emoji: '🍵', keywords: ['tea', 'drink', 'beverage', 'hot', 'green tea'] },
    { emoji: '🍶', keywords: ['sake', 'drink', 'japanese', 'alcohol'] },
    { emoji: '🍾', keywords: ['champagne', 'drink', 'alcohol', 'celebration'] },
    { emoji: '🍷', keywords: ['wine', 'drink', 'alcohol', 'red wine'] },
    { emoji: '🍸', keywords: ['cocktail', 'drink', 'alcohol', 'martini'] },
    { emoji: '🍹', keywords: ['tropical drink', 'cocktail', 'drink', 'alcohol'] },
    { emoji: '🍺', keywords: ['beer', 'drink', 'alcohol'] },
    { emoji: '🍻', keywords: ['beers', 'drink', 'alcohol', 'cheers'] },
    { emoji: '🥂', keywords: ['champagne glasses', 'drink', 'celebration', 'cheers'] },
    { emoji: '🥃', keywords: ['whiskey', 'drink', 'alcohol', 'tumbler'] },
    { emoji: '🥤', keywords: ['cup with straw', 'drink', 'beverage', 'soda'] },
    { emoji: '🧋', keywords: ['bubble tea', 'drink', 'boba', 'tea'] },
    { emoji: '🧃', keywords: ['juice box', 'drink', 'beverage'] },
    { emoji: '🧉', keywords: ['mate', 'drink', 'beverage', 'tea'] },
    { emoji: '🧊', keywords: ['ice', 'cold', 'drink'] },
  ],
  'Activities': [
    '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱',
    '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳',
    '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷',
    '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️', '🤼', '🤸', '🤺',
    '⛹️', '🤾', '🏌️', '🏇', '🧘', '🏊', '🤽', '🚣', '🧗', '🚴',
    '🚵', '🤹', '🎪', '🎭', '🩰', '🎨', '🎬', '🎤', '🎧', '🎼',
    '🎹', '🥁', '🪘', '🎷', '🎺', '🪗', '🎸', '🪕', '🎻', '🎲',
    '♟️', '🎯', '🎳', '🎮', '🎰', '🧩',
  ],
  'Services': [
    '✂️', '💇', '💆', '💅', '🧖', '🧘', '🏋️', '🤸', '🧗', '🚴',
    '🏊', '🧑‍⚕️', '🩺', '💊', '🩹', '🩼', '🦽', '🦼', '🧑‍🔧', '🔧',
    '🔨', '⚒️', '🛠️', '⛏️', '🪛', '🪚', '🔩', '⚙️', '🪤', '🧰',
    '🧲', '🪜', '🧑‍🏫', '📚', '📖', '📝', '✏️', '✒️', '🖊️', '🖋️',
    '🖍️', '📌', '📍', '✂️', '🗂️', '📁', '📂', '🗃️', '📋', '📊',
  ],
  'Objects': [
    '⌚', '📱', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️',
    '💾', '💿', '📀', '📼', '📷', '📸', '📹', '🎥', '📽️', '🎞️',
    '📞', '☎️', '📟', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭',
    '⏱️', '⏲️', '⏰', '🕰️', '⌛', '⏳', '📡', '🔋', '🔌', '💡',
    '🔦', '🕯️', '🪔', '🧯', '🛢️', '💸', '💵', '💴', '💶', '💷',
    '🪙', '💰', '💳', '🧾', '💎', '⚖️', '🪜', '🧰', '🪛', '🔧',
  ],
  'Symbols': [
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔',
    '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️',
    '✝️', '☪️', '🕉️', '☸️', '✡️', '🔯', '🕎', '☯️', '☦️', '🛐',
    '⛎', '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐',
    '♑', '♒', '♓', '🆔', '⚛️', '🉑', '☢️', '☣️', '📴', '📳',
    '🈶', '🈚', '🈸', '🈺', '🈷️', '✴️', '🆚', '💮', '🉐', '㊙️',
    '㊗️', '🈴', '🈵', '🈹', '🈲', '🅰️', '🅱️', '🆎', '🆑', '🅾️',
    '🆘', '❌', '⭕', '🛑', '⛔', '📛', '🚫', '💯', '💢', '♨️',
    '🚷', '🚯', '🚳', '🚱', '🔞', '📵', '🚭', '❗', '❕', '❓',
    '❔', '‼️', '⁉️', '🔅', '🔆', '〽️', '⚠️', '🚸', '🔱', '⚜️',
    '🔰', '♻️', '✅', '🈯', '💹', '❇️', '✳️', '❎', '🌐', '💠',
  ],
};

export function EmojiPicker({ value, onChange, placeholder: _placeholder = 'Select emoji', compact = false }: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleEmojiSelect = (emoji: string) => {
    onChange(emoji);
    setIsOpen(false);
    setSearchTerm('');
  };

  // Filter emojis based on search
  const filteredCategories = searchTerm
    ? Object.entries(EMOJI_CATEGORIES).reduce((acc, [category, emojis]) => {
        const filtered = emojis.filter((emojiData) => {
          // Check if it's the new format with keywords
          if (typeof emojiData === 'object' && 'keywords' in emojiData) {
            const searchLower = searchTerm.toLowerCase();
            return emojiData.keywords.some(keyword => keyword.toLowerCase().includes(searchLower)) ||
                   emojiData.emoji.includes(searchTerm);
          }
          // Fallback for old format (plain emoji strings)
          return emojiData.includes(searchTerm);
        });
        if (filtered.length > 0) {
          acc[category] = filtered;
        }
        return acc;
      }, {} as Record<string, EmojiData[]>)
    : EMOJI_CATEGORIES;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Input Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`${
          compact
            ? 'w-14 h-[42px] px-2'
            : 'w-full px-4 py-2'
        } bg-input-bg/50 border border-border rounded-lg text-text focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-center hover:bg-input-bg transition-colors`}
      >
        {value ? (
          <span className="text-2xl">{value}</span>
        ) : (
          <Smile className="w-5 h-5 text-text-muted" />
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className={`absolute z-[9999] mt-2 ${compact ? 'w-96 left-0' : 'w-full'} bg-surface border border-border rounded-lg shadow-2xl overflow-hidden`}>
          {/* Search */}
          <div className="p-3 border-b border-border bg-surface">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search emoji..."
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>

          {/* Emoji Grid */}
          <div className="max-h-80 overflow-y-auto p-3 bg-surface">
            {Object.entries(filteredCategories).map(([category, emojis]) => (
              <div key={category} className="mb-4 last:mb-0">
                <h4 className="text-xs font-semibold text-text-muted mb-2 px-1">
                  {category}
                </h4>
                <div className="grid grid-cols-8 gap-1">
                  {emojis.map((emojiData, index) => {
                    // Handle both new format (with keywords) and old format (plain strings)
                    const emoji = typeof emojiData === 'object' && 'emoji' in emojiData
                      ? emojiData.emoji
                      : emojiData;
                    const title = typeof emojiData === 'object' && 'keywords' in emojiData
                      ? emojiData.keywords.join(', ')
                      : emoji;

                    return (
                      <button
                        key={`${emoji}-${index}`}
                        type="button"
                        onClick={() => handleEmojiSelect(emoji)}
                        className="w-10 h-10 flex items-center justify-center text-2xl hover:bg-input-bg rounded-lg transition-colors"
                        title={title}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {Object.keys(filteredCategories).length === 0 && (
              <div className="text-center py-8 text-text-muted text-sm">
                No emojis found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

