# Satellite auth return (Google-style)

Each constellation product has its **own sign-in page** (like Gmail / Drive).

After authentication, the user must enter **that product’s app flow** — not stay on the OWeb control plane.

## Paths

### A) Sign in on the product (preferred for product CTAs)

1. User opens `{product}/login`
2. Authenticates with shared One OS / OneID (Google, GitHub, email)
3. Lands on `{product}/dashboard` (or equivalent)

### B) Sign in via OWeb, return to product (account picker / App Store)

1. User opens `oweb.one/login?launch={app_id}` (e.g. `launch=kanba`)
2. Authenticates on OWeb
3. OWeb routes to `/apps?launch={app_id}`
4. App Store mints SSO launch token → `{product}/sso?launch_token=…`
5. Product redeems token → product dashboard

## Rules

- Product marketing CTAs link to **product `/login`**, not bare `oweb.one/login`.
- OWeb `redirect` is for in-OWeb routes; use **`launch={app_id}`** to return to a satellite.
- Never leave a newly authenticated user on the App Store without an intended launch.
