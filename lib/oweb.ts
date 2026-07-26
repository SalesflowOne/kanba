/** OWeb control-plane helpers for constellation satellites. */

export function getOwebUrl(): string {
  return (
    process.env.NEXT_PUBLIC_OWEB_URL ||
    process.env.OWEB_URL ||
    'https://oweb.one'
  ).replace(/\/$/, '');
}

/** Sign in on OWeb, then land on the App Store (launch Kanba via SSO). */
export function getOwebContinueUrl(): string {
  const redirect = encodeURIComponent('/apps');
  return `${getOwebUrl()}/login?redirect=${redirect}`;
}

/** Create a new identity on OWeb (not a Kanba-only account). */
export function getOwebSignupUrl(): string {
  return `${getOwebUrl()}/signup`;
}

export const OWEB_APP_ID = 'kanba';
