'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, MapPin, Clock, Heart, ArrowRight } from 'lucide-react';
import { Card } from '@mot/ui';
import { cn } from '@mot/ui';

export interface Business {
  id: number;
  name: string;
  description?: string;
  category?: string;
  image_url?: string;
  rating?: number;
  total_reviews?: number;
  distance?: number;
  address_line1?: string;
  city?: string;
  state?: string;
  is_open?: boolean;
  estimated_wait_time?: string;
}

interface BusinessCardProps {
  business: Business;
  onFavorite?: (_businessId: number) => void;
  isFavorite?: boolean;
  className?: string;
}

/**
 * BusinessCard - Mobile-first business card component
 * 
 * Mobile: Compact card with essential info
 * Tablet/Desktop: Expanded card with more details
 * 
 * Features:
 * - Touch-friendly (44px minimum touch targets)
 * - Responsive images
 * - Favorite button
 * - Rating display
 * - Distance indicator
 * - Open/Closed status
 */
export function BusinessCard({ business, onFavorite, isFavorite = false, className }: BusinessCardProps) {
  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onFavorite?.(business.id);
  };

  return (
    <Link href={`/business/${business.id}`}>
      <Card
        data-testid="business-card"
        className={cn(
          'group relative overflow-hidden hover:shadow-lg transition-all duration-300',
          'cursor-pointer border border-gray-200 hover:border-primary-300',
          className
        )}
      >
	        {/* Image Section - Mobile: 16:9, Desktop: 4:3 */}
	        <div className="relative aspect-video md:aspect-[4/3] overflow-hidden bg-gray-100">
	          {business.image_url ? (
	            <Image
	              src={business.image_url}
	              alt={business.name}
	              fill
	              className="object-cover group-hover:scale-105 transition-transform duration-300"
	              sizes="(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw"
	              priority={false}
	            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-100 to-primary-200">
              <span className="text-4xl md:text-5xl text-primary-600">
                {business.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {/* Favorite Button - Touch-friendly */}
          {onFavorite && (
            <button
              onClick={handleFavoriteClick}
              className={cn(
                'absolute top-2 right-2 md:top-3 md:right-3',
                'min-w-touch min-h-touch w-10 h-10 md:w-12 md:h-12',
                'flex items-center justify-center',
                'bg-white/90 backdrop-blur-sm rounded-full',
                'shadow-md hover:shadow-lg transition-all',
                'touch-target'
              )}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Heart
                className={cn(
                  'w-5 h-5 md:w-6 md:h-6',
                  isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'
                )}
              />
            </button>
          )}

          {/* Status Badge */}
          {business.is_open !== undefined && (
            <div className="absolute bottom-2 left-2 md:bottom-3 md:left-3">
              <span
                className={cn(
                  'px-2 py-1 md:px-3 md:py-1.5 rounded-full text-xs md:text-sm font-medium',
                  'bg-white/90 backdrop-blur-sm shadow-sm',
                  business.is_open ? 'text-green-700' : 'text-red-700'
                )}
              >
                {business.is_open ? 'Open Now' : 'Closed'}
              </span>
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="p-3 md:p-4">
          {/* Title */}
          <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-1 md:mb-2 line-clamp-1 group-hover:text-primary-600 transition-colors">
            {business.name}
          </h3>

          {/* Description - Hidden on mobile, shown on tablet+ */}
          {business.description && (
            <p className="hidden md:block text-sm text-gray-600 mb-2 line-clamp-2">
              {business.description}
            </p>
          )}

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-2 md:gap-3 text-xs md:text-sm text-gray-600 mb-2 md:mb-3">
            {/* Rating */}
            {business.rating !== undefined && (
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium text-gray-900">{business.rating.toFixed(1)}</span>
                {business.total_reviews !== undefined && (
                  <span className="hidden sm:inline">({business.total_reviews})</span>
                )}
              </div>
            )}

            {/* Distance */}
            {business.distance !== undefined && (
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{business.distance.toFixed(1)} km</span>
              </div>
            )}

            {/* Wait Time */}
            {business.estimated_wait_time && (
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{business.estimated_wait_time}</span>
              </div>
            )}
          </div>

          {/* Address - Truncated on mobile */}
          {business.address_line1 && (
            <p className="text-xs md:text-sm text-gray-500 line-clamp-1 mb-2">
              {business.address_line1}, {business.city}
            </p>
          )}

          {/* CTA - Touch-friendly */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <span className="text-xs md:text-sm text-gray-500">{business.category || 'Business'}</span>
            <div className="flex items-center gap-1 text-primary-600 font-medium text-sm md:text-base">
              <span className="hidden sm:inline">View Details</span>
              <ArrowRight className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

