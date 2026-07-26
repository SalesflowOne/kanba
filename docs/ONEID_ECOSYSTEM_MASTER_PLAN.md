# OneID & Multi-App Ecosystem — Master Plan

> **Status:** Locked decisions + phased rollout  
> **Date:** 2026-07-26  
> **Canonical copy:** keep in sync across satellite apps and `SalesflowOne/OWeb-Intelligence` (`docs/ONEID_ECOSYSTEM_MASTER_PLAN.md`)  
> **Related:** `docs/ECOSYSTEM_APPS_MASTER_PLAN.md`, `docs/UNIVERSAL_WORKSPACE_MASTER_PLAN.md`, `docs/UNIVERSAL_WORKSPACE_PHASE7_PLAN.md` (OWeb-Intelligence)

---

## Executive verdict

OWeb is building a **Google Workspace–style constellation**:

| Concept | Our name | Analogy |
|---|---|---|
| Person / login identity | **OneID** | Apple ID / Google account |
| Tenant / billing home | **Workspace** | Google Workspace / org |
| Product | **App** (Kanba, OSearch, SchedulePoll, …) | Gmail, Drive, Docs |
| What they can launch in a workspace | **App grant** | Admin-assigned Google product |
| What they can do inside an app | **In-app role** | Doc editor / viewer |

**Hard rule:** Apps never own a competing account system. Signing up on Kanba **is** creating or signing into a **OneID**.

---

## Locked decisions

### D1 — OneID is the account

- **OneID** is the human’s constellation identity (our Apple ID).
- Fields (canonical, owned by One OS / OWeb Auth):
  - `auth.users.id` (UUID subject)
  - **OneID handle** (`one_id`) — unique username, e.g. `alfred` → display `@alfred`
  - email (login + recovery)
  - display name, avatar
- Email is for authentication and notifications.
- **OneID handle** is the public/member username shown across apps.
- Creating an account from any satellite (Kanba, OSearch, …) creates/links **one OneID**, not an app-local user.

### D2 — Apps do not have separate accounts

| Wrong | Right |
|---|---|
| “Kanba account” + “OWeb account” | One **OneID**, plus Kanba **profile projection** + memberships |
| Per-app passwords | Shared Supabase Auth (`auth.oweb.one`) |
| Per-app Stripe customer for the same business | Workspace wallet / OneCredits on OWeb |

Kanba may keep `kb_profiles` as a **projection** of OneID (`id = auth.users.id`) for app-local fields — never a second identity.

### D3 — Invites create/link OneID, not full workspace power

When you invite someone into a Kanba project/team:

1. If email has no OneID → provision OneID (free) + send **OWeb welcome** + **Kanba invite** emails.
2. If OneID exists → attach invite to that identity; send **Kanba invite** only.
3. Invite grants **resource access** (project/team role), **not** automatic membership of every app in your Workspace.
4. Invite does **not** make them Workspace admin or unlock your paid App Store package for all products.

### D4 — Guest collaborator vs Workspace member

| Type | OneID | Your Workspace directory | App grants in your Workspace | Own free Workspace |
|---|---|---|---|---|
| **Guest / collaborator** | Yes | Optional / limited | Only resources you shared (e.g. one Kanba project) | Yes (personal) |
| **Workspace member** | Yes | Yes | Explicit per-app grants | Usually yes |

Default for Kanba project invites: **Guest / collaborator** unless the inviter promotes them to Workspace member.

### D5 — Workspace membership ≠ every app

Being in someone’s OWeb Workspace does **not** mean access to Kanba, Salesflow, Upmail, etc.

Access stack (evaluate top → bottom):

```
OneID (authenticated person)
  → Workspace membership (directory / billing home)
    → App grant (may launch Kanba in this workspace)
      → In-app role (Kanba project owner/admin/member/viewer)
```

Least privilege is the default. Google-style product assignment, not “login unlocks the empire.”

### D6 — Emails (one identity, two jobs)

| Event | Email | From |
|---|---|---|
| New OneID created | Welcome to OWeb / OneID | OWeb |
| Invited to a resource | “You’ve been invited to {board/workspace}” | App (Kanba) |
| Existing OneID invited | Invite only (no second welcome) | App |

