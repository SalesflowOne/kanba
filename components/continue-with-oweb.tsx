'use client';

import { Button } from '@/components/ui/button';
import { getOwebContinueUrl } from '@/lib/oweb';
import { ExternalLink, Loader2 } from 'lucide-react';

type ContinueWithOwebProps = {
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  /** Prefer in-app OWeb credential sign-in; this opens the OWeb control plane. */
  label?: string;
};

/**
 * Sends the user to OWeb to use their existing constellation account,
 * then open Kanba from the App Store (SSO launch token).
 */
export function ContinueWithOweb({
  disabled,
  loading,
  className,
  label = 'Continue with OWeb',
}: ContinueWithOwebProps) {
  return (
    <Button
      type="button"
      className={className ?? 'w-full'}
      disabled={disabled || loading}
      onClick={() => {
        window.location.href = getOwebContinueUrl();
      }}
    >
      {loading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <ExternalLink className="mr-2 h-4 w-4" />
      )}
      {label}
    </Button>
  );
}
