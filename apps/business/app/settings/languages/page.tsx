'use client';

import { useAuth } from '@mot/auth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedI18nService } from '@mot/api-client';
import { Languages, Plus, Globe, ArrowLeft } from 'lucide-react';

import { useRouter } from 'next/navigation';
import { cn } from '@mot/ui';

/**
 * Business Languages Settings Page
 * Manage language preferences and translations for the business
 */
export default function LanguagesSettingsPage() {
  const { businessId } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Fetch available languages
  const { data: languages, isLoading: languagesLoading } = useQuery({
    queryKey: ['languages'],
    queryFn: () => enhancedI18nService.getLanguages(),
  });

  // Fetch business language settings
  const { data: businessLanguages, isLoading: bizLangLoading } = useQuery({
    queryKey: ['business-languages', businessId],
    queryFn: () => enhancedI18nService.getBusinessLanguages({ business_id: businessId ?? undefined }),
    enabled: !!businessId,
  });

  // Add language mutation
  const addLanguage = useMutation({
    mutationFn: (languageId: number) =>
      enhancedI18nService.setBusinessLanguage({
        business_id: businessId!,
        language_id: languageId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-languages', businessId] });
    },
  });

  // Toggle language active status
  const toggleLanguage = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      enhancedI18nService.updateBusinessLanguage(id, { is_active: isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-languages', businessId] });
    },
  });

  const activeLanguageIds = businessLanguages?.map((bl) => bl.language_id) || [];

  if (!businessId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-text">
        <p className="text-text-muted">No active business found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Language Settings</h1>
            <p className="text-sm text-text-muted mt-1">
              Manage languages for your business content
            </p>
          </div>
        </div>

        {/* Active Languages */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary-500" />
            Active Languages
          </h2>
          {bizLangLoading ? (
            <div className="animate-pulse space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-12 bg-muted rounded-lg" />
              ))}
            </div>
          ) : businessLanguages?.length === 0 ? (
            <p className="text-text-muted text-sm">No languages configured yet</p>
          ) : (
            <div className="space-y-2">
              {businessLanguages?.map((bl) => {
                const lang = languages?.languages?.find((l) => l.id === bl.language_id);
                return (
                  <div
                    key={bl.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-border bg-background/60"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{lang?.language_code?.toUpperCase() || '🌐'}</span>
                      <div>
                        <p className="font-medium">{lang?.language_name || 'Unknown'}</p>
                        <p className="text-xs text-text-muted">{lang?.language_code}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleLanguage.mutate({ id: bl.id, isActive: !bl.is_active })}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                        bl.is_active
                          ? 'bg-emerald-500/10 text-emerald-600'
                          : 'bg-gray-500/10 text-gray-600'
                      )}
                    >
                      {bl.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Available Languages */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Languages className="w-5 h-5 text-primary-500" />
            Add Language
          </h2>
          {languagesLoading ? (
            <div className="animate-pulse h-32 bg-muted rounded-lg" />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {languages?.languages?.filter((l) => !activeLanguageIds.includes(l.id)).map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => addLanguage.mutate(lang.id)}
                  disabled={addLanguage.isPending}
                  className="flex items-center gap-2 p-3 rounded-xl border border-border bg-background/60 hover:border-primary/50 hover:bg-primary/5 transition-colors text-left"
                >
                  <Plus className="w-4 h-4 text-primary-500" />
                  <span className="text-sm font-medium">{lang.language_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

