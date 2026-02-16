/**
 * Customer Profile Page
 * Profile, Security, and Preferences management
 * 
 * Responsive Design:
 * Mobile (50%): Single column, stacked tabs, compact forms
 * Tablet (20%): Single column with more spacing
 * Desktop (30%): Two-column layout, sidebar tabs, larger forms
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Lock, ArrowLeft, Save, Mail, Phone, Eye, EyeOff, Gift, Star, Award, TrendingUp } from 'lucide-react';
import { CustomerGuard } from '@/components/CustomerGuard';
import { Button, MediaUpload } from '@mot/ui';
import { useAuth } from '@mot/auth';
import { cn } from '@mot/ui/lib/utils';
import { mediaService, entityMediaService, customerService, enhancedLoyaltyService } from '@mot/api-client';
import { toast } from 'sonner';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';

// Helper function to generate gradient from name
function generateGradient(str: string): string {
  if (!str) return 'linear-gradient(135deg, hsl(200, 70%, 60%), hsl(220, 70%, 50%))';
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash;
  }
  const hue1 = Math.abs(hash % 360);
  const hue2 = Math.abs((hash * 2) % 360);
  return `linear-gradient(135deg, hsl(${hue1}, 70%, 60%), hsl(${hue2}, 70%, 50%))`;
}

type TabType = 'profile' | 'security' | 'rewards';

export default function ProfilePage() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [successMessage, setSuccessMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Fetch customer loyalty data
  const { data: loyaltyData, isLoading: loadingLoyalty } = useQuery({
    queryKey: ['customer-loyalty', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      try {
        return await enhancedLoyaltyService.getCustomerLoyalty(Number(user.id));
      } catch {
        return [];
      }
    },
    enabled: !!user?.id,
  });

  // Profile form data - Initialize with empty values to avoid hydration mismatch
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    profileImage: null as string | null,
  });

  // Populate form data from user after component mounts (client-side only)
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone_number || '',
        profileImage: null,
      });
    }
  }, [user]);

  // Image upload state
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = async (file: File) => {
    try {
      setIsUploading(true);
      setUploadProgress(0);

      // Upload file to media service
      const response = await mediaService.uploadFile({
        file,
        is_public: true,
        metadata: { entity_type: 'user', entity_id: user?.id },
        onProgress: (progress) => setUploadProgress(progress),
      });

      // Create entity_media association
      if (user?.id) {
        await entityMediaService.createEntityMedia({
          entity_type: 'user',
          entity_id: Number(user.id),
          media_id: response.id,
          is_primary: true,
          sort_order: 0,
        });
      }

      // Convert relative URL to absolute URL
      const fileUrl = response.file_url;
      const absoluteUrl = fileUrl.startsWith('http')
        ? fileUrl
        : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;

      setProfileData({ ...profileData, profileImage: absoluteUrl });
      toast.success('Profile image uploaded successfully');
    } catch (error) {
      console.error('Failed to upload image:', error);
      toast.error('Failed to upload profile image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageRemove = () => {
    setProfileData({ ...profileData, profileImage: null });
  };

  // Security form data
  const [securityData, setSecurityData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleBack = () => router.back();

  // Profile update mutation
  const profileMutation = useMutation({
    mutationFn: async (data: { name?: string; phone?: string }) => {
      return await customerService.updateProfile(data);
    },
    onSuccess: (data) => {
      // Update auth store with new user data
      if (data) {
        updateUser({
          name: data.name,
          phone_number: data.phone_number,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['customer-profile'] });
      setSuccessMessage('Profile updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
    onError: (error: any) => {
      console.error('Failed to update profile:', error);
      toast.error(error?.message || 'Failed to update profile');
    },
  });

  const handleProfileSave = async () => {
    profileMutation.mutate({
      name: profileData.name,
      phone: profileData.phone,
    });
  };

  // Password change mutation
  const passwordMutation = useMutation({
    mutationFn: async (data: { current_password: string; new_password: string }) => {
      return await customerService.changePassword(data);
    },
    onSuccess: () => {
      setSuccessMessage('Password changed successfully!');
      setSecurityData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccessMessage(''), 3000);
    },
    onError: (error: any) => {
      console.error('Failed to change password:', error);
      toast.error(error?.message || 'Failed to change password');
    },
  });

  const handlePasswordChange = async () => {
    if (securityData.newPassword !== securityData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    passwordMutation.mutate({
      current_password: securityData.currentPassword,
      new_password: securityData.newPassword,
    });
  };

  const tabs = [
    { id: 'profile' as const, label: 'Profile', icon: User },
    { id: 'rewards' as const, label: 'Rewards', icon: Gift },
    { id: 'security' as const, label: 'Security', icon: Lock },
  ];

  return (
    <CustomerGuard>
      <div className="min-h-screen bg-background pb-6 lg:pb-8">
        {/* Header - Responsive */}
        <div className="sticky top-0 z-10 bg-background border-b border-border shadow-sm">
          <div className="container mx-auto px-4 lg:px-8 py-4 lg:py-6">
            <div className="flex items-center gap-3 lg:gap-4">
              <button
                onClick={handleBack}
                className="p-2 lg:p-3 hover:bg-muted rounded-full transition-colors touch-manipulation"
                aria-label="Go back"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                <ArrowLeft className="h-5 w-5 lg:h-6 lg:w-6" />
              </button>
              <div className="flex-1">
                <h1 className="text-xl lg:text-2xl xl:text-3xl font-bold">
                  <span className="md:hidden">Profile</span>
                  <span className="hidden md:inline">Profile & Settings</span>
                </h1>
                <p className="text-sm lg:text-base text-muted-foreground hidden lg:block">
                  Manage your account information and preferences
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="container mx-auto px-4 lg:px-8 mt-6">
            <div className="rounded-lg lg:rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 lg:p-6">
              <p className="font-medium text-emerald-500">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Content - Responsive Layout */}
        <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
            {/* Left Column - Tabs (Desktop Sidebar, Mobile Horizontal) */}
            <aside className="lg:col-span-1">
              {/* Mobile: Horizontal Tabs */}
              <div className="lg:hidden bg-card border border-border rounded-lg p-2 mb-6">
                <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all touch-manipulation",
                        activeTab === tab.id
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      )}
                      style={{ minHeight: '44px' }}
                    >
                      <tab.icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Desktop: Vertical Tabs */}
              <div className="hidden lg:block bg-card border border-border rounded-xl p-2 sticky top-32">
                <div className="space-y-1">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium transition-all",
                        activeTab === tab.id
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:bg-muted'
                      )}
                    >
                      <tab.icon className="h-5 w-5" />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Right Column - Content */}
            <div className="lg:col-span-3">
              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm">
                  <h2 className="text-xl lg:text-2xl font-semibold mb-6">Personal Information</h2>

                  <div className="space-y-4 lg:space-y-6">
                    {/* Profile Image */}
                    <div>
                      <label className="block text-sm lg:text-base font-medium mb-3">Profile Picture</label>
                      <MediaUpload
                        value={profileData.profileImage}
                        onChange={handleImageUpload}
                        onRemove={handleImageRemove}
                        progress={uploadProgress}
                        isUploading={isUploading}
                        shape="circle"
                        compact
                        fallbackGradient={generateGradient(profileData.name || 'User')}
                        fallbackText={profileData.name || 'User'}
                        placeholder="Upload your profile picture"
                        accept="image/*"
                        maxSizeMB={5}
                      />
                    </div>

                    {/* Name */}
                    <div>
                      <label className="block text-sm lg:text-base font-medium mb-2">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <input
                          type="text"
                          value={profileData.name}
                          onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                          className="w-full pl-10 pr-4 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base"
                          placeholder="Enter your name"
                          style={{ minHeight: '48px' }}
                        />
                      </div>
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-sm lg:text-base font-medium mb-2">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <input
                          type="email"
                          value={profileData.email}
                          onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                          className="w-full pl-10 pr-4 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base"
                          placeholder="Enter your email"
                          style={{ minHeight: '48px' }}
                        />
                      </div>
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-sm lg:text-base font-medium mb-2">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <input
                          type="tel"
                          value={profileData.phone}
                          onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                          className="w-full pl-10 pr-4 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base"
                          placeholder="Enter your phone"
                          style={{ minHeight: '48px' }}
                        />
                      </div>
                    </div>

                    {/* Save Button */}
                    <Button
                      onClick={handleProfileSave}
                      disabled={profileMutation.isPending}
                      className="w-full sm:w-auto"
                      style={{ minHeight: '48px' }}
                    >
                      <Save className="h-5 w-5 mr-2" />
                      {profileMutation.isPending ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </div>
              )}

              {/* Rewards Tab */}
              {activeTab === 'rewards' && (
                <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm">
                  <h2 className="text-xl lg:text-2xl font-semibold mb-6">My Rewards</h2>

                  {loadingLoyalty && (
                    <div className="flex justify-center py-12">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                    </div>
                  )}

                  {!loadingLoyalty && (!loyaltyData || loyaltyData.length === 0) && (
                    <div className="text-center py-12">
                      <Gift className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Rewards Yet</h3>
                      <p className="text-muted-foreground">
                        Start ordering from businesses to earn loyalty points and rewards!
                      </p>
                    </div>
                  )}

                  {!loadingLoyalty && loyaltyData && loyaltyData.length > 0 && (
                    <div className="space-y-4">
                      {loyaltyData.map((loyalty: any) => (
                        <div
                          key={loyalty.id}
                          className="border border-border rounded-xl p-4 lg:p-6 hover:border-primary/50 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="font-semibold text-lg">Program #{loyalty.program_id}</h3>
                              <p className="text-sm text-muted-foreground">
                                Member since {new Date(loyalty.joined_at).toLocaleDateString()}
                              </p>
                            </div>
                            {loyalty.tier && (
                              <div className="flex items-center gap-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                                <Award className="h-4 w-4" />
                                {loyalty.tier}
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg p-4 text-center">
                              <div className="flex items-center justify-center gap-1 text-2xl font-bold text-primary">
                                <Star className="h-5 w-5" />
                                {loyalty.points_balance?.toLocaleString() || 0}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">Available Points</p>
                            </div>
                            <div className="bg-muted/50 rounded-lg p-4 text-center">
                              <div className="flex items-center justify-center gap-1 text-2xl font-bold">
                                <TrendingUp className="h-5 w-5 text-green-500" />
                                {loyalty.lifetime_points?.toLocaleString() || 0}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">Lifetime Points</p>
                            </div>
                            {loyalty.last_activity && (
                              <div className="bg-muted/50 rounded-lg p-4 text-center col-span-2 lg:col-span-1">
                                <div className="text-lg font-semibold">
                                  {new Date(loyalty.last_activity).toLocaleDateString()}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">Last Activity</p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Security Tab */}
              {activeTab === 'security' && (
                <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-8 shadow-sm">
                  <h2 className="text-xl lg:text-2xl font-semibold mb-6">Change Password</h2>

                  <div className="space-y-4 lg:space-y-6">
                    {/* Current Password */}
                    <div>
                      <label className="block text-sm lg:text-base font-medium mb-2">Current Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={securityData.currentPassword}
                          onChange={(e) => setSecurityData({ ...securityData, currentPassword: e.target.value })}
                          className="w-full pl-10 pr-12 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base"
                          placeholder="Enter current password"
                          style={{ minHeight: '48px' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>

                    {/* New Password */}
                    <div>
                      <label className="block text-sm lg:text-base font-medium mb-2">New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={securityData.newPassword}
                          onChange={(e) => setSecurityData({ ...securityData, newPassword: e.target.value })}
                          className="w-full pl-10 pr-4 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base"
                          placeholder="Enter new password"
                          style={{ minHeight: '48px' }}
                        />
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label className="block text-sm lg:text-base font-medium mb-2">Confirm New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={securityData.confirmPassword}
                          onChange={(e) => setSecurityData({ ...securityData, confirmPassword: e.target.value })}
                          className="w-full pl-10 pr-4 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base"
                          placeholder="Confirm new password"
                          style={{ minHeight: '48px' }}
                        />
                      </div>
                    </div>

                    {/* Change Password Button */}
                    <Button
                      onClick={handlePasswordChange}
                      disabled={passwordMutation.isPending}
                      className="w-full sm:w-auto"
                      style={{ minHeight: '48px' }}
                    >
                      <Save className="h-5 w-5 mr-2" />
                      {passwordMutation.isPending ? 'Changing...' : 'Change Password'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </CustomerGuard>
  );
}
