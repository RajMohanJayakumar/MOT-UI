'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, SlidersHorizontal, X, Sparkles, TrendingUp, Clock, ArrowUpRight } from 'lucide-react';
import { BusinessCard, CitySelector } from '../../components';
import { useDiscovery, useCategories, useLocation, useCities, useRecommendations, usePopularBusinesses } from '../../hooks';
import { cn } from '@mot/ui';
import { useAuth } from '@mot/auth';
import { useQuery } from '@tanstack/react-query';
import { enhancedDiscoveryService, type DiscoveryFilters } from '@mot/api-client';

/**
 * Discover Page - Responsive business discovery
 *
 * Features:
 * - Real-time search with debouncing
 * - Category filtering with visual chips
 * - Location-based search with radius
 * - Advanced filters (sort, price, open now)
 * - Responsive grid layout
 *
 * Mobile (50%): 1 column, bottom sheet filters, compact cards
 * Tablet (20%): 2 columns, sidebar filters, medium cards
 * Desktop (30%): 3-4 columns, persistent sidebar, large cards with hover effects
 */
export default function DiscoverPage() {
  const { location, requestLocation } = useLocation();
  const { isAuthenticated } = useAuth();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInputValue, setSearchInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'popularity'>('distance');
  const [openNow, setOpenNow] = useState(false);
  const [selectedPriceRange, setSelectedPriceRange] = useState<string[]>([]);
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [filters, setFilters] = useState<DiscoveryFilters>({
    page: 1,
    page_size: 20,
  });

  // Fetch search suggestions
  const { data: suggestions = [] } = useQuery({
    queryKey: ['search-suggestions', searchInputValue],
    queryFn: async () => {
      if (searchInputValue.length < 2) return [];
      try {
        return await enhancedDiscoveryService.getSearchSuggestions(searchInputValue, 8);
      } catch {
        return [];
      }
    },
    enabled: searchInputValue.length >= 2,
    staleTime: 30000,
  });

  // Fetch data
  const { data: categories } = useCategories();
  const { data: cities, isLoading: citiesLoading } = useCities();
  const { data: businesses, isLoading: businessesLoading, error } = useDiscovery(filters);

  // Fetch recommendations for authenticated users
  const { data: recommendations } = useRecommendations(6, isAuthenticated);
  const { data: popularBusinesses } = usePopularBusinesses(selectedCity || undefined, selectedCategory, 6);

  // Handle suggestion selection
  const handleSelectSuggestion = (suggestion: string) => {
    setSearchInputValue(suggestion);
    setSearchQuery(suggestion);
    setShowSuggestions(false);
    searchInputRef.current?.blur();
  };

  // Handle search submit
  const handleSearchSubmit = () => {
    setSearchQuery(searchInputValue);
    setShowSuggestions(false);
  };

  // Check if showing initial state (no search or filters)
  const isInitialState = !searchQuery && !selectedCategory && !openNow && selectedPriceRange.length === 0;

  // Update filters when search, category, or city changes
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      search: searchQuery || undefined,
      category_id: selectedCategory,
      city: selectedCity || undefined,
      latitude: location?.latitude,
      longitude: location?.longitude,
      radius_km: location ? radiusKm : undefined,
      is_open_now: openNow || undefined,
      sort_by: sortBy,
      page: 1, // Reset to first page on filter change
    }));
  }, [searchQuery, selectedCategory, selectedCity, location, openNow, sortBy, radiusKm]);

  // Request location on mount
  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section - Desktop only */}
      <div className="hidden lg:block bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b border-border">
        <div className="container mx-auto px-8 py-8">
          <h1 className="text-4xl xl:text-5xl font-bold mb-3">Discover Local Businesses</h1>
          <p className="text-lg text-muted-foreground">Find the best services near you</p>
        </div>
      </div>

      {/* Search Header - Sticky */}
      <div className="sticky top-14 md:top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border shadow-sm">
        <div className="container mx-auto px-4 lg:px-8 py-3 lg:py-4">
          {/* Top Row: City Selector + Search Bar */}
          <div className="flex items-center gap-2 lg:gap-4 mb-3">
            {/* City Selector */}
            {!citiesLoading && cities && cities.length > 0 && (
              <CitySelector
                cities={cities}
                selectedCity={selectedCity}
                onCityChange={setSelectedCity}
                className="flex-shrink-0"
              />
            )}

            {/* Search Bar with Suggestions */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 w-5 h-5 lg:w-6 lg:h-6 text-muted-foreground z-10" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search businesses, services, food..."
                value={searchInputValue}
                onChange={(e) => {
                  setSearchInputValue(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearchSubmit();
                  }
                }}
                className={cn(
                  'w-full pl-10 lg:pl-12 pr-10 py-2.5 lg:py-3.5',
                  'border border-border rounded-lg lg:rounded-xl',
                  'focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent',
                  'text-sm lg:text-base',
                  'bg-background',
                  'transition-all'
                )}
                style={{ minHeight: '44px' }}
              />
              {searchInputValue && (
                <button
                  onClick={() => {
                    setSearchInputValue('');
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded-full"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              )}

              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-xl shadow-lg z-50 overflow-hidden">
                  <div className="py-2">
                    {suggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        onClick={() => handleSelectSuggestion(suggestion)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-muted transition-colors text-left"
                      >
                        <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <span className="flex-1 text-sm truncate">{suggestion}</span>
                        <ArrowUpRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Location Button */}
            <button
              onClick={requestLocation}
              className={cn(
                'flex items-center gap-2 px-3 lg:px-4 py-2.5 lg:py-3.5',
                'border border-border rounded-lg lg:rounded-xl',
                'hover:bg-muted transition-all',
                'touch-manipulation flex-shrink-0',
                location && 'bg-primary/10 border-primary text-primary'
              )}
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              <MapPin className="w-5 h-5 lg:w-6 lg:h-6" />
              <span className="hidden md:inline text-sm lg:text-base font-medium">
                {location ? 'Nearby' : 'Location'}
              </span>
            </button>

            {/* Filters Button - Mobile/Tablet */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                'lg:hidden flex items-center gap-2 px-3 py-2.5',
                'border border-border rounded-lg',
                'hover:bg-muted transition-all',
                'touch-manipulation',
                showFilters && 'bg-primary/10 border-primary text-primary'
              )}
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              <SlidersHorizontal className="w-5 h-5" />
            </button>

            {/* Sort Dropdown - Desktop */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="hidden lg:block px-4 py-3.5 border border-border rounded-xl bg-background text-base focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="distance">Nearest</option>
              <option value="rating">Top Rated</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>

          {/* Categories - Horizontal scroll */}
          <div className="mt-3 lg:mt-4 overflow-x-auto scrollbar-hide -mx-4 px-4 lg:mx-0 lg:px-0">
            <div className="flex gap-2 lg:gap-3 pb-1">
              <button
                onClick={() => setSelectedCategory(undefined)}
                className={cn(
                  'px-4 lg:px-6 py-2 lg:py-2.5 rounded-full text-sm lg:text-base font-medium whitespace-nowrap transition-all shadow-sm',
                  'touch-manipulation',
                  !selectedCategory
                    ? 'bg-primary text-primary-foreground shadow-md scale-105'
                    : 'bg-muted text-foreground hover:bg-muted/80'
                )}
                style={{ minHeight: '44px' }}
              >
                All
              </button>
              {categories?.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={cn(
                    'px-4 lg:px-6 py-2 lg:py-2.5 rounded-full text-sm lg:text-base font-medium whitespace-nowrap transition-all shadow-sm',
                    'touch-manipulation',
                    selectedCategory === category.id
                      ? 'bg-primary text-primary-foreground shadow-md scale-105'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  )}
                  style={{ minHeight: '44px' }}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Responsive Layout */}
      <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
        <div className="flex gap-8">
          {/* Sidebar Filters - Desktop Only */}
          <aside className="hidden lg:block w-64 xl:w-80 flex-shrink-0">
            <div className="sticky top-32 space-y-6">
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-lg mb-4">Filters</h3>

                {/* Price Range */}
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-2">Price Range</label>
                  <div className="flex gap-2">
                    {['$', '$$', '$$$', '$$$$'].map((price) => (
                      <button
                        key={price}
                        onClick={() => {
                          setSelectedPriceRange((prev) =>
                            prev.includes(price)
                              ? prev.filter((p) => p !== price)
                              : [...prev, price]
                          );
                        }}
                        className={cn(
                          'flex-1 py-2 border rounded-lg transition-all',
                          selectedPriceRange.includes(price)
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'border-border hover:bg-muted'
                        )}
                      >
                        {price}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Open Now */}
                <div className="mb-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={openNow}
                      onChange={(e) => setOpenNow(e.target.checked)}
                      className="w-4 h-4 rounded accent-primary"
                    />
                    <span className="text-sm font-medium">Open Now</span>
                  </label>
                </div>

                {/* Distance */}
                <div>
                  <label className="block text-sm font-medium mb-2">Distance</label>
                  <select
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                  >
                    <option value={5}>Within 5 km</option>
                    <option value={10}>Within 10 km</option>
                    <option value={25}>Within 25 km</option>
                    <option value={100}>Any distance</option>
                  </select>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 min-w-0">
            {/* Recommendations Section - Show on initial state for authenticated users */}
            {isInitialState && isAuthenticated && recommendations && recommendations.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h2 className="text-lg lg:text-xl font-semibold">Recommended for You</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                  {recommendations.map((business: any) => (
                    <BusinessCard key={`rec-${business.id}`} business={business} />
                  ))}
                </div>
              </div>
            )}

            {/* Popular Section - Show on initial state */}
            {isInitialState && popularBusinesses && popularBusinesses.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-5 w-5 text-orange-500" />
                  <h2 className="text-lg lg:text-xl font-semibold">Popular Near You</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                  {popularBusinesses.map((item: any) => (
                    <BusinessCard key={`pop-${item.business?.id || item.id}`} business={item.business || item} />
                  ))}
                </div>
              </div>
            )}

            {/* Results Header - Only show when searching/filtering */}
            {!isInitialState && !businessesLoading && businesses?.data && (
              <div className="mb-4 lg:mb-6 flex items-center justify-between">
                <p className="text-sm lg:text-base text-muted-foreground">
                  Found <span className="font-semibold text-foreground">{businesses.total || businesses.data.length}</span> businesses
                </p>
              </div>
            )}

            {/* All Businesses Header - Show on initial state */}
            {isInitialState && !businessesLoading && businesses?.data && businesses.data.length > 0 && (
              <div className="mb-4 lg:mb-6">
                <h2 className="text-lg lg:text-xl font-semibold">All Businesses</h2>
              </div>
            )}

            {/* Loading State */}
            {businessesLoading && (
              <div className="text-center py-16 lg:py-24">
                <div className="animate-spin rounded-full h-12 w-12 lg:h-16 lg:w-16 border-b-2 border-primary mx-auto"></div>
                <p className="mt-6 text-muted-foreground text-base lg:text-lg">Finding businesses...</p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="text-center py-16 lg:py-24">
                <p className="text-destructive text-base lg:text-lg">Failed to load businesses. Please try again.</p>
              </div>
            )}

            {/* Empty State */}
            {!businessesLoading && !error && businesses?.data?.length === 0 && (
              <div className="text-center py-16 lg:py-24">
                <Search className="h-16 w-16 lg:h-20 lg:w-20 mx-auto text-muted-foreground mb-6" />
                <h3 className="text-xl lg:text-2xl font-semibold mb-3">No businesses found</h3>
                <p className="text-muted-foreground text-base lg:text-lg">Try adjusting your filters or search query</p>
              </div>
            )}

            {/* Business Grid - Responsive: 1 col mobile, 2 col tablet, 2-3 col desktop */}
            {!businessesLoading && !error && businesses?.data && businesses.data.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                {businesses.data.map((business: any) => (
                  <BusinessCard key={business.id} business={business} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

