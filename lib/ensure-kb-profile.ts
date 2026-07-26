import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { KB } from '@/lib/kb-tables';
import { oneIdFromAuthUser } from '@/lib/oneid';

/** Upsert the Kanba profile projection for a shared OneID / One OS auth user. */
export async function ensureKbProfile(user: User) {
  const identity = oneIdFromAuthUser(user);

  const { error } = await supabase.from(KB.profiles).upsert(
    {
      id: identity.userId,
      email: identity.email,
      full_name: identity.displayName,
      avatar_url: identity.avatarUrl,
      one_id: identity.oneId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  if (error) {
    console.error('ensureKbProfile failed', error);
  }
}
