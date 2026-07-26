/**
 * OWeb control-plane helpers for constellation satellites.
 * Identity = OneID (see docs/ONEID_ECOSYSTEM_MASTER_PLAN.md).
 *
 * Auth UX (Google-style):
 * - Product has its own `/login` → after auth, enter **this app** (`/dashboard`).
 * - Optional central OneID picker: `oweb.one/login?launch=kanba` → SSO back here.
 */

export function getOwebUrl(): string {
  return (
    process.env.NEXT_PUBLIC_OWEB_URL ||
    process.env.OWEB_URL ||
    'https://oweb.one'
  ).replace(/\/$/, '');
}

/**
 * Central OneID login that **returns into Kanba** via App Store SSO.
 * Prefer product `/login` for Kanba CTAs; use this for account-picker / control-plane entry.
 */
export function getOwebContinueUrl(): string {
  const params = new URLSearchParams({ launch: OWEB_APP_ID });
  return `${getOwebUrl()}/login?${params.toString()}`;
}

/** Create a OneID on OWeb (not a Kanba-only account). */
export function getOwebSignupUrl(): string {
  const params = new URLSearchParams({ launch: OWEB_APP_ID });
  return `${getOwebUrl()}/signup?${params.toString()}`;
}

/** Manage OneID / personal account on OWeb. */
export function getOwebAccountUrl(): string {
  return `${getOwebUrl()}/account`;
}

/** App Store / SSO app_id for this satellite. */
export const OWEB_APP_ID = 'kanba';
