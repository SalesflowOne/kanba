/**
 * OneID — constellation identity (our Apple ID).
 *
 * Locked by docs/ONEID_ECOSYSTEM_MASTER_PLAN.md
 * Canonical handle lives on One OS; satellites may cache a projection.
 */

/** Public handle pattern: 3–30 chars, lowercase alphanumeric + underscore. */
export const ONE_ID_PATTERN = /^[a-z][a-z0-9_]{2,29}$/;

export const ONE_ID_RESERVED = new Set([
  'admin',
  'administrator',
  'api',
  'auth',
  'help',
  'kanba',
  'null',
  'oneid',
  'oweb',
  'root',
  'support',
  'system',
  'www',
]);

export type OneIdMemberKind = 'workspace_member' | 'guest';

export type OneIdIdentity = {
  /** auth.users.id */
  userId: string;
  /** Unique handle without @ */
  oneId: string | null;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
};

/** Format handle for UI. */
export function formatOneId(handle: string | null | undefined): string | null {
  if (!handle) return null;
  const normalized = handle.replace(/^@/, '').toLowerCase();
  return normalized ? `@${normalized}` : null;
}

export function normalizeOneId(raw: string): string {
  return raw.trim().replace(/^@/, '').toLowerCase();
}

export function isValidOneId(raw: string): boolean {
  const handle = normalizeOneId(raw);
  if (!ONE_ID_PATTERN.test(handle)) return false;
  if (ONE_ID_RESERVED.has(handle)) return false;
  return true;
}

/** Read OneID handle from Supabase Auth user metadata / email local-part fallback. */
export function oneIdFromAuthUser(user: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): OneIdIdentity {
  const meta = user.user_metadata || {};
  const fromMeta =
    (typeof meta.one_id === 'string' && meta.one_id) ||
    (typeof meta.oneId === 'string' && meta.oneId) ||
    (typeof meta.username === 'string' && meta.username) ||
    null;

  const displayName =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.display_name === 'string' && meta.display_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    null;

  const avatarUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    null;

  const oneId = fromMeta ? normalizeOneId(fromMeta) : null;

  return {
    userId: user.id,
    oneId: oneId && isValidOneId(oneId) ? oneId : oneId,
    email: user.email || '',
    displayName,
    avatarUrl,
  };
}

/**
 * Invite defaults (D3/D4): Kanba project invites are guest collaborators
 * unless explicitly promoted to workspace members in OWeb.
 */
export const KANBA_INVITE_DEFAULTS = {
  memberKind: 'guest' as OneIdMemberKind,
  appId: 'kanba',
  /** Invites grant resource access only — not constellation-wide app unlocks. */
  grantsWorkspaceAppAccess: false,
} as const;
