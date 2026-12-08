-- ============================================================================
-- POS Integration Ops — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Matches workbook sheets: Integration, POS UAT, Vendor Information, Sheet1
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Role Enum & Invites Table (Invite-Only Access Control)
do $$ begin
  create type public.app_role as enum ('admin', 'user');
exception when duplicate_object then null;
end $$;

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(trim(email))),
  role public.app_role not null default 'user',
  status text not null default 'active' check (status in ('active', 'revoked')),
  display_name text not null default '',
  invited_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (email = lower(trim(email))),
  display_name text not null default '',
  role public.app_role not null default 'user',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Workbook Sheet: Integration (MID, TID, NO. stored strictly as TEXT; blank status preserved as '')
create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  "no" text not null default '',
  "month" text not null default '',
  pos_type text not null default '',
  outlet_name text not null default '',
  address text not null default '',
  mid text not null default '',
  tid text not null default '',
  location text not null default '',
  service_type text not null default '',
  merchant_type text not null default '',
  system_company text not null default '',
  status text not null default '', -- Blank status preserved as empty string ''
  account_name text not null default '',
  integrated_date text not null default '', -- YYYY-MM-DD text converted from Excel date serials
  group_telegram text not null default '',
  remark text not null default '',
  version integer not null default 1 check (version >= 1),
  created_by uuid references auth.users(id),
  created_by_email text not null default '',
  created_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  updated_by_email text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_integrations_mid on public.integrations (mid);
create index if not exists idx_integrations_tid on public.integrations (tid);
create index if not exists idx_integrations_status on public.integrations (status);

-- 3. Workbook Sheet: POS UAT (Serial Number, MID, No stored strictly as TEXT)
create table if not exists public.pos_uat (
  id uuid primary key default gen_random_uuid(),
  "no" text not null default '',
  serial_number text not null default '',
  mid text not null default '',
  terminal_type text not null default '',
  terminal_name text not null default '',
  system_name text not null default '',
  pos_test_status text not null default '', -- Preserves LIVE, Pending under Development, Returned, or ''
  pos_type text not null default '',
  testing_reason text not null default '',
  integration_method text not null default '',
  install_date text not null default '',
  return_date text not null default '',
  install_by text not null default '',
  telegram_group_channel text not null default '',
  remarks text not null default '',
  version integer not null default 1 check (version >= 1),
  created_by uuid references auth.users(id),
  created_by_email text not null default '',
  created_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  updated_by_email text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_pos_uat_serial on public.pos_uat (serial_number);
create index if not exists idx_pos_uat_mid on public.pos_uat (mid);
create index if not exists idx_pos_uat_status on public.pos_uat (pos_test_status);

-- 4. Workbook Sheet: Vendor Information
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  vendor_company text not null default '',
  supported_terminal_types text not null default '',
  remarks text not null default '',
  system_name text not null default '',
  contact_person_number text not null default '',
  terminal_support text not null default '',
  integration_method text not null default '',
  version integer not null default 1 check (version >= 1),
  created_by uuid references auth.users(id),
  created_by_email text not null default '',
  created_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  updated_by_email text not null default '',
  updated_at timestamptz not null default now()
);

-- 5. Workbook Sheet: Sheet1 (Lookup Lists — Admin-managed)
create table if not exists public.lookup_lists (
  list_key text primary key check (list_key in ('system_teams', 'installers', 'test_statuses', 'integration_methods')),
  label text not null,
  items text[] not null default '{}',
  updated_by uuid references auth.users(id),
  updated_by_email text not null default '',
  updated_at timestamptz not null default now()
);

-- 6. Immutable Audit History
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('integration', 'pos_uat', 'vendor', 'lookup_list', 'invite', 'import')),
  record_id text not null,
  record_label text not null default '',
  action text not null check (action in ('create', 'update', 'delete', 'import', 'invite_create', 'invite_update', 'invite_revoke')),
  summary text not null,
  changed_fields text[] not null default '{}',
  actor_uid uuid not null references auth.users(id),
  actor_email text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, record_id, created_at desc);

-- ============================================================================
-- Optimistic Concurrency & Updated Timestamp Trigger
-- ============================================================================
create or replace function public.enforce_optimistic_version()
returns trigger
language plpgsql
as $$
begin
  if new.version <> old.version + 1 then
    raise exception 'STALE_RECORD: Record was modified by % at %. Please reload before saving.',
      coalesce(old.updated_by_email, 'a teammate'), old.updated_at
      using errcode = '40001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_integrations_version on public.integrations;
create trigger trg_integrations_version
  before update on public.integrations
  for each row execute function public.enforce_optimistic_version();

drop trigger if exists trg_pos_uat_version on public.pos_uat;
create trigger trg_pos_uat_version
  before update on public.pos_uat
  for each row execute function public.enforce_optimistic_version();

drop trigger if exists trg_vendors_version on public.vendors;
create trigger trg_vendors_version
  before update on public.vendors
  for each row execute function public.enforce_optimistic_version();

