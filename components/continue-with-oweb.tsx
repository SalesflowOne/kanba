'use client';

import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

type ContinueWithOwebProps = {
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  /** Prefer in-app OneID sign-in on Kanba (shared auth) — stays on this origin. */
  label?: string;
};

/**
 * Continues with the shared OneID / OWeb auth **on Kanba**.
 * Does not navigate to oweb.one (that left users stuck on the App Store).
 */
export function ContinueWithOweb({
  disabled,
  loading,
  className,
  label = 'Sign in to Kanba',
}: ContinueWithOwebProps) {
  const router = useRouter();

  return (
    <Button
      type="button"
      className={className ?? 'w-full'}
      disabled={disabled || loading}
      onClick={() => {
        router.push('/login');
      }}
    >
      {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      {label}
    </Button>
  );
}