Never imply two different accounts.

### D7 — Personal free Workspace

Every OneID gets (or can create) a **personal free Workspace** so they can explore constellation apps without inheriting the inviter’s org privileges.

### D8 — Satellite contract (for every new app)

A constellation app must:

1. Use shared One OS Supabase Auth (`auth.oweb.one`, session key `ao-supabase-auth` where applicable).
2. Namespace domain tables (`kb_*`, `sp_*`, …) — never collide with `ao_*` / shared `profiles`.
3. Upsert a local profile projection on first auth; **no** global `auth.users` trigger that fires for every OWeb user into every app.
4. Register in OWeb App Store (`ecosystem-apps`) with `app_id` + `launchUrl` + `/sso` redeem.
5. Gate premium features via OWeb entitlements API (workspace plan → app package), not a second Stripe SKU (v1).
6. Treat OneID handle as read-from-identity (or cached projection), not invent a second username.

---

## Target architecture

```
                    ┌─────────────────────┐
                    │       OneID         │
                    │  (person + handle)  │
                    └─────────┬───────────┘
                              │ membership
                    ┌─────────▼───────────┐
                    │     Workspace       │
                    │ plan · wallet · dir │
                    └─────────┬───────────┘
                              │ app grants
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
       OWeb UI             Kanba              OSearch …
     (control plane)    (kb_* data)         (satellite)
```

**SSO launch:** Workspace session → `POST /api/v1/ecosystem/sso/launch` → `{app}/sso?launch_token=…` → satellite session.

---

## Data model (canonical — One OS)

> Implement in OWeb / One OS migrations. Satellites may cache projections only.

### `one_id_profiles` (or extend shared identity table)

| Column | Notes |
|---|---|
| `user_id` UUID PK → `auth.users` | OneID subject |
| `one_id` TEXT UNIQUE | Handle; 3–30 chars `[a-z0-9_]`; reserved words blocked |
| `display_name` TEXT | |
| `avatar_url` TEXT | |
| `primary_workspace_id` UUID | Personal/default workspace |
| `created_at` / `updated_at` | |

### Workspace membership (existing `ao_org_members` + extensions)

| Column | Notes |
|---|---|
| `org_id` | Workspace |
| `user_id` | OneID |
| `role` | owner / admin / member / guest |
| `member_kind` | `workspace_member` \| `guest` |

### App grants (new)

```sql
ao_workspace_app_grants (
  org_id UUID REFERENCES ao_orgs(id),
  user_id UUID REFERENCES auth.users(id),
  app_id TEXT NOT NULL,           -- 'kanba', 'osearch', …
  status TEXT NOT NULL,           -- granted | revoked
  granted_by UUID,
  created_at TIMESTAMPTZ,
  PRIMARY KEY (org_id, user_id, app_id)
);
```

**Resolution:** can launch app iff (workspace package entitles app) AND (user has grant OR role is owner/admin with default-all policy).

### Kanba projection

- `kb_profiles.id` = OneID `user_id`
- Optional `kb_profiles.one_id` cache (synced from canonical)
- `kb_project_members` = in-app roles only

---

## Product UX rules

1. Each product has its own sign-in page (Google-style). After auth, enter **that app’s** flow — not the OWeb control plane.
2. Optional central OneID picker uses `oweb.one/login?launch={app_id}` and SSO-returns to the product.
3. Settings show **OneID** (`@handle`) as the username everywhere.
4. Team invite UI copy: “Invite by email — they’ll use their OneID.”
5. Workspace admin UI (OWeb): assign **app grants** separately from directory membership.

---

## Phased master plan

### Phase 0 — Lock & publish (this PR)

**Ships**
- This master plan in Kanba + OWeb-Intelligence
- Satellite constants (`lib/oneid.ts`, app id, copy)
- Kanba schema readiness: `kb_profiles.one_id` projection column

**Exit**
- Decisions D1–D8 accepted; docs linked from README

---

### Phase 1 — Canonical OneID on One OS (OWeb)

**Status:** Shipped — `one_id_profiles`, claim API, signup/account UX

**Ships**
- `one_id_profiles` (or equivalent) on shared Supabase
- Claim/change handle API + uniqueness
- Signup/login surfaces “OneID” username
- Auth metadata: `user_metadata.one_id`