-- ============================================================================
-- Invite-Only Auth Signup Gate (Blocks Public Self-Sign-Up)
-- ============================================================================
create or replace function public.handle_invited_user_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.invites%rowtype;
begin
  select * into v_invite
  from public.invites
  where email = lower(trim(new.email))
    and status = 'active'
  limit 1;

  if not found then
    raise exception 'Registration is invite-only. Contact the workspace Admin for access.';
  end if;

  insert into public.profiles (id, email, display_name, role, active)
  values (
    new.id,
    lower(trim(new.email)),
    coalesce(nullif(v_invite.display_name, ''), coalesce(new.raw_user_meta_data->>'full_name', '')),
    v_invite.role,
    true
  )
  on conflict (id) do update
  set role = excluded.role, active = true, updated_at = now();

  return new;
end;
$$;

-- ============================================================================
-- SECURITY DEFINER Role Helpers (Avoids RLS Recursion)
-- ============================================================================
create or replace function public.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.active = true
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.active = true
      and p.role = 'admin'
  );
$$;

-- ============================================================================
-- Enable Row Level Security (RLS) on EVERY Exposed Table
-- ============================================================================
alter table public.invites enable row level security;
alter table public.profiles enable row level security;
alter table public.integrations enable row level security;
alter table public.pos_uat enable row level security;
alter table public.vendors enable row level security;
alter table public.lookup_lists enable row level security;
alter table public.audit_logs enable row level security;

-- Revoke anon access explicitly (defense in depth)
revoke all on all tables in schema public from anon;

-- Invites: Admin-only management
drop policy if exists "invites_admin_all" on public.invites;
create policy "invites_admin_all" on public.invites
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Profiles: Users read own profile; Admin reads/manages all
drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_admin_manage" on public.profiles;
create policy "profiles_admin_manage" on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Integrations: Active members read & insert; Admin only updates & deletes
drop policy if exists "integrations_member_read" on public.integrations;
create policy "integrations_member_read" on public.integrations
  for select to authenticated
  using (public.is_active_member());

drop policy if exists "integrations_member_insert" on public.integrations;
create policy "integrations_member_insert" on public.integrations
  for insert to authenticated
  with check (public.is_active_member() and created_by = auth.uid() and updated_by = auth.uid());

drop policy if exists "integrations_member_update" on public.integrations;
drop policy if exists "integrations_admin_update" on public.integrations;
create policy "integrations_admin_update" on public.integrations
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin() and updated_by = auth.uid());

drop policy if exists "integrations_admin_delete" on public.integrations;
create policy "integrations_admin_delete" on public.integrations
  for delete to authenticated
  using (public.is_admin());

-- POS UAT: Active members read & insert; Admin only updates & deletes
drop policy if exists "pos_uat_member_read" on public.pos_uat;
create policy "pos_uat_member_read" on public.pos_uat
  for select to authenticated
  using (public.is_active_member());

drop policy if exists "pos_uat_member_insert" on public.pos_uat;
create policy "pos_uat_member_insert" on public.pos_uat
  for insert to authenticated
  with check (public.is_active_member() and created_by = auth.uid() and updated_by = auth.uid());

drop policy if exists "pos_uat_member_update" on public.pos_uat;
drop policy if exists "pos_uat_admin_update" on public.pos_uat;
create policy "pos_uat_admin_update" on public.pos_uat
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin() and updated_by = auth.uid());

drop policy if exists "pos_uat_admin_delete" on public.pos_uat;
create policy "pos_uat_admin_delete" on public.pos_uat
  for delete to authenticated
  using (public.is_admin());

-- Vendors: Active members read & insert; Admin only updates & deletes
drop policy if exists "vendors_member_read" on public.vendors;
create policy "vendors_member_read" on public.vendors
  for select to authenticated
  using (public.is_active_member());

drop policy if exists "vendors_member_insert" on public.vendors;
create policy "vendors_member_insert" on public.vendors
  for insert to authenticated
  with check (public.is_active_member() and created_by = auth.uid() and updated_by = auth.uid());

drop policy if exists "vendors_member_update" on public.vendors;
drop policy if exists "vendors_admin_update" on public.vendors;
create policy "vendors_admin_update" on public.vendors
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin() and updated_by = auth.uid());

drop policy if exists "vendors_admin_delete" on public.vendors;
create policy "vendors_admin_delete" on public.vendors
  for delete to authenticated
  using (public.is_admin());

-- Lookup Lists (Sheet1): Active members read; Admin-only write
drop policy if exists "lookup_lists_member_read" on public.lookup_lists;
create policy "lookup_lists_member_read" on public.lookup_lists
  for select to authenticated
  using (public.is_active_member());

drop policy if exists "lookup_lists_admin_write" on public.lookup_lists;
create policy "lookup_lists_admin_write" on public.lookup_lists
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Audit Logs: Active members read & append-only insert; NO updates or deletes
drop policy if exists "audit_logs_member_read" on public.audit_logs;
create policy "audit_logs_member_read" on public.audit_logs
  for select to authenticated
  using (public.is_active_member());

drop policy if exists "audit_logs_member_insert" on public.audit_logs;
create policy "audit_logs_member_insert" on public.audit_logs
  for insert to authenticated
  with check (public.is_active_member() and actor_uid = auth.uid());
