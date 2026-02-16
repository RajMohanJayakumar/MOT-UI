'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/responsive';

export interface ImageCarouselProps {
  images: string[];
  alt?: string;
  aspectRatio?: 'video' | 'square' | '4/3' | '3/2';
  showDots?: boolean;
  showArrows?: boolean;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  className?: string;
  onImageClick?: (_index: number) => void;
}

/**
 * ImageCarousel - Responsive image carousel component
 * 
 * Features:
 * - Touch-friendly swipe gestures
 * - Navigation arrows
 * - Dot indicators
 * - Auto-play support
 * - Responsive aspect ratios
 */
export function ImageCarousel({
  images,
  alt = 'Image',
  aspectRatio = 'video',
  showDots = true,
  showArrows = true,
  autoPlay = false,
  autoPlayInterval = 3000,
  className,
  onImageClick,
}: ImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Auto-play effect
  React.useEffect(() => {
    if (!autoPlay || images.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [autoPlay, autoPlayInterval, images.length]);

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const goToIndex = (index: number) => {
    setCurrentIndex(index);
  };

  // Touch handlers for swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      goToNext();
    } else if (isRightSwipe) {
      goToPrevious();
    }
  };

  const handleImageClick = () => {
    onImageClick?.(currentIndex);
  };

  const aspectRatioClass = {
    video: 'aspect-video',
    square: 'aspect-square',
    '4/3': 'aspect-[4/3]',
    '3/2': 'aspect-[3/2]',
  }[aspectRatio];

  // If no images, show placeholder
  if (!images || images.length === 0) {
    return (
      <div className={cn('relative overflow-hidden bg-gray-100', aspectRatioClass, className)}>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-gray-400 text-sm">No image</span>
        </div>
      </div>
    );
  }

  // If single image, show without carousel controls
  if (images.length === 1) {
    return (
      <div className={cn('relative overflow-hidden bg-gray-100', aspectRatioClass, className)}>
        <img
          src={images[0]}
          alt={alt}
          className={cn(
            'w-full h-full object-cover',
            onImageClick && 'cursor-pointer'
          )}
          onClick={handleImageClick}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={cn('relative overflow-hidden bg-gray-100 group', aspectRatioClass, className)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Images */}
      <div
        className="flex transition-transform duration-300 ease-out h-full"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {images.map((image, index) => (
          <img
            key={index}
            src={image}
            alt={`${alt} ${index + 1}`}
            className={cn(
              'w-full h-full object-cover flex-shrink-0',
              onImageClick && 'cursor-pointer'
            )}
            onClick={handleImageClick}
            loading={index === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>

      {/* Navigation Arrows */}
      {showArrows && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation();
              goToPrevious();
            }}
            className={cn(
              'absolute left-2 top-1/2 -translate-y-1/2 p-1.5 md:p-2',
              'bg-black/50 hover:bg-black/70 text-white rounded-full',
              'transition-all opacity-0 group-hover:opacity-100',
              'touch-manipulation'
            )}
            aria-label="Previous image"
          >
            <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              goToNext();
            }}
            className={cn(
              'absolute right-2 top-1/2 -translate-y-1/2 p-1.5 md:p-2',
              'bg-black/50 hover:bg-black/70 text-white rounded-full',
              'transition-all opacity-0 group-hover:opacity-100',
              'touch-manipulation'
            )}
            aria-label="Next image"
          >
            <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
          </button>
        </>
      )}

      {/* Dot Indicators */}
      {showDots && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 md:gap-2">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={(e) => {
                e.stopPropagation();
                goToIndex(index);
              }}
              className={cn(
                'w-1.5 h-1.5 md:w-2 md:h-2 rounded-full transition-all touch-manipulation',
                index === currentIndex
                  ? 'bg-white w-4 md:w-6'
                  : 'bg-white/60 hover:bg-white/80'
              )}
              aria-label={`Go to image ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Image Counter Badge */}
      {images.length > 1 && (
        <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 text-white text-xs rounded-full">
          {currentIndex + 1}/{images.length}
        </div>
      )}
    </div>
  );
}

