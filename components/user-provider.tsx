'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { ensureKbProfile } from '@/lib/ensure-kb-profile';
import { formatOneId, oneIdFromAuthUser } from '@/lib/oneid';

// User context — identity is OneID (constellation account), not a Kanba-only user
interface User {
  id: string;
  email: string;
  /** OneID handle without @ */
  one_id?: string | null;
  /** Display form, e.g. @alfred */
  one_id_display?: string | null;
  full_name?: string;
  avatar_url?: string;
}

interface UserContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}

function mapAuthUser(user: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, any>;
}): User {
  const identity = oneIdFromAuthUser(user);
  return {
    id: identity.userId,
    email: identity.email,
    one_id: identity.oneId,
    one_id_display: formatOneId(identity.oneId),
    full_name: identity.displayName || undefined,
    avatar_url: identity.avatarUrl || undefined,
  };
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Get initial user
    const getInitialUser = async () => {
      try {
        // Check if Supabase is properly initialized
        if (!supabase.auth) {
          console.warn('Supabase auth not initialized');
          setInitialized(true);
          setLoading(false);
          return;
        }
        
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const projected = await ensureKbProfile(user);
          const mapped = mapAuthUser(user);
          setUser({
            ...mapped,
            one_id: projected.oneId ?? mapped.one_id,
            one_id_display: formatOneId(projected.oneId ?? mapped.one_id),
            full_name: projected.displayName || mapped.full_name,
            avatar_url: projected.avatarUrl || mapped.avatar_url,
          });
          // If user exists, we can stop loading immediately for dashboard pages
          setLoading(false);
        }
      } catch (error) {
        console.error('Error getting initial user:', error);
      } finally {
        setInitialized(true);
      }
    };

    getInitialUser();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          // Defer profile upsert so auth callback stays non-blocking
          void ensureKbProfile(session.user).then((projected) => {
            const mapped = mapAuthUser(session.user);
            setUser({
              ...mapped,
              one_id: projected.oneId ?? mapped.one_id,
              one_id_display: formatOneId(projected.oneId ?? mapped.one_id),
              full_name: projected.displayName || mapped.full_name,
              avatar_url: projected.avatarUrl || mapped.avatar_url,
            });
          });
          setUser(mapAuthUser(session.user));
        } else {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Only show loading until auth listener is set up, or until we have user data
  const isLoading = (!initialized && !user) || (loading && !user);

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <UserContext.Provider value={{ user, loading: isLoading, signOut }}>
      {children}
    </UserContext.Provider>
  );
} 