'use client';

/**
 * Reward Points Management
 * Admin view for managing reward points
 */

import { useState } from 'react';
import { Card, Button, Input } from '@mot/ui';
import { Search, RefreshCw, Award, TrendingUp, TrendingDown, Plus, Minus } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionService } from '@mot/api-client';

export default function RewardsPage() {
  const queryClient = useQueryClient();
  const [accountType, setAccountType] = useState<string>('business');
  const [accountId, setAccountId] = useState<string>('');
  const [balance, setBalance] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [adjustPoints, setAdjustPoints] = useState<string>('');
  const [adjustDescription, setAdjustDescription] = useState<string>('');

  const adjustMutation = useMutation({
    mutationFn: (data: { account_type: string; account_id: number; points: number; description: string }) =>
      subscriptionService.adminAdjustRewardPoints(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-rewards'] });
      lookupBalance();
      setAdjustPoints('');
      setAdjustDescription('');
    },
  });

  const lookupBalance = async () => {
    if (!accountId) return;
    setIsLoading(true);
    try {
      const data = await subscriptionService.adminGetRewardPointsBalance(accountType, Number(accountId));
      setBalance(data);
    } catch (error) {
      setBalance(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdjust = (isPositive: boolean) => {
    if (!accountId || !adjustPoints || !adjustDescription) return;
    const points = isPositive ? Number(adjustPoints) : -Number(adjustPoints);
    adjustMutation.mutate({
      account_type: accountType,
      account_id: Number(accountId),
      points,
      description: adjustDescription,
    });
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Reward Points</h1>
          <p className="text-muted-foreground mt-1">
            Manage and adjust reward points for businesses and users
          </p>
        </div>

        {/* Lookup Section */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Lookup Balance</h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
              className="px-4 py-2 border border-border rounded-lg bg-background"
            >
              <option value="business">Business</option>
              <option value="user">User</option>
            </select>
            <div className="flex-1">
              <Input
                placeholder={`Enter ${accountType} ID...`}
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                type="number"
              />
            </div>
            <Button onClick={lookupBalance} disabled={!accountId || isLoading}>
              <Search className="w-4 h-4 mr-2" />
              Lookup
            </Button>
          </div>

          {/* Balance Display */}
          {balance && (
            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <Award className="w-6 h-6 mx-auto mb-2 text-primary" />
                <p className="text-2xl font-bold">{balance.available_points}</p>
                <p className="text-sm text-muted-foreground">Available</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <TrendingUp className="w-6 h-6 mx-auto mb-2 text-green-500" />
                <p className="text-2xl font-bold">{balance.lifetime_earned}</p>
                <p className="text-sm text-muted-foreground">Lifetime Earned</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <TrendingDown className="w-6 h-6 mx-auto mb-2 text-orange-500" />
                <p className="text-2xl font-bold">{balance.lifetime_redeemed}</p>
                <p className="text-sm text-muted-foreground">Redeemed</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <RefreshCw className="w-6 h-6 mx-auto mb-2 text-blue-500" />
                <p className="text-2xl font-bold">{balance.pending_points}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          )}
        </Card>

        {/* Adjust Points Section */}
        {balance && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Adjust Points</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Points Amount</label>
                <Input
                  placeholder="Enter points amount..."
                  value={adjustPoints}
                  onChange={(e) => setAdjustPoints(e.target.value)}
                  type="number"
                  min="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <Input
                  placeholder="Reason for adjustment..."
                  value={adjustDescription}
                  onChange={(e) => setAdjustDescription(e.target.value)}
                />
              </div>
              <div className="flex gap-4">
                <Button
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={() => handleAdjust(true)}
                  disabled={!adjustPoints || !adjustDescription || adjustMutation.isPending}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Points
                </Button>
                <Button
                  className="flex-1 bg-red-600 hover:bg-red-700"
                  onClick={() => handleAdjust(false)}
                  disabled={!adjustPoints || !adjustDescription || adjustMutation.isPending}
                >
                  <Minus className="w-4 h-4 mr-2" />
                  Deduct Points
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

