/**
 * OWeb control-plane helpers for constellation satellites.
 * Identity = OneID (see docs/ONEID_ECOSYSTEM_MASTER_PLAN.md).
 */

export function getOwebUrl(): string {
  return (
    process.env.NEXT_PUBLIC_OWEB_URL ||
    process.env.OWEB_URL ||
    'https://oweb.one'
  ).replace(/\/$/, '');
}

/** Sign in with OneID on OWeb, then land on the App Store (launch Kanba via SSO). */
export function getOwebContinueUrl(): string {
  const redirect = encodeURIComponent('/apps');
  return `${getOwebUrl()}/login?redirect=${redirect}`;
}

/** Create a OneID on OWeb (not a Kanba-only account). */
export function getOwebSignupUrl(): string {
  return `${getOwebUrl()}/signup`;
}

/** Manage OneID / personal account on OWeb. */
export function getOwebAccountUrl(): string {
  return `${getOwebUrl()}/account`;
}

/** App Store / SSO app_id for this satellite. */
export const OWEB_APP_ID = 'kanba';
