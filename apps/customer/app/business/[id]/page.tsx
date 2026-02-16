'use client';

/**
 * Business Details Page
 * Responsive design optimized for all devices
 *
 * Mobile (50%): Single column, sticky CTA, compact layout
 * Tablet (20%): Single column with more spacing, larger images
 * Desktop (30%): Two-column layout, sidebar with quick actions, larger hero
 */

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Heart, Share2, MapPin, Phone, Clock, Star, Navigation, MessageCircle, ShoppingCart, Plus, Users, X, Send, Calendar, ChevronLeft, ChevronRight, Ticket } from 'lucide-react';
import Image from 'next/image';
import { useIsBusinessOpen, useFavoriteBusiness, useShareBusiness } from '@/hooks/useBusiness';
import { useBusinessById, useBusinessReviews } from '@/hooks/useDiscovery';
import { useJoinQueue, useActiveQueueEntries, useFindAvailableStations, useCreateStationBooking, useShows, useShowSeats, useReserveSeats } from '@/hooks/useBookings';
import { Button, cn, ImageCarousel, ImageLightbox, FeedbackModal, FeedbackList, FeedbackItem, Spinner, StationLayoutSelect, StationSection } from '@mot/ui';
import { serviceApi, enhancedItemService, entityMediaService, feedbackService, enhancedQueueService, enhancedChatService, enhancedPromotionService, enhancedAppointmentService, StationKind } from '@mot/api-client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCartStore } from '@/store/cart.store';
import { useAuth } from '@mot/auth';
import { toast } from 'sonner';

type TabId = 'overview' | 'menu' | 'services' | 'reviews' | 'feedback';

interface Tab {
  id: TabId;
  label: string;
}

const tabs: Tab[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'menu', label: 'Menu' },
  { id: 'services', label: 'Services' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'feedback', label: 'Feedback' },
];

export default function BusinessDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessId = parseInt(params.id as string);

  const initialTab = (searchParams.get('tab') as TabId) || 'overview';
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [isQueueModalOpen, setIsQueueModalOpen] = useState(false);
  const [queuePartySize, setQueuePartySize] = useState(1);
  const [queueNotes, setQueueNotes] = useState('');
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [appointmentNotes, setAppointmentNotes] = useState('');
  // Table booking state
  const [isTableBookingModalOpen, setIsTableBookingModalOpen] = useState(false);
  const [tableBookingDate, setTableBookingDate] = useState<Date>(new Date());
  const [tableBookingTime, setTableBookingTime] = useState('');
  const [tableBookingEndTime, setTableBookingEndTime] = useState('');
  const [tableBookingPartySize, setTableBookingPartySize] = useState(2);
  const [selectedTable, setSelectedTable] = useState<any>(null);
  const [tableBookingNotes, setTableBookingNotes] = useState('');
  // Theatre/Show booking state
  const [isShowBookingModalOpen, setIsShowBookingModalOpen] = useState(false);
  const [showBookingDate, setShowBookingDate] = useState<Date>(new Date());
  const [selectedShow, setSelectedShow] = useState<any>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);

  // Auth
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Cart store
  const { addItem, setBusinessInfo } = useCartStore();

  // Queue hooks
  const joinQueueMutation = useJoinQueue();
  const { data: activeQueueEntries } = useActiveQueueEntries();

  // Table booking hooks
  const createTableBookingMutation = useCreateStationBooking();
  // Default branch ID - in real app, get from business or user selection
  const defaultBranchId = 1;
  const { data: availableTables, isLoading: tablesLoading } = useFindAvailableStations(
    defaultBranchId,
    {
      date: tableBookingDate.toISOString().split('T')[0],
      start_time: tableBookingTime,
      end_time: tableBookingEndTime,
      kind: StationKind.TABLE,
      min_capacity: tableBookingPartySize,
    },
    isTableBookingModalOpen && !!tableBookingTime && !!tableBookingEndTime
  );

  // Show/Theatre booking hooks
  const { data: shows, isLoading: showsLoading } = useShows(
    defaultBranchId,
    undefined, // serviceId
    showBookingDate.toISOString().split('T')[0],
    isShowBookingModalOpen
  );
  const { data: showSeats, isLoading: seatsLoading } = useShowSeats(
    selectedShow?.id ?? 0,
    isShowBookingModalOpen && !!selectedShow
  );
  const reserveSeatsMutation = useReserveSeats();

  // Chat hooks - get or create conversation with business
  const { data: conversation, isLoading: conversationLoading } = useQuery({
    queryKey: ['business-conversation', businessId],
    queryFn: () => enhancedChatService.getOrCreateConversation({ business_id: businessId }),
    enabled: isMessageModalOpen && !!user,
  });

  // Fetch messages for the conversation
  const { data: messagesData, isLoading: messagesLoading, refetch: refetchMessages } = useQuery({
    queryKey: ['conversation-messages', conversation?.id],
    queryFn: () => enhancedChatService.getMessages(conversation!.id),
    enabled: !!conversation?.id,
    refetchInterval: 5000, // Poll every 5 seconds
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (content: string) =>
      enhancedChatService.sendMessage(conversation!.id, { content, content_type: 'text' }),
    onSuccess: () => {
      setMessageText('');
      refetchMessages();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to send message');
    },
  });

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messagesData]);

  // Fetch data
  const { data: business, isLoading, error } = useBusinessById(businessId);
  const { data: reviewsData } = useBusinessReviews(businessId, 1, 10);
  const isOpen = useIsBusinessOpen(businessId);
  const favoriteMutation = useFavoriteBusiness();
  const shareMutation = useShareBusiness();

  // Fetch active promotions for this business
  const { data: promotions } = useQuery({
    queryKey: ['business-promotions', businessId],
    queryFn: async () => {
      try {
        const result = await enhancedPromotionService.getActivePromotions(businessId);
        return result || [];
      } catch {
        return [];
      }
    },
    enabled: !!businessId,
  });

  // Fetch available appointment slots
  const { data: availableSlots = [], isLoading: slotsLoading } = useQuery({
    queryKey: ['business-slots', businessId, selectedDate.toISOString().split('T')[0]],
    queryFn: async () => {
      try {
        const dateStr = selectedDate.toISOString().split('T')[0];
        const slots = await enhancedAppointmentService.getAvailableSlots({
          business_id: businessId,
          from_date: dateStr,
          to_date: dateStr,
        });
        return slots.filter((s: any) => s.is_available && s.available_count > 0);
      } catch {
        return [];
      }
    },
    enabled: isAppointmentModalOpen && !!businessId,
  });

  // Create appointment mutation
  const createAppointmentMutation = useMutation({
    mutationFn: (data: any) => enhancedAppointmentService.createAppointment(data),
    onSuccess: () => {
      toast.success('Appointment booked successfully!');
      setIsAppointmentModalOpen(false);
      setSelectedSlot(null);
      setAppointmentNotes('');
      queryClient.invalidateQueries({ queryKey: ['business-slots'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to book appointment');
    },
  });

  // Fetch services and menu items with images
  const { data: services, isLoading: servicesLoading } = useQuery({
    queryKey: ['services', businessId],
    queryFn: async () => {
      const servicesData = await serviceApi.getByBusiness(businessId);

      // Fetch images for each service
      const servicesWithImages = await Promise.all(
        servicesData.map(async (service: any) => {
          try {
            const entityMedia = await entityMediaService.getEntityMedia('service', service.id);
            const images = entityMedia
              .sort((a: any, b: any) => a.sort_order - b.sort_order)
              .map((em: any) => {
                const fileUrl = em.media?.file_url || '';
                return fileUrl.startsWith('http')
                  ? fileUrl
                  : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
              })
              .filter(Boolean);

            return { ...service, images };
          } catch (error) {
            console.error(`Failed to load images for service ${service.id}:`, error);
            return { ...service, images: [] };
          }
        })
      );

      return servicesWithImages;
    },
    enabled: activeTab === 'services' && !!businessId,
  });

  // Fetch feedback data
  const { data: feedbackData, isLoading: feedbackLoading, refetch: refetchFeedback } = useQuery({
    queryKey: ['feedback', businessId],
    queryFn: async () => {
      const response = await feedbackService.getFeedbackList({ business_id: businessId, is_public: true });
      return response;
    },
    enabled: activeTab === 'feedback' && !!businessId,
  });

  // Fetch feedback rating aspects
  const { data: ratingAspects } = useQuery({
    queryKey: ['feedbackRatingAspects', businessId],
    queryFn: async () => {
      const aspects = await feedbackService.getRatingAspects(businessId);
      return aspects.map((a) => ({ id: a.id, name: a.name }));
    },
    enabled: isFeedbackModalOpen && !!businessId,
  });

  const { data: menuItems, isLoading: menuLoading } = useQuery({
    queryKey: ['menuItems', businessId],
    queryFn: async () => {
      // Fetch items with labels from the new endpoint
      const response = await enhancedItemService.getItemsWithLabels(businessId, { is_available: true });
      const items = Array.isArray(response) ? response : [];

      // Fetch images for each menu item
      const itemsWithImages = await Promise.all(
        items.map(async (item: any) => {
          try {
            const entityMedia = await entityMediaService.getEntityMedia('product', item.id);
            const images = entityMedia
              .sort((a: any, b: any) => a.sort_order - b.sort_order)
              .map((em: any) => {
                const fileUrl = em.media?.file_url || '';
                return fileUrl.startsWith('http')
                  ? fileUrl
                  : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
              })
              .filter(Boolean);

            return { ...item, images };
          } catch (error) {
            console.error(`Failed to load images for item ${item.id}:`, error);
            return { ...item, images: [] };
          }
        })
      );

      return itemsWithImages;
    },
    enabled: activeTab === 'menu' && !!businessId,
  });

  // Queue stats for this business
  const { data: queueStats } = useQuery({
    queryKey: ['queueStats', businessId],
    queryFn: () => enhancedQueueService.getQueueStats(businessId),
    enabled: !!businessId,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Check if user is already in queue for this business
  const isInQueue = activeQueueEntries?.some((entry: any) => entry.business_id === businessId);
  const currentQueueEntry = activeQueueEntries?.find((entry: any) => entry.business_id === businessId);

  // Handlers
  const handleBack = () => {
    router.push('/discover');
  };

  const handleFavorite = () => {
    favoriteMutation.mutate(businessId);
  };

  const handleShare = () => {
    if (business) {
      shareMutation.mutate(business);
    }
  };

  const handleJoinQueue = async () => {
    try {
      await joinQueueMutation.mutateAsync({
        business_id: businessId,
        queue_type: 'service',
        party_size: queuePartySize,
        notes: queueNotes || undefined,
      });
      toast.success('You have joined the queue!');
      setIsQueueModalOpen(false);
      setQueuePartySize(1);
      setQueueNotes('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to join queue');
    }
  };

  const handleTabChange = (tabId: TabId) => {
    setActiveTab(tabId);
    // Update URL without navigation
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tabId);
    window.history.pushState({}, '', url);
  };

  const handleAddToCart = (item: any) => {
    if (!business) return;

    // Set business info if not already set
    setBusinessInfo(businessId, business.name);

    // Add item to cart
    addItem({
      itemId: item.id,
      businessId: businessId,
      name: item.name,
      description: item.description,
      price: item.price,
      quantity: 1,
      imageUrl: item.images?.[0] || item.image_url,
    });

    toast.success(`${item.name} added to cart!`);
  };

  const handleImageClick = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  const handleSubmitFeedback = async (data: any) => {
    setIsSubmittingFeedback(true);
    try {
      await feedbackService.createFeedback({
        business_id: businessId,
        feedback_type: data.feedbackType,
        subject: data.subject || undefined,
        message: data.message,
        // Only send rating if it's greater than 0
        overall_rating: data.overallRating > 0 ? data.overallRating : undefined,
        is_anonymous: data.isAnonymous,
        is_public: data.isPublic,
        aspect_ratings: data.aspectRatings?.filter((ar: any) => ar.rating > 0).map((ar: any) => ({
          aspect_id: ar.aspectId,
          rating: ar.rating,
        })),
      });
      toast.success('Thank you for your feedback!');
      setIsFeedbackModalOpen(false);
      refetchFeedback();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit feedback');
      throw error;
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleOpenMessage = () => {
    if (!user) {
      toast.error('Please log in to message this business');
      router.push('/auth/login');
      return;
    }
    setIsMessageModalOpen(true);
  };

  const handleSendMessage = () => {
    if (!messageText.trim() || !conversation?.id) return;
    sendMessageMutation.mutate(messageText.trim());
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const messages = messagesData?.data || [];

  // Convert API feedback to FeedbackItem format for the list
  const feedbackItems: FeedbackItem[] = (feedbackData?.data || []).map((f: any) => ({
    id: f.id,
    feedbackType: f.feedback_type,
    subject: f.subject,
    message: f.message,
    overallRating: f.overall_rating,
    status: f.status,
    priority: f.priority,
    isAnonymous: f.is_anonymous,
    isPublic: f.is_public,
    userName: f.user_name,
    businessName: f.business_name,
    createdAt: f.created_at,
    responsesCount: f.responses?.length || 0,
  }));

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Error state
  if (error || !business) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <h1 className="text-2xl font-bold mb-4">Business Not Found</h1>
        <Button onClick={handleBack}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Image - Responsive heights */}
      <div className="relative h-56 md:h-80 lg:h-96 xl:h-[28rem]">
        <Image
          src={business.image_url || '/placeholder-business.jpg'}
          alt={`${business.name} business image`}
          fill
          className="object-cover"
          priority
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        {/* Back Button */}
        <button
          onClick={handleBack}
          aria-label="Go back to discover"
          className="absolute top-4 lg:top-6 left-4 lg:left-6 p-2 lg:p-3 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all touch-manipulation"
          style={{ minWidth: '44px', minHeight: '44px' }}
        >
          <ArrowLeft className="h-5 w-5 lg:h-6 lg:w-6" />
        </button>

        {/* Action Buttons */}
        <div className="absolute top-4 lg:top-6 right-4 lg:right-6 flex gap-2 lg:gap-3">
          <button
            onClick={handleFavorite}
            aria-label="Add to favorites"
            className="p-2 lg:p-3 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all touch-manipulation"
            style={{ minWidth: '44px', minHeight: '44px' }}
          >
            <Heart className={`h-5 w-5 lg:h-6 lg:w-6 ${favoriteMutation.isPending ? 'animate-pulse text-red-500' : ''}`} />
          </button>
          <button
            onClick={handleShare}
            aria-label="Share business"
            className="p-2 lg:p-3 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all touch-manipulation"
            style={{ minWidth: '44px', minHeight: '44px' }}
          >
            <Share2 className="h-5 w-5 lg:h-6 lg:w-6" />
          </button>
        </div>

        {/* Business Name Overlay - Mobile/Tablet */}
        <div className="lg:hidden absolute bottom-0 left-0 right-0 p-4 md:p-6 text-white">
          <h1 className="text-2xl md:text-3xl font-bold mb-2 drop-shadow-lg">{business.name}</h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              <span className="font-semibold text-lg">{business.rating.toFixed(1)}</span>
              <span className="text-sm text-white/90">({business.total_reviews})</span>
            </div>
            <div className={cn(
              "px-3 py-1 rounded-full text-sm font-medium",
              isOpen ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
            )}>
              {isOpen ? 'Open Now' : 'Closed'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Desktop: Two columns, Mobile/Tablet: Single column */}
      <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Main Content (2/3 on desktop) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Business Info - Desktop Only */}
            <div className="hidden lg:block">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h1 className="text-3xl xl:text-4xl font-bold mb-3">{business.name}</h1>
                  <div className="flex items-center gap-3 text-base">
                    <div className="flex items-center gap-2">
                      <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold text-lg">{business.rating.toFixed(1)}</span>
                      <span className="text-muted-foreground">({business.total_reviews} reviews)</span>
                    </div>
                    <div className={cn(
                      "px-4 py-1.5 rounded-full text-sm font-medium",
                      isOpen ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    )}>
                      {isOpen ? 'Open Now' : 'Closed'}
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-muted-foreground text-lg leading-relaxed">{business.description}</p>
            </div>

            {/* Description - Mobile/Tablet */}
            <div className="lg:hidden">
              <p className="text-muted-foreground text-base leading-relaxed">{business.description}</p>
            </div>

            {/* Tabs - Responsive */}
            <div className="border-b border-border mb-6">
              <div
                role="tablist"
                className="flex gap-4 lg:gap-8 overflow-x-auto scrollbar-hide -mx-4 px-4 lg:mx-0 lg:px-0"
              >
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={cn(
                      "pb-3 lg:pb-4 px-1 text-sm lg:text-base font-medium whitespace-nowrap transition-all border-b-2 touch-manipulation",
                      activeTab === tab.id
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    )}
                    style={{ minHeight: '44px' }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab Content */}
            <div className="space-y-6">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Active Promotions */}
                  {promotions && promotions.length > 0 && (
                    <div className="bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-yellow-500/10 border border-orange-500/20 rounded-xl p-4 lg:p-6">
                      <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                        <span className="text-xl">🎉</span> Special Offers
                      </h3>
                      <div className="space-y-3">
                        {promotions.slice(0, 3).map((promo: any) => (
                          <div key={promo.id} className="bg-white/50 dark:bg-black/20 rounded-lg p-3 flex items-center justify-between">
                            <div>
                              <p className="font-medium">{promo.name}</p>
                              <p className="text-sm text-muted-foreground">{promo.description}</p>
                            </div>
                            <div className="text-right flex-shrink-0 ml-4">
                              {promo.type === 'percentage' && (
                                <span className="text-lg font-bold text-orange-600">{promo.discount_value}% OFF</span>
                              )}
                              {promo.type === 'fixed' && (
                                <span className="text-lg font-bold text-orange-600">${promo.discount_value} OFF</span>
                              )}
                              {promo.type === 'bogo' && (
                                <span className="text-lg font-bold text-orange-600">BOGO</span>
                              )}
                              {promo.code && (
                                <p className="text-xs text-muted-foreground mt-1">Code: <span className="font-mono font-medium">{promo.code}</span></p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <h2 className="text-xl lg:text-2xl font-semibold mb-4">About</h2>
                    <p className="text-muted-foreground text-base lg:text-lg leading-relaxed">{business.description}</p>
                  </div>

                  <div>
                    <h3 className="text-lg lg:text-xl font-semibold mb-4">Location</h3>
                    <div className="bg-muted rounded-lg lg:rounded-xl h-64 lg:h-80 flex items-center justify-center">
                      <span className="text-muted-foreground">Map placeholder</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'menu' && (
                <div className="space-y-6">
                  <h2 className="text-xl lg:text-2xl font-semibold">Menu</h2>

                  {menuLoading && (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                      <p className="mt-4 text-muted-foreground">Loading menu...</p>
                    </div>
                  )}

                  {!menuLoading && menuItems && menuItems.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
                      {menuItems.map((item: any) => (
                        <div
                          key={item.id}
                          data-testid="menu-item"
                          className="bg-card border border-border rounded-lg lg:rounded-xl overflow-hidden hover:shadow-lg transition-shadow"
                        >
                          {/* Image Carousel */}
                          {item.images && item.images.length > 0 && (
                            <ImageCarousel
                              images={item.images}
                              alt={item.name}
                              aspectRatio="4/3"
                              onImageClick={(index) => handleImageClick(item.images, index)}
                            />
                          )}

                          <div className="p-4 lg:p-6">
                            <div className="mb-3">
                              <h3
                                data-testid="item-name"
                                className="text-lg font-semibold mb-1"
                              >
                                {item.name}
                              </h3>
                              {item.description && (
                                <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                              )}
                              {/* Label Badges */}
                              {item.labels && item.labels.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mb-2" data-testid="item-labels">
                                  {item.labels.map((label: any) => (
                                    <span
                                      key={label.id}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                                      style={{
                                        backgroundColor: label.color ? `${label.color}20` : '#6366f120',
                                        color: label.color || '#6366f1',
                                        border: `1px solid ${label.color || '#6366f1'}40`,
                                      }}
                                      title={label.name}
                                    >
                                      {label.icon && <span className="text-sm">{label.icon}</span>}
                                      {label.short_name || label.name}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <p
                                data-testid="item-price"
                                className="text-lg font-bold text-primary"
                              >
                                ${item.price?.toFixed(2) || '0.00'}
                              </p>
                            </div>

                            <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                              <div className="text-sm text-muted-foreground">
                                {item.is_active ? (
                                  <span className="text-green-600 font-medium">Available</span>
                                ) : (
                                  <span className="text-red-600 font-medium">Unavailable</span>
                                )}
                              </div>
                              <Button
                                size="sm"
                                disabled={!item.is_active}
                                className="gap-2"
                                onClick={() => handleAddToCart(item)}
                              >
                                <Plus className="h-4 w-4" />
                                Add
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : !menuLoading && (
                    <div className="text-center py-12 bg-muted/30 rounded-lg">
                      <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground text-lg">No menu items available</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'services' && (
                <div className="space-y-6">
                  <h2 className="text-xl lg:text-2xl font-semibold">Services</h2>

                  {servicesLoading && (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                      <p className="mt-4 text-muted-foreground">Loading services...</p>
                    </div>
                  )}

                  {!servicesLoading && services && services.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
                      {services.map((service: any) => (
                        <div
                          key={service.id}
                          data-testid="service-item"
                          className="bg-card border border-border rounded-lg lg:rounded-xl overflow-hidden hover:shadow-lg transition-shadow"
                        >
                          {/* Image Carousel */}
                          {service.images && service.images.length > 0 && (
                            <ImageCarousel
                              images={service.images}
                              alt={service.name}
                              aspectRatio="4/3"
                              onImageClick={(index) => handleImageClick(service.images, index)}
                            />
                          )}

                          <div className="p-4 lg:p-6">
                            <div className="mb-3">
                              <h3
                                data-testid="service-name"
                                className="text-lg font-semibold mb-1"
                              >
                                {service.name}
                              </h3>
                              {service.description && (
                                <p className="text-sm text-muted-foreground mb-2">{service.description}</p>
                              )}
                              <div className="flex items-center gap-4 mt-2">
                                <p
                                  data-testid="service-price"
                                  className="text-lg font-bold text-primary"
                                >
                                  ${service.base_price?.toFixed(2) || '0.00'}
                                </p>
                                {service.duration_mins && (
                                  <p className="text-sm text-muted-foreground">
                                    <Clock className="h-4 w-4 inline mr-1" />
                                    {service.duration_mins} mins
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                              <div className="text-sm text-muted-foreground">
                                {service.is_active ? (
                                  <span className="text-green-600 font-medium">Available</span>
                                ) : (
                                  <span className="text-red-600 font-medium">Unavailable</span>
                                )}
                              </div>
                              <Button
                                size="sm"
                                disabled={!service.is_active}
                                className="gap-2"
                              >
                                Book
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : !servicesLoading && (
                    <div className="text-center py-12 bg-muted/30 rounded-lg">
                      <Clock className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground text-lg">No services available</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <h2 className="text-xl lg:text-2xl font-semibold">Reviews</h2>
                    <Button variant="outline" className="w-full sm:w-auto" style={{ minHeight: '44px' }}>
                      Write Review
                    </Button>
                  </div>

                  {reviewsData?.data && reviewsData.data.length > 0 ? (
                    <div className="space-y-4 lg:space-y-6">
                      {reviewsData.data.map((review: any) => (
                        <div key={review.id} data-testid="review-item" className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-4 w-4 lg:h-5 lg:w-5 ${
                                    i < review.rating
                                      ? 'fill-yellow-400 text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-sm lg:text-base font-medium">{review.rating.toFixed(1)}</span>
                          </div>
                          <p className="text-sm lg:text-base text-muted-foreground mb-3 leading-relaxed">{review.comment}</p>
                          <span className="text-xs lg:text-sm text-muted-foreground">
                            {new Date(review.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">No reviews yet. Be the first to review!</p>
                  )}
                </div>
              )}

              {activeTab === 'feedback' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <h2 className="text-xl lg:text-2xl font-semibold">Feedback</h2>
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto"
                      style={{ minHeight: '44px' }}
                      onClick={() => setIsFeedbackModalOpen(true)}
                      data-testid="give-feedback-button"
                    >
                      Give Feedback
                    </Button>
                  </div>

                  <FeedbackList
                    items={feedbackItems}
                    isLoading={feedbackLoading}
                    emptyMessage="No feedback yet. Be the first to share your experience!"
                    showFilters={false}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Sidebar (1/3 on desktop) */}
          <aside className="hidden lg:block space-y-6">
            {/* Quick Actions Card */}
            <div className="sticky top-8 space-y-6">
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-lg mb-4">Quick Actions</h3>

                {/* Queue Status */}
                {queueStats && queueStats.total_waiting > 0 && (
                  <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-center gap-2 text-amber-800">
                      <Users className="h-4 w-4" />
                      <span className="text-sm font-medium">
                        {queueStats.total_waiting} {queueStats.total_waiting === 1 ? 'person' : 'people'} in queue
                      </span>
                    </div>
                    {queueStats.current_wait_time && (
                      <p className="text-xs text-amber-600 mt-1">
                        ~{queueStats.current_wait_time} min wait
                      </p>
                    )}
                  </div>
                )}

                {/* Primary CTAs */}
                <div className="space-y-2 mb-3">
                  <Button className="w-full" size="lg" style={{ minHeight: '48px' }}>
                    Book Now
                  </Button>
                  {isInQueue ? (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-center">
                      <p className="text-sm font-medium text-green-800">You&apos;re in the queue!</p>
                      {currentQueueEntry?.position_in_queue && (
                        <p className="text-xs text-green-600 mt-1">Position: #{currentQueueEntry.position_in_queue}</p>
                      )}
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      className="w-full"
                      size="lg"
                      style={{ minHeight: '48px' }}
                      onClick={() => setIsQueueModalOpen(true)}
                    >
                      <Users className="h-5 w-5 mr-2" />
                      Join Queue
                    </Button>
                  )}
                </div>

                {/* Secondary Actions */}
                <div className="space-y-2">
                  <button
                    onClick={() => user ? setIsAppointmentModalOpen(true) : toast.error('Please login to book an appointment')}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-all"
                  >
                    <Calendar className="h-5 w-5" />
                    <span className="font-medium">Book Appointment</span>
                  </button>
                  <button
                    onClick={() => user ? setIsTableBookingModalOpen(true) : toast.error('Please login to book a table')}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-all"
                  >
                    <Users className="h-5 w-5" />
                    <span className="font-medium">Book Table</span>
                  </button>
                  <button
                    onClick={() => user ? setIsShowBookingModalOpen(true) : toast.error('Please login to book a show')}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-all"
                  >
                    <Ticket className="h-5 w-5" />
                    <span className="font-medium">Book Show</span>
                  </button>
                  <a
                    href={`tel:${business.phone_number}`}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-border rounded-lg hover:bg-muted transition-all"
                  >
                    <Phone className="h-5 w-5" />
                    <span className="font-medium">Call</span>
                  </a>
                  <button
                    onClick={handleOpenMessage}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-border rounded-lg hover:bg-muted transition-all"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span className="font-medium">Message</span>
                  </button>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(`${business.address_line1}, ${business.city}, ${business.state}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-border rounded-lg hover:bg-muted transition-all"
                  >
                    <Navigation className="h-5 w-5" />
                    <span className="font-medium">Directions</span>
                  </a>
                </div>
              </div>

              {/* Business Info Card */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-lg mb-4">Business Info</h3>

                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium mb-1">Address</p>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {business.address_line1}<br />
                        {business.city}, {business.state} {business.zip_code}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium mb-1">Phone</p>
                      <a href={`tel:${business.phone_number}`} className="text-sm text-primary hover:underline">
                        {business.phone_number}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium mb-1">Hours</p>
                      <p className="text-sm text-muted-foreground">
                        {isOpen ? 'Open Now' : 'Closed'}
                      </p>
                      <button className="text-sm text-primary hover:underline mt-1">
                        View all hours
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Fixed Bottom CTA (Mobile/Tablet Only) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 p-4 bg-background/95 backdrop-blur-sm border-t border-border shadow-lg">
        {isInQueue ? (
          <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
            <div>
              <p className="text-sm font-medium text-green-800">You&apos;re in the queue!</p>
              {currentQueueEntry?.position_in_queue && (
                <p className="text-xs text-green-600">Position: #{currentQueueEntry.position_in_queue}</p>
              )}
            </div>
            <Button size="sm" variant="outline">View</Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button className="flex-1" size="lg" style={{ minHeight: '48px' }}>
              Book Now
            </Button>
            <Button
              variant="outline"
              size="lg"
              style={{ minHeight: '48px' }}
              onClick={() => setIsQueueModalOpen(true)}
            >
              <Users className="h-5 w-5" />
            </Button>
          </div>
        )}
      </div>

      {/* Bottom Padding for Fixed CTA */}
      <div className="lg:hidden h-20" />

      {/* Image Lightbox */}
      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
      />

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        onSubmit={handleSubmitFeedback}
        isLoading={isSubmittingFeedback}
        ratingAspects={ratingAspects || []}
        title={`Feedback for ${business.name}`}
        description="Share your thoughts and help us improve our service."
        showSubject={true}
        showAnonymousOption={true}
        showPublicOption={true}
        showAspectRatings={true}
      />

      {/* Join Queue Modal */}
      {isQueueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-background rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Join Queue</h2>
              <button
                onClick={() => setIsQueueModalOpen(false)}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Queue Info */}
            {queueStats && (
              <div className="mb-6 p-4 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">People in queue</span>
                  <span className="font-semibold">{queueStats.total_waiting || 0}</span>
                </div>
                {queueStats.current_wait_time && (
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm text-muted-foreground">Estimated wait</span>
                    <span className="font-semibold">~{queueStats.current_wait_time} min</span>
                  </div>
                )}
              </div>
            )}

            {/* Party Size */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Party Size</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQueuePartySize(Math.max(1, queuePartySize - 1))}
                  className="p-2 border border-border rounded-lg hover:bg-muted transition-colors"
                  disabled={queuePartySize <= 1}
                >
                  -
                </button>
                <span className="text-xl font-semibold w-12 text-center">{queuePartySize}</span>
                <button
                  onClick={() => setQueuePartySize(queuePartySize + 1)}
                  className="p-2 border border-border rounded-lg hover:bg-muted transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            {/* Notes */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">Notes (optional)</label>
              <textarea
                value={queueNotes}
                onChange={(e) => setQueueNotes(e.target.value)}
                placeholder="Any special requests..."
                className="w-full p-3 border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                rows={3}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsQueueModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleJoinQueue}
                disabled={joinQueueMutation.isPending}
              >
                {joinQueueMutation.isPending ? 'Joining...' : 'Join Queue'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {isMessageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card w-full max-w-lg h-[80vh] sm:h-[600px] sm:rounded-xl flex flex-col shadow-xl animate-in slide-in-from-bottom duration-300">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <MessageCircle className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">{business.name}</h3>
                  <p className="text-xs text-muted-foreground">Usually responds within 1 hour</p>
                </div>
              </div>
              <button
                onClick={() => setIsMessageModalOpen(false)}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {conversationLoading || messagesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <Spinner size="lg" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                  <MessageCircle className="h-12 w-12 mb-3 opacity-50" />
                  <p className="font-medium">Start a conversation</p>
                  <p className="text-sm">Send a message to {business.name}</p>
                </div>
              ) : (
                messages.map((msg: any) => {
                  const isOwnMessage = msg.sender_id === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex',
                        isOwnMessage ? 'justify-end' : 'justify-start'
                      )}
                    >
                      <div
                        className={cn(
                          'max-w-[75%] rounded-2xl px-4 py-2',
                          isOwnMessage
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        )}
                      >
                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                        <p className={cn(
                          'text-[10px] mt-1',
                          isOwnMessage ? 'text-primary-foreground/70' : 'text-muted-foreground'
                        )}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-border">
              <div className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Type a message..."
                    className="w-full p-3 pr-10 border border-border rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px] max-h-32"
                    rows={1}
                  />
                </div>
                <Button
                  size="sm"
                  onClick={handleSendMessage}
                  disabled={!messageText.trim() || sendMessageMutation.isPending}
                  className="h-11 w-11 p-0 rounded-xl"
                >
                  {sendMessageMutation.isPending ? (
                    <Spinner size="sm" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Appointment Booking Modal */}
      {isAppointmentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-background rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Book Appointment</h2>
              <button
                onClick={() => setIsAppointmentModalOpen(false)}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Date Picker */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">Select Date</label>
              <div className="flex items-center justify-between mb-3">
                <button
                  onClick={() => setSelectedDate(new Date(selectedDate.setDate(selectedDate.getDate() - 1)))}
                  className="p-2 hover:bg-muted rounded-lg"
                  disabled={selectedDate <= new Date()}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="font-medium">
                  {selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
                <button
                  onClick={() => setSelectedDate(new Date(selectedDate.setDate(selectedDate.getDate() + 1)))}
                  className="p-2 hover:bg-muted rounded-lg"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Quick Date Pills */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {[0, 1, 2, 3, 4, 5, 6].map(dayOffset => {
                  const date = new Date();
                  date.setDate(date.getDate() + dayOffset);
                  const isSelected = selectedDate.toDateString() === date.toDateString();
                  return (
                    <button
                      key={dayOffset}
                      onClick={() => setSelectedDate(new Date(date))}
                      className={cn(
                        'flex-shrink-0 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                        isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
                      )}
                    >
                      {dayOffset === 0 ? 'Today' : dayOffset === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'short' })}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Available Slots */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">Available Time Slots</label>
              {slotsLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : availableSlots.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {availableSlots.map((slot: any) => (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedSlot(slot)}
                      className={cn(
                        'p-3 rounded-lg text-sm font-medium border transition-all',
                        selectedSlot?.id === slot.id
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:border-primary/50'
                      )}
                    >
                      {slot.start_time?.slice(0, 5) || '09:00'}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-muted/50 rounded-lg">
                  <Calendar className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground text-sm">No available slots for this date</p>
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">Notes (optional)</label>
              <textarea
                value={appointmentNotes}
                onChange={(e) => setAppointmentNotes(e.target.value)}
                placeholder="Any special requests or notes..."
                className="w-full p-3 border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                rows={2}
              />
            </div>

            {/* Book Button */}
            <Button
              onClick={() => {
                if (!selectedSlot) {
                  toast.error('Please select a time slot');
                  return;
                }
                createAppointmentMutation.mutate({
                  business_id: businessId,
                  branch_id: selectedSlot.branch_id || 1,
                  slot_id: selectedSlot.id,
                  customer_name: user?.name || 'Customer',
                  customer_phone: user?.phone_number || '',
                  customer_email: user?.email,
                  appointment_date: selectedDate.toISOString().split('T')[0],
                  start_time: selectedSlot.start_time,
                  notes: appointmentNotes,
                });
              }}
              className="w-full"
              disabled={!selectedSlot || createAppointmentMutation.isPending}
            >
              {createAppointmentMutation.isPending ? 'Booking...' : 'Confirm Appointment'}
            </Button>
          </div>
        </div>
      )}

      {/* Table Booking Modal */}
      {isTableBookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-background rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Book a Table</h2>
              <button
                onClick={() => setIsTableBookingModalOpen(false)}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Date Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Date</label>
              <input
                type="date"
                value={tableBookingDate.toISOString().split('T')[0]}
                onChange={(e) => setTableBookingDate(new Date(e.target.value))}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            {/* Time Selection */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-2">Start Time</label>
                <input
                  type="time"
                  value={tableBookingTime}
                  onChange={(e) => setTableBookingTime(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">End Time</label>
                <input
                  type="time"
                  value={tableBookingEndTime}
                  onChange={(e) => setTableBookingEndTime(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
            </div>

            {/* Party Size */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Party Size</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setTableBookingPartySize(Math.max(1, tableBookingPartySize - 1))}
                  className="p-2 border border-border rounded-lg hover:bg-muted"
                >
                  -
                </button>
                <span className="text-lg font-medium w-8 text-center">{tableBookingPartySize}</span>
                <button
                  onClick={() => setTableBookingPartySize(tableBookingPartySize + 1)}
                  className="p-2 border border-border rounded-lg hover:bg-muted"
                >
                  +
                </button>
                <span className="text-sm text-muted-foreground ml-2">guests</span>
              </div>
            </div>

            {/* Available Tables */}
            {tableBookingTime && tableBookingEndTime && (
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Select Table</label>
                {tablesLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Spinner className="w-6 h-6" />
                  </div>
                ) : availableTables && availableTables.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {availableTables.map((table: any) => (
                      <button
                        key={table.id}
                        onClick={() => setSelectedTable(table)}
                        className={cn(
                          'p-3 border rounded-lg text-left transition-all',
                          selectedTable?.id === table.id
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:border-primary/50'
                        )}
                      >
                        <div className="font-medium">{table.label}</div>
                        <div className="text-sm text-muted-foreground">
                          <Users className="w-3 h-3 inline mr-1" />
                          {table.capacity} seats
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No tables available for the selected time
                  </p>
                )}
              </div>
            )}

            {/* Notes */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">Special Requests (optional)</label>
              <textarea
                value={tableBookingNotes}
                onChange={(e) => setTableBookingNotes(e.target.value)}
                placeholder="Any special requests..."
                className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                rows={2}
              />
            </div>

            {/* Book Button */}
            <Button
              onClick={() => {
                if (!selectedTable) {
                  toast.error('Please select a table');
                  return;
                }
                createTableBookingMutation.mutate({
                  business_id: businessId,
                  branch_id: 1, // Default branch
                  station_id: selectedTable.id,
                  booking_date: tableBookingDate.toISOString().split('T')[0],
                  start_time: tableBookingTime,
                  end_time: tableBookingEndTime,
                  party_size: tableBookingPartySize,
                  customer_name: user?.name,
                  customer_phone: user?.phone_number,
                  customer_email: user?.email,
                  notes: tableBookingNotes,
                }, {
                  onSuccess: () => {
                    toast.success('Table booked successfully!');
                    setIsTableBookingModalOpen(false);
                    setSelectedTable(null);
                    setTableBookingNotes('');
                  },
                  onError: (error: any) => {
                    toast.error(error.message || 'Failed to book table');
                  },
                });
              }}
              className="w-full"
              disabled={!selectedTable || createTableBookingMutation.isPending}
            >
              {createTableBookingMutation.isPending ? 'Booking...' : 'Confirm Table Booking'}
            </Button>
          </div>
        </div>
      )}

      {/* Show/Theatre Booking Modal */}
      {isShowBookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-background rounded-2xl shadow-xl max-w-2xl w-full p-6 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {selectedShow ? `Select Seats - ${selectedShow.name}` : 'Select a Show'}
              </h2>
              <button
                onClick={() => {
                  setIsShowBookingModalOpen(false);
                  setSelectedShow(null);
                  setSelectedSeatIds([]);
                }}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!selectedShow ? (
              <>
                {/* Date Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Date</label>
                  <input
                    type="date"
                    value={showBookingDate.toISOString().split('T')[0]}
                    onChange={(e) => setShowBookingDate(new Date(e.target.value))}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                {/* Shows List */}
                <div className="space-y-3">
                  {showsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Spinner className="w-6 h-6" />
                    </div>
                  ) : shows && shows.length > 0 ? (
                    shows.map((show: any) => (
                      <button
                        key={show.id}
                        onClick={() => setSelectedShow(show)}
                        className="w-full p-4 border border-border rounded-lg hover:border-primary/50 hover:bg-muted/50 transition-all text-left"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium">{show.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {show.start_time} - {show.end_time}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">₹{show.base_price}</p>
                            <p className="text-xs text-muted-foreground">
                              {show.available_seats}/{show.total_seats} seats
                            </p>
                          </div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <p className="text-center text-muted-foreground py-8">
                      No shows available for this date
                    </p>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Back to shows */}
                <button
                  onClick={() => {
                    setSelectedShow(null);
                    setSelectedSeatIds([]);
                  }}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to shows
                </button>

                {/* Show Info */}
                <div className="mb-4 p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{selectedShow.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {showBookingDate.toLocaleDateString()} • {selectedShow.start_time}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">Base price: ₹{selectedShow.base_price}</p>
                    </div>
                  </div>
                </div>

                {/* Seat Map */}
                {seatsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Spinner className="w-6 h-6" />
                  </div>
                ) : showSeats && showSeats.length > 0 ? (
                  (() => {
                    // Convert flat seats array to sections format
                    const seatsByRow: Record<string, any[]> = {};
                    showSeats.forEach((s: any) => {
                      const rowLabel = s.row_label || 'A';
                      if (!seatsByRow[rowLabel]) {
                        seatsByRow[rowLabel] = [];
                      }
                      seatsByRow[rowLabel].push(s);
                    });
                    // Sort seats in each row by column
                    Object.keys(seatsByRow).forEach((row) => {
                      seatsByRow[row].sort((a: any, b: any) => (a.col_number || 0) - (b.col_number || 0));
                    });
                    // Create cells for each row
                    const cells: Record<string, { id: string; label: string; kind: 'seat'; isBlank: boolean }[]> = {};
                    Object.entries(seatsByRow).forEach(([rowLabel, seats]) => {
                      cells[rowLabel] = seats.map((s: any) => ({
                        id: String(s.station_id),
                        label: `${s.col_number || ''}`,
                        kind: 'seat' as const,
                        isBlank: false,
                      }));
                    });
                    // Get booked seat IDs
                    const bookedIds = showSeats
                      .filter((s: any) => s.status === 'sold' || s.status === 'reserved' || s.status === 'blocked')
                      .map((s: any) => String(s.station_id));
                    const sections: StationSection[] = [{
                      title: selectedShow.name,
                      color: '#3b82f6',
                      price: selectedShow.base_price,
                      cells,
                    }];
                    return (
                      <div className="bg-gray-900 rounded-lg p-4">
                        <StationLayoutSelect
                          sections={sections}
                          selectedCellIds={selectedSeatIds}
                          onSelectionChange={setSelectedSeatIds}
                          maxSelections={10}
                          bookedCellIds={bookedIds}
                          mode="multiple"
                          showScreen={true}
                          showLegend={true}
                          showSelectedLabel={true}
                        />
                      </div>
                    );
                  })()
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No seats available for this show
                  </p>
                )}

                {/* Selected Seats Summary */}
                {selectedSeatIds.length > 0 && (
                  <div className="mt-4 p-3 bg-primary/10 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {selectedSeatIds.length} seat{selectedSeatIds.length > 1 ? 's' : ''} selected
                      </span>
                      <span className="font-medium">
                        ₹{(selectedSeatIds.length * (selectedShow.base_price || 0)).toFixed(0)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Reserve Button */}
                <Button
                  onClick={() => {
                    if (selectedSeatIds.length === 0) {
                      toast.error('Please select at least one seat');
                      return;
                    }
                    reserveSeatsMutation.mutate({
                      showId: selectedShow.id,
                      request: {
                        seat_ids: selectedSeatIds.map((id) => parseInt(id, 10)),
                        reservation_minutes: 15, // 15 minute reservation window
                      },
                    }, {
                      onSuccess: () => {
                        toast.success('Seats reserved successfully!');
                        setIsShowBookingModalOpen(false);
                        setSelectedShow(null);
                        setSelectedSeatIds([]);
                      },
                      onError: (error: any) => {
                        toast.error(error.message || 'Failed to reserve seats');
                      },
                    });
                  }}
                  className="w-full mt-4"
                  disabled={selectedSeatIds.length === 0 || reserveSeatsMutation.isPending}
                >
                  {reserveSeatsMutation.isPending ? 'Reserving...' : 'Reserve Seats'}
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

