import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { KB } from '@/lib/kb-tables';
import { isValidOneId, normalizeOneId, oneIdFromAuthUser } from '@/lib/oneid';

/** Upsert the Kanba profile projection for a shared OneID / One OS auth user. */
export async function ensureKbProfile(user: User) {
  const identity = oneIdFromAuthUser(user);
  let oneId = identity.oneId;
  let displayName = identity.displayName;
  let avatarUrl = identity.avatarUrl;

  // Prefer canonical OneID from One OS when session metadata has none yet.
  if (!oneId || !isValidOneId(oneId)) {
    const { data } = await supabase
      .from('one_id_profiles')
      .select('one_id, display_name, avatar_url')
      .eq('user_id', user.id)
      .maybeSingle();
    if (data?.one_id) {
      oneId = normalizeOneId(data.one_id);
      if (!displayName && data.display_name) {
        displayName = data.display_name;
      }
      if (!avatarUrl && data.avatar_url) {
        avatarUrl = data.avatar_url;
      }
    }
  }

  const resolvedOneId = oneId && isValidOneId(oneId) ? oneId : null;

  const { error } = await supabase.from(KB.profiles).upsert(
    {
      id: identity.userId,
      email: identity.email,
      full_name: displayName,
      avatar_url: avatarUrl,
      one_id: resolvedOneId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  if (error) {
    console.error('ensureKbProfile failed', error);
  }

  return {
    userId: identity.userId,
    oneId: resolvedOneId,
    email: identity.email,
    displayName,
    avatarUrl,
  };
}
