/**
 * Customer Favorites Page
 * View and manage favorite businesses, items, services, and products
 * 
 * Responsive Design:
 * Mobile (50%): Single column, horizontal tabs, compact cards
 * Tablet (20%): 2-column grid, medium cards
 * Desktop (30%): 3-column grid, larger cards with hover effects
 */

'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Heart, Store, ShoppingBag, Briefcase, Package, ArrowLeft, Trash2 } from 'lucide-react';
import { CustomerGuard } from '@/components/CustomerGuard';
import { Button } from '@mot/ui';
import { cn } from '@mot/ui/lib/utils';
import {
  useFavorites,
  useFavoritesByType,
  useFavoriteStats,
  useRemoveFavorite,
  type FavoriteEntityType,
} from '@/hooks/useFavorites';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

type TabType = 'all' | FavoriteEntityType;

export default function FavoritesPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('all');

  // Fetch data
  const { data: allFavorites = [], isLoading: isLoadingAll } = useFavorites();
  const { data: businessFavorites = [], isLoading: isLoadingBusiness } = useFavoritesByType('business');
  const { data: itemFavorites = [], isLoading: isLoadingItems } = useFavoritesByType('item');
  const { data: serviceFavorites = [], isLoading: isLoadingServices } = useFavoritesByType('service');
  const { data: productFavorites = [], isLoading: isLoadingProducts } = useFavoritesByType('product');
  const { data: stats } = useFavoriteStats();
  const removeFavorite = useRemoveFavorite();

  const tabs = [
    { id: 'all' as TabType, label: 'All', icon: Heart, count: stats?.total_favorites || 0 },
    { id: 'business' as TabType, label: 'Businesses', icon: Store, count: stats?.business_favorites || 0 },
    { id: 'item' as TabType, label: 'Items', icon: ShoppingBag, count: stats?.item_favorites || 0 },
    { id: 'service' as TabType, label: 'Services', icon: Briefcase, count: stats?.service_favorites || 0 },
    { id: 'product' as TabType, label: 'Products', icon: Package, count: stats?.product_favorites || 0 },
  ];

  const getCurrentFavorites = () => {
    switch (activeTab) {
      case 'business':
        return businessFavorites;
      case 'item':
        return itemFavorites;
      case 'service':
        return serviceFavorites;
      case 'product':
        return productFavorites;
      default:
        return allFavorites;
    }
  };

  const handleRemove = async (entityType: FavoriteEntityType, entityId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Remove from favorites?')) {
      await removeFavorite.mutateAsync({ entityType, entityId });
    }
  };

  const isLoading = isLoadingAll || isLoadingBusiness || isLoadingItems || isLoadingServices || isLoadingProducts;
  const currentFavorites = getCurrentFavorites();

  if (isLoading) {
    return (
      <CustomerGuard>
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </CustomerGuard>
    );
  }

  return (
    <CustomerGuard>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-card border-b border-border sticky top-0 z-10">
          <div className="container mx-auto px-4 lg:px-8 py-4 lg:py-6">
            <div className="flex items-center gap-3 lg:gap-4">
              <button
                onClick={() => router.back()}
                className="p-2 hover:bg-muted rounded-lg transition-colors touch-manipulation"
                style={{ minHeight: '44px', minWidth: '44px' }}
              >
                <ArrowLeft className="h-5 w-5 lg:h-6 lg:w-6" />
              </button>
              <div className="flex-1">
                <h1 className="text-xl lg:text-3xl font-bold">My Favorites</h1>
                <p className="text-sm lg:text-base text-muted-foreground mt-1">
                  {stats?.total_favorites || 0} {stats?.total_favorites === 1 ? 'favorite' : 'favorites'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
          {/* Tabs */}
          <div className="mb-6 lg:mb-8">
            {/* Mobile: Horizontal Scroll */}
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all touch-manipulation",
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-card text-muted-foreground hover:bg-muted border border-border'
                  )}
                  style={{ minHeight: '44px' }}
                >
                  <tab.icon className="h-4 w-4 lg:h-5 lg:w-5" />
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-semibold",
                      activeTab === tab.id
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    )}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Favorites Grid */}
          {currentFavorites.length === 0 ? (
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-8 lg:p-16 text-center">
              <Heart className="h-12 w-12 lg:h-16 lg:w-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-base lg:text-lg text-muted-foreground mb-6">
                No {activeTab !== 'all' ? activeTab : ''} favorites yet
              </p>
              <Button
                onClick={() => router.push('/discover')}
                style={{ minHeight: '48px' }}
              >
                Discover {activeTab !== 'all' ? activeTab + 's' : 'businesses'}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
              {currentFavorites.map((fav) => (
                <div
                  key={fav.id}
                  className="bg-card border border-border rounded-lg lg:rounded-xl overflow-hidden hover:shadow-lg transition-all cursor-pointer group"
                  onClick={() => {
                    if (fav.entity_type === 'business') {
                      router.push(`/business/${fav.entity_id}`);
                    }
                  }}
                >
	                  {/* Image */}
	                  {fav.entity_image && (
	                    <div className="relative h-40 lg:h-48 overflow-hidden bg-muted">
	                      <Image
	                        src={fav.entity_image}
	                        alt={fav.entity_name || 'Favorite'}
	                        fill
	                        className="object-cover group-hover:scale-105 transition-transform duration-300"
	                        sizes="(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw"
	                      />
                      <div className="absolute top-2 right-2">
                        <span className="px-2 py-1 bg-card/90 backdrop-blur-sm text-xs font-medium rounded-md capitalize border border-border">
                          {fav.entity_type}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Content */}
                  <div className="p-4 lg:p-5">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h3 className="text-base lg:text-lg font-semibold line-clamp-1 flex-1">
                        {fav.entity_name || 'Unnamed'}
                      </h3>
                      <button
                        onClick={(e) => handleRemove(fav.entity_type, fav.entity_id, e)}
                        className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors touch-manipulation flex-shrink-0"
                        style={{ minHeight: '40px', minWidth: '40px' }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Business Name */}
                    {fav.business_name && (
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-1">
                        {fav.business_name}
                      </p>
                    )}

                    {/* Category */}
                    {fav.category && (
                      <p className="text-sm text-muted-foreground mb-2">
                        {fav.category}
                      </p>
                    )}

                    {/* Price & Rating */}
                    <div className="flex items-center gap-3 text-sm">
                      {fav.price && (
                        <span className="font-semibold text-primary">
                          ${fav.price.toFixed(2)}
                        </span>
                      )}
                      {fav.rating && (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          ⭐ {fav.rating.toFixed(1)}
                        </span>
                      )}
                    </div>

                    {/* Notes */}
                    {fav.notes && (
                      <p className="text-sm text-muted-foreground mt-3 line-clamp-2 italic">
                        &quot;{fav.notes}&quot;
                      </p>
                    )}

                    {/* Tags */}
                    {fav.tags && fav.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {fav.tags.slice(0, 3).map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-muted text-xs rounded-md"
                          >
                            {tag}
                          </span>
                        ))}
                        {fav.tags.length > 3 && (
                          <span className="px-2 py-1 bg-muted text-xs rounded-md">
                            +{fav.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerGuard>
  );
}


