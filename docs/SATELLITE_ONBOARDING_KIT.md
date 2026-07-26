# Satellite Onboarding Kit — OWeb Constellation

> Join the constellation without inventing a second account or wallet.  
> Canonical identity rules: [`ONEID_ECOSYSTEM_MASTER_PLAN.md`](./ONEID_ECOSYSTEM_MASTER_PLAN.md)

## Checklist

1. **Shared Auth** — Point your Supabase client at One OS (`auth.oweb.one`). Prefer session storage key `ao-supabase-auth` when sharing cookies/domains.
2. **Namespace tables** — Prefix domain data (`kb_*`, `sp_*`, `yourapp_*`). Never collide with `ao_*` or Gabriel `profiles`.
3. **Local profile projection** — Upsert `{prefix}_profiles` on first auth (`id = auth.users.id`). Do **not** add a global `auth.users` trigger into your app tables.
4. **OneID handle** — Read `user_metadata.one_id` or `one_id_profiles`; cache on the local profile. Never invent a second username.
5. **Product sign-in → app return (Google-style)** — Each app has `/login`. After auth, enter **that app’s** flow (`/dashboard`). Optional central picker: `oweb.one/login?launch={app_id}` → SSO back (see `SATELLITE_AUTH_RETURN.md`).
6. **App Store registration** — Add your app to `src/lib/ecosystem-apps.ts` with `app_id`, `launchUrl`, packages-by-tier.
7. **SSO redeem** — Implement `GET /sso?launch_token=` → `POST` redeem against `ao_ecosystem_launch_tokens` (see Kanba `app/api/oweb/sso`).
8. **Entitlements** — Gate premium features via workspace package / OWeb entitlements, not a second Stripe SKU (v1).
9. **Invites** — Resource invites create/link OneID + grant **resource** roles. Default `member_kind = guest`. Do not auto-grant every constellation app.
10. **App grants** — Workspace members (non-owner/admin) need `ao_workspace_app_grants` to launch from the App Store.

## Minimal code map (reference: Kanba)

| Concern | Kanba path |
|---|---|
| Auth client | `lib/supabase.ts` |
| OneID helpers | `lib/oneid.ts` |
| Profile projection | `lib/ensure-kb-profile.ts` |
| SSO redeem | `app/api/oweb/sso/route.ts`, `app/sso/page.tsx` |
| Continue CTA | `components/continue-with-oweb.tsx` |
| Namespaced tables | `lib/kb-tables.ts`, `supabase/migrations/*kb*` |

## One OS tables you may read

| Table | Use |
|---|---|
| `one_id_profiles` | Canonical `@handle` |
| `ao_orgs` / `ao_org_members` | Workspace membership (`member_kind`) |
| `ao_workspace_app_grants` | Explicit launch grants |
| `ao_ecosystem_launch_tokens` | SSO mint/redeem |

## Email policy (D6)

| Event | Owner |
|---|---|
| New OneID | OWeb welcome |
| Resource invite | Satellite app invite email |
| Existing OneID invited | Invite only |

## Definition of done

- [ ] User can Continue with OWeb and land authenticated in your app
- [ ] No second password/account UX
- [ ] UI shows `@one_id` when claimed
- [ ] App Store launch works with package + grant rules
- [ ] Project/team invites do not unlock unrelated apps
