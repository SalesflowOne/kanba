import { createClient } from '@supabase/supabase-js';

/**
 * Shared One OS / OWeb Supabase Auth (OneID).
 * Prefer auth.oweb.one custom domain; fall back to project URL.
 * storageKey matches OWeb (`ao-supabase-auth`) so same-browser SSO
 * can share session storage when domains allow it; cross-domain launches
 * use /sso?launch_token=… from the OWeb App Store.
 * See docs/ONEID_ECOSYSTEM_MASTER_PLAN.md.
 */
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  '';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  '';

const isBrowser = typeof window !== 'undefined';

export const supabase = createClient(supabaseUrl || 'https://auth.oweb.one', supabaseAnonKey || 'public-anon-key', {
  auth: {
    persistSession: isBrowser,
    autoRefreshToken: isBrowser,
    detectSessionInUrl: isBrowser,
    storage: isBrowser ? window.localStorage : undefined,
    storageKey: 'ao-supabase-auth',
  },
});

export type Database = {
  public: {
    Tables: {
      kb_profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          subscription_status: 'free' | 'pro' | null;
          stripe_customer_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          subscription_status?: 'free' | 'pro' | null;
          stripe_customer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          subscription_status?: 'free' | 'pro' | null;
          stripe_customer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
};
