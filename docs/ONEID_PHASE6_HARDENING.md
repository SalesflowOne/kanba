# OneID Phase 6 — Hardening Checklist

Operational follow-ups after Phases 1–5 foundations.

## Identity

- [x] Reserved handle list in `src/lib/oneid.ts` / Kanba `lib/oneid.ts`
- [ ] Abuse rate limits on `/api/v1/oneid/claim` (per IP + per user)
- [ ] Handle change cooldown (e.g. 30 days) after first claim
- [ ] Backfill nudge banner for users without `one_id_profiles` row

## Membership & grants

- [x] `ao_org_members.member_kind` (`workspace_member` | `guest`)
- [x] `ao_workspace_app_grants` + SSO gate for non-owner/admin
- [ ] Workspace admin UI to assign/revoke app grants
- [ ] Auto-grant entitled apps for personal free Workspace owners (already via owner bypass)
- [ ] Reconcile job: revoke satellite projections when membership/`left_at` changes

## Billing

- [ ] Prefer Workspace OneCredits / package entitlements over per-app Stripe
- [ ] Kanba: soft-deprecate `kb_profiles.subscription_status` as source of truth
- [ ] Document dual-billing retirement path per satellite

## Email

- [ ] OWeb welcome template branded OneID
- [ ] Satellite invite templates must not imply a second account

## Security

- [ ] Review RLS on `one_id_profiles` and `ao_workspace_app_grants`
- [ ] Audit launch token TTL / consume-once (already in `ao_ecosystem_launch_tokens`)
