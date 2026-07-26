'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ensureKbProfile } from '@/lib/ensure-kb-profile';

function SsoRedeem() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const launchToken = searchParams.get('launch_token');
    if (!launchToken) {
      setError('Missing launch token');
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch('/api/oweb/sso', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ launch_token: launchToken }),
        });
        const body = await res.json();
        if (!res.ok) {
          throw new Error(body.error || 'SSO failed');
        }

        const { error: sessionError } = await supabase.auth.setSession({
          access_token: body.access_token,
          refresh_token: body.refresh_token || '',
        });
        if (sessionError) throw sessionError;

        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await ensureKbProfile(user);
          if (body.org_id) {
            try {
              sessionStorage.setItem('oweb_workspace_id', body.org_id);
            } catch {
              /* ignore */
            }
          }
        }

        if (!cancelled) {
          router.replace('/dashboard');
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || 'Could not complete OWeb sign-in');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">OWeb sign-in failed</h1>
        <p className="text-muted-foreground max-w-md">{error}</p>
        <a href="/login" className="underline text-sm">
          Continue to login
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-2 p-6">
      <p className="text-sm text-muted-foreground">Signing you in with OWeb…</p>
    </div>
  );
}

export default function SsoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <SsoRedeem />
    </Suspense>
  );
}
