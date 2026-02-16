'use client';

/**
 * My Feedback Page
 * View user's submitted feedback with stats and timeline
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Star, MessageSquare, ThumbsUp, HelpCircle, AlertCircle, Clock, CheckCircle, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FeedbackList, FeedbackItem, FeedbackFilters, Card, Badge, cn } from '@mot/ui';
import { feedbackService } from '@mot/api-client';

export default function MyFeedbackPage() {
  const router = useRouter();
  const [filters, setFilters] = useState<FeedbackFilters>({});
  const [activeTab, setActiveTab] = useState<'all' | 'timeline'>('all');

  const { data: feedbackData, isLoading } = useQuery({
    queryKey: ['myFeedback', filters],
    queryFn: async () => {
      const params: any = {};
      if (filters.status) params.status = filters.status;
      if (filters.type) params.feedback_type = filters.type;
      if (filters.search) params.search = filters.search;
      return await feedbackService.getMyFeedback(params);
    },
  });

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

  // Calculate stats
  const stats = {
    total: feedbackItems.length,
    avgRating: feedbackItems.filter(f => f.overallRating).reduce((sum, f) => sum + (f.overallRating || 0), 0) / (feedbackItems.filter(f => f.overallRating).length || 1),
    byType: {
      suggestion: feedbackItems.filter(f => f.feedbackType === 'suggestion').length,
      compliment: feedbackItems.filter(f => f.feedbackType === 'compliment').length,
      complaint: feedbackItems.filter(f => f.feedbackType === 'complaint').length,
      question: feedbackItems.filter(f => f.feedbackType === 'question').length,
    },
    byStatus: {
      pending: feedbackItems.filter(f => f.status === 'pending').length,
      resolved: feedbackItems.filter(f => f.status === 'resolved').length,
      in_review: feedbackItems.filter(f => f.status === 'in_review').length,
    },
    withResponses: feedbackItems.filter(f => (f.responsesCount ?? 0) > 0).length,
  };

  // Rating distribution
  const ratingDistribution = [5, 4, 3, 2, 1].map(rating => ({
    rating,
    count: feedbackItems.filter(f => f.overallRating === rating).length,
    percentage: (feedbackItems.filter(f => f.overallRating === rating).length / (feedbackItems.filter(f => f.overallRating).length || 1)) * 100,
  }));

	  const handleItemClick = (_item: FeedbackItem) => {
	    // Navigate or show details in future; currently a no-op to keep UI responsive
	  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'suggestion': return <TrendingUp className="w-4 h-4" />;
      case 'compliment': return <ThumbsUp className="w-4 h-4" />;
      case 'complaint': return <AlertCircle className="w-4 h-4" />;
      case 'question': return <HelpCircle className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'in_review': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'pending': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 py-4 lg:px-8">
        <div className="container mx-auto flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2 hover:bg-muted rounded-lg transition-colors" aria-label="Go back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl lg:text-2xl font-bold">My Feedback</h1>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 lg:px-8 py-6 space-y-6">
        {/* Stats Cards */}
        {!isLoading && feedbackItems.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10"><MessageSquare className="w-5 h-5 text-primary" /></div>
                <div><p className="text-2xl font-bold">{stats.total}</p><p className="text-sm text-muted-foreground">Total Feedback</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-yellow-500/10"><Star className="w-5 h-5 text-yellow-500" /></div>
                <div><p className="text-2xl font-bold">{stats.avgRating.toFixed(1)}</p><p className="text-sm text-muted-foreground">Avg Rating</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10"><CheckCircle className="w-5 h-5 text-emerald-500" /></div>
                <div><p className="text-2xl font-bold">{stats.byStatus.resolved}</p><p className="text-sm text-muted-foreground">Resolved</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10"><MessageSquare className="w-5 h-5 text-blue-500" /></div>
                <div><p className="text-2xl font-bold">{stats.withResponses}</p><p className="text-sm text-muted-foreground">With Responses</p></div>
              </div>
            </Card>
          </div>
        )}

        {/* Rating Distribution */}
        {!isLoading && feedbackItems.some(f => f.overallRating) && (
          <Card className="p-4">
            <h3 className="font-semibold mb-4">Your Rating Distribution</h3>
            <div className="space-y-2">
              {ratingDistribution.map(({ rating, count, percentage }) => (
                <div key={rating} className="flex items-center gap-3">
                  <span className="w-8 text-sm font-medium">{rating} ★</span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-yellow-500 rounded-full transition-all" style={{ width: `${percentage}%` }} />
                  </div>
                  <span className="w-8 text-sm text-muted-foreground">{count}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border">
          {[{ key: 'all', label: 'All Feedback' }, { key: 'timeline', label: 'Timeline View' }].map(({ key, label }) => (
            <button key={key} onClick={() => setActiveTab(key as any)}
              className={cn('px-4 py-2 border-b-2 transition-colors', activeTab === key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
              {label}
            </button>
          ))}
        </div>

        {/* All Feedback Tab */}
        {activeTab === 'all' && (
          <FeedbackList items={feedbackItems} isLoading={isLoading} filters={filters} onFilterChange={setFilters} onItemClick={handleItemClick} showFilters={true} emptyMessage="You haven't submitted any feedback yet." />
        )}

        {/* Timeline Tab */}
        {activeTab === 'timeline' && (
          <div className="relative">
            {isLoading ? (
              <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
            ) : feedbackItems.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No feedback submitted yet</div>
            ) : (
              <div className="space-y-4">
                {feedbackItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((item, idx) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', getStatusColor(item.status))}>{getTypeIcon(item.feedbackType)}</div>
                      {idx < feedbackItems.length - 1 && <div className="w-0.5 flex-1 bg-border mt-2" />}
                    </div>
                    <Card className="flex-1 p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleItemClick(item)}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-medium">{item.subject || item.feedbackType}</h4>
                          <p className="text-sm text-muted-foreground">{item.businessName}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.overallRating && (<div className="flex items-center gap-1 text-yellow-500"><Star className="w-4 h-4 fill-current" /><span className="font-medium">{item.overallRating}</span></div>)}
                          <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{item.message}</p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDate(item.createdAt)}</span>
                        {(item.responsesCount ?? 0) > 0 && <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{item.responsesCount} responses</span>}
                      </div>
                    </Card>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