**Exit**
- Every new signup has a OneID handle
- Existing users can claim a handle (migration nudge)

---

### Phase 2 — Identity federation for satellites (Kanba reference)

**Status:** Shipped for Kanba (projection sync + `@one_id` UI)

**Ships**
- Satellites read OneID from session/metadata; cache on local profile
- Continue with OWeb / SSO launch path only (no app-local signup)
- Welcome email owned by OWeb; invite emails owned by app

**Exit**
- Creating “Kanba access” never creates a second password/account
- Kanba UI shows `@one_id` as username

---

### Phase 3 — Invite model (Guest vs Member)

**Status:** Schema + Kanba invite defaults; provision/email hook pending

**Ships**
- Invite API: email → resolve/create OneID → grant resource role
- `member_kind` on workspace membership
- Kanba project invite defaults to **guest collaborator**
- Dual-email policy implemented (D6)

**Exit**
- Invited user can open shared Kanba project without gaining unrelated apps

---

### Phase 4 — App grants & least privilege

**Status:** Table + SSO launch gate shipped; admin UI later

**Ships**
- `ao_workspace_app_grants` + admin UI on OWeb
- Launch path checks grant + package entitlement
- Defaults: owners/admins get entitled apps; members need explicit grant (configurable)

**Exit**
- “In my Workspace” ≠ “In my Kanba” unless granted
- Personal free Workspace still allows self-serve Kanba on free package

---

### Phase 5 — Satellite onboarding kit (for new apps)

**Status:** See `docs/SATELLITE_ONBOARDING_KIT.md`

**Ships**
- Checklist + template: auth client, `*_profiles` projection, `/sso` redeem, App Store registration, entitlements adapter
- Reference: Kanba (`kb_*`) + SchedulePoll

**Exit**
- New app can join constellation without inventing accounts/billing

---

### Phase 6 — Hardening & retirements

**Status:** Checklist in `docs/ONEID_PHASE6_HARDENING.md`

**Ships**
- Retire per-app Stripe checkout for linked workspaces
- Membership reconcile jobs (OWeb → satellite projections)
- Optional SCIM / directory sync later
- Reserved OneID handles + abuse controls

**Exit**
- One wallet, one identity, grant-based app access proven in production

---

## Implementation checklist (near-term)

### OWeb-Intelligence
- [x] Phase 1 OneID schema + claim flow
- [x] Phase 3 guest vs member (`member_kind`)
- [x] Phase 4 app grants table + App Store launch check
- [ ] Welcome email templates branded OneID / OWeb

### Kanba (this repo)
- [x] Continue with OWeb auth UX
- [x] Shared Auth + `kb_*` namespace + SSO redeem
- [x] Phase 0 docs + `lib/oneid.ts` + `one_id` column
- [x] Display `@one_id` in sidebar/settings (sync from `one_id_profiles`)
- [x] Project invite copy defaults to guest collaborator (Phase 3)
- [ ] Full invite → provision OneID + email (needs OWeb invite API)
- [ ] Stop treating `kb_profiles.subscription_status` as source of truth (prefer Workspace entitlements)

### Future apps
- [ ] Copy this doc
- [ ] Register `app_id` in `ecosystem-apps`
- [ ] Follow satellite contract (D8)

---

## Non-goals (for now)

- Merging all satellite repos into one monorepo
- Automatic access to every constellation app for every Workspace member
- Per-app Apple-ID-style accounts
- Renaming every legacy `ao_*` / `organizations` table in Phase 0–2 (link first; see Universal Workspace plans)

---

## Confirmation

Locked:

- [x] **OneID** = constellation username / Apple-ID equivalent  
- [x] App signup = OneID create/link  
- [x] Invites provision OneID + resource access; not full Workspace app unlock  
- [x] App grants are explicit  
- [x] One email identity; welcome (OWeb) + invite (app)  
- [x] Personal free Workspace for every OneID  

**Status update (2026-07-26):** Phases **1–5** foundations shipped across One OS + OWeb + Kanba. See `SATELLITE_ONBOARDING_KIT.md` and `ONEID_PHASE6_HARDENING.md`.
