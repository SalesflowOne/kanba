import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { KB } from '@/lib/kb-tables';

/** Upsert the Kanba profile row for a shared One OS auth user. */
export async function ensureKbProfile(user: User) {
  const email = user.email || '';
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.display_name ||
    user.user_metadata?.name ||
    null;
  const avatarUrl =
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    null;

  const { error } = await supabase.from(KB.profiles).upsert(
    {
      id: user.id,
      email,
      full_name: fullName,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  if (error) {
    console.error('ensureKbProfile failed', error);
  }
}
