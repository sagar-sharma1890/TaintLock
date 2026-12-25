# Supabase Auth setup

The site uses Supabase Auth for email/password accounts. Supabase manages the account email and stores only a password hash; this website must never store or log the raw password. No application database table is needed for login.

## 1. Create or choose a Supabase project

In the Supabase Dashboard, enable Email as an Auth provider and allow user sign-ups. Keep email confirmation enabled for new accounts. For reliable email delivery to people outside your organization, configure a production SMTP provider in the project's Auth email settings.

## 2. Add the browser configuration

Open the project's Connect dialog and copy the Project URL and publishable key. Set them in `supabase-config.js`:

```js
window.TAINTLOCK_SUPABASE_CONFIG = {
  url: "https://YOUR_PROJECT_REF.supabase.co",
  publishableKey: "sb_publishable_..."
};
```

The publishable key is designed for browser clients. Never use a secret key or the legacy `service_role` key in this file.

## 3. Allow local and deployed redirects

In Authentication settings, set the local Site URL to:

```text
http://localhost:8000
```

Add this local redirect URL:

```text
http://localhost:8000/**
```

For deployment, add the production origin and a matching redirect pattern, for example `https://your-domain.example/**`. Set the production Site URL to that origin. Keep the allowlist limited to domains you control. The app returns signup confirmation to `signin.html` and password recovery to `signin.html?mode=reset`.

## 4. Use the account flows

Run `python -m http.server 8000`, then visit `http://localhost:8000/signin.html`. The page supports:

- Email/password sign-up and sign-in
- Supabase email confirmation for new accounts
- Password reset email and password update
- Persisted Supabase browser sessions and local sign-out
- A session check before the download page is displayed

Users and their emails appear in the Supabase Dashboard under Authentication → Users. The website does not duplicate credentials in a public table.

## Authorization boundary

The current repository is static HTML. Its download page uses a client-side session check for navigation and display, but a static host still serves that HTML file directly. Do not use this gate to protect private content or privileged server operations. For that, move the protected page behind a server/framework that validates the Supabase session, then enforce per-user data access with RLS policies on any exposed tables.

There are no application tables yet, so no RLS migration is needed for the existing login flow. If private app data is added later, enable RLS on each exposed table and write policies that bind rows to `auth.uid()`.
