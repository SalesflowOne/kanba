'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/components/user-provider';
import { toast } from 'sonner';
import { Crown, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  subscription_status: 'free' | 'pro' | null;
}

interface Subscription {
  subscription_status: string;
  price_id: string | null;
  current_period_end: number | null;
  cancel_at_period_end: boolean;
  payment_method_brand: string | null;
  payment_method_last4: string | null;
}

export default function BillingPage() {
  const { user } = useUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    checkUser();
  }, [user, router]);

  const checkUser = async () => {
    if (!user) return;
    
    try {
      const { data: profile } = await supabase
        .from('kb_profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      setProfile(profile);

      const { data: subscriptionData } = await supabase
        .from('kb_stripe_user_subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      setSubscription(subscriptionData);
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to load billing information');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full w-full">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
    );
  }

  const isActive = subscription?.subscription_status === 'active';

  return (
    <>
    <div className="sm:mx-60">
      <div className="mb-8">
        <h1 className="text-xl font-semibold">Billing & Subscription</h1>
        <p className="text-muted-foreground">
          Plan limits are disabled while Kanba is used as a foundation
        </p>
      </div>
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Crown className="h-5 w-5 mr-2" />
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isActive ? (
            <div className="space-y-2">
              <Badge variant="default">Active subscription on file</Badge>
              <p className="text-sm text-muted-foreground">
                Stripe checkout is parked for now. Feature gates no longer depend on this plan.
              </p>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="mb-4">
                <Badge variant="secondary">Foundation</Badge>
              </div>
              <h3 className="text-lg font-semibold mb-2">All features unlocked</h3>
              <p className="text-muted-foreground mb-4">
                Unlimited projects, bookmarks, and team features are available without an upgrade.
                Billing can be rewired later when the product is rebuilt.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
      {profile && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <p>
                Signed in as {profile.email}. Subscription status in the database is{' '}
                <span className="capitalize">{profile.subscription_status || 'free'}</span>,
                but the app no longer enforces plan limits.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
      </div>
    </>
  );
}
