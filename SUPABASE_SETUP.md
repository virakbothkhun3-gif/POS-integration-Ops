# Supabase Deployment & Handoff Guide — POS Integration Ops

This workspace runs immediately on the provisioned Firebase Auth + Firestore backend so you can test sign-in, invite-only access, shared editing, conflict detection, audit history, and Excel import/export right away.

When you are ready to deploy onto your own **Supabase Auth + Postgres** project, use `supabase/schema.sql` and the steps below.

## 1. Required Environment Variables

Add these to your hosting platform (never commit real secrets to Git):

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Client (public) | Your Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client (public) | Supabase Publishable / Anon key (safe in browser only when RLS is enabled on all tables) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** (never `VITE_*`) | Used exclusively in server routes / Edge Functions for admin user invitations (`auth.admin.inviteUserByEmail`) |

## 2. Database & RLS Setup

1. Create a Supabase project in your chosen region.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. Attach the invite-only trigger to `auth.users`:
   ```sql
   create trigger on_auth_user_created
     after insert on auth.users
     for each row execute function public.handle_invited_user_signup();
   ```
4. In **Authentication -> Providers -> Email**, disable **Allow new users to sign up** so public self-registration is blocked at both Auth and Postgres levels.

## 3. Bootstrap Your Admin Account

1. Seed your admin invite row first:
   ```sql
   insert into public.invites (email, role, status, display_name)
   values ('your-admin-email@company.com', 'admin', 'active', 'Workspace Admin');
   ```
2. Create your admin user in **Authentication -> Users -> Add User** (or invite via `supabase.auth.admin.inviteUserByEmail`).
3. Verify your row in `public.profiles` has `role = 'admin'` and `active = true`.

## 4. Inviting Team Members (Server-Side Only)

1. The Admin adds the teammate's email and role (`user` or `admin`) into `public.invites`.
2. A server-side endpoint (using `SUPABASE_SERVICE_ROLE_KEY`, after verifying the caller's JWT belongs to an `admin` in `public.profiles`) calls `supabaseAdmin.auth.admin.inviteUserByEmail(email)`.
3. Revoking access updates `invites.status = 'revoked'` and `profiles.active = false`, immediately blocking all RLS-protected reads and writes.

## 5. Production Deployment Checklist

- Confirm RLS is enabled on all 7 tables (`invites`, `profiles`, `integrations`, `pos_uat`, `vendors`, `lookup_lists`, `audit_logs`).
- Confirm `SUPABASE_SERVICE_ROLE_KEY` is never exposed in any client bundle or `VITE_*` variable.
- Keep `POS Integration (2).xlsx` and merchant contact exports out of public repositories and logs.
- Configure your production site URL and redirect URLs in **Authentication -> URL Configuration**.
