create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_profiles_display_name_not_empty check (length(btrim(display_name)) between 2 and 120)
);

create unique index admin_profiles_one_active_admin
  on public.admin_profiles(is_active)
  where is_active;

create table public.admin_mfa_challenges (
  user_id uuid primary key references public.admin_profiles(user_id) on delete cascade,
  challenge_id uuid not null unique,
  code_hash text not null check (code_hash ~ '^[0-9a-f]{64}$'),
  encrypted_auth_tokens text not null,
  sent_at timestamptz not null,
  expires_at timestamptz not null,
  failed_attempts smallint not null default 0 check (failed_attempts between 0 and 5),
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint admin_mfa_challenges_expiry_after_send check (expires_at > sent_at)
);

create table public.admin_auth_rate_limits (
  email_hash text primary key check (email_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  attempt_count smallint not null check (attempt_count between 0 and 6),
  updated_at timestamptz not null default now()
);

create table public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_profiles(user_id) on delete restrict,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint admin_activity_action_not_empty check (length(btrim(action)) between 1 and 120)
);

create index admin_activity_logs_created_idx on public.admin_activity_logs(created_at desc);
create index admin_activity_logs_entity_idx on public.admin_activity_logs(entity_type, entity_id, created_at desc);

alter table public.admin_profiles enable row level security;
alter table public.admin_mfa_challenges enable row level security;
alter table public.admin_auth_rate_limits enable row level security;
alter table public.admin_activity_logs enable row level security;

revoke all on table public.admin_profiles, public.admin_mfa_challenges,
  public.admin_auth_rate_limits, public.admin_activity_logs
  from public, anon, authenticated;

create function public.allow_admin_auth_attempt(p_email_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  permitted boolean;
begin
  if p_email_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.admin_auth_rate_limits (email_hash, window_started_at, attempt_count)
  values (p_email_hash, now(), 1)
  on conflict (email_hash) do update
  set window_started_at = case
        when public.admin_auth_rate_limits.window_started_at <= now() - interval '15 minutes' then now()
        else public.admin_auth_rate_limits.window_started_at
      end,
      attempt_count = case
        when public.admin_auth_rate_limits.window_started_at <= now() - interval '15 minutes' then 1
        else least(6, public.admin_auth_rate_limits.attempt_count + 1)
      end,
      updated_at = now();

  select attempt_count <= 5 into permitted
  from public.admin_auth_rate_limits
  where email_hash = p_email_hash;

  return coalesce(permitted, false);
end;
$fn$;

create function public.reset_admin_auth_attempts(p_email_hash text)
returns void
language sql
security definer
set search_path = ''
as $fn$
  delete from public.admin_auth_rate_limits where email_hash = p_email_hash;
$fn$;

create function public.create_admin_mfa_challenge(
  p_user_id uuid,
  p_challenge_id uuid,
  p_code_hash text,
  p_encrypted_auth_tokens text,
  p_expires_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  issued boolean := false;
begin
  if p_code_hash !~ '^[0-9a-f]{64}$'
    or p_encrypted_auth_tokens is null
    or length(p_encrypted_auth_tokens) > 8192
    or p_expires_at <= now()
    or p_expires_at > now() + interval '10 minutes'
  then
    return false;
  end if;

  insert into public.admin_mfa_challenges (
    user_id, challenge_id, code_hash, encrypted_auth_tokens, sent_at, expires_at
  )
  select admin.user_id, p_challenge_id, p_code_hash, p_encrypted_auth_tokens, now(), p_expires_at
  from public.admin_profiles as admin
  where admin.user_id = p_user_id and admin.is_active
  on conflict (user_id) do update
    set challenge_id = excluded.challenge_id,
        code_hash = excluded.code_hash,
        encrypted_auth_tokens = excluded.encrypted_auth_tokens,
        sent_at = excluded.sent_at,
        expires_at = excluded.expires_at,
        failed_attempts = 0,
        consumed_at = null
    where public.admin_mfa_challenges.sent_at <= now() - interval '60 seconds'
      or public.admin_mfa_challenges.consumed_at is not null
      or public.admin_mfa_challenges.expires_at <= now()
  returning true into issued;

  return coalesce(issued, false);
end;
$fn$;

create function public.consume_admin_mfa_challenge(
  p_user_id uuid,
  p_challenge_id uuid,
  p_code_hash text
)
returns table(result text, encrypted_auth_tokens text)
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  challenge public.admin_mfa_challenges%rowtype;
begin
  if p_code_hash !~ '^[0-9a-f]{64}$' then
    return query select 'INVALID'::text, null::text;
    return;
  end if;

  select * into challenge
  from public.admin_mfa_challenges as row
  where row.user_id = p_user_id and row.challenge_id = p_challenge_id
  for update;

  if not found or challenge.consumed_at is not null or challenge.expires_at <= now() or challenge.failed_attempts >= 5 then
    return query select 'EXPIRED'::text, null::text;
    return;
  end if;

  if challenge.code_hash <> p_code_hash then
    update public.admin_mfa_challenges as row
    set failed_attempts = least(5, row.failed_attempts + 1)
    where row.user_id = p_user_id;
    return query select 'INVALID'::text, null::text;
    return;
  end if;

  update public.admin_mfa_challenges as row
  set consumed_at = now(), code_hash = repeat('0', 64)
  where row.user_id = p_user_id;

  return query select 'VERIFIED'::text, challenge.encrypted_auth_tokens;
end;
$fn$;

create function public.clear_admin_mfa_challenge(p_user_id uuid, p_challenge_id uuid)
returns void
language sql
security definer
set search_path = ''
as $fn$
  delete from public.admin_mfa_challenges
  where user_id = p_user_id and challenge_id = p_challenge_id;
$fn$;

revoke all on function public.allow_admin_auth_attempt(text) from public, anon, authenticated;
revoke all on function public.reset_admin_auth_attempts(text) from public, anon, authenticated;
revoke all on function public.create_admin_mfa_challenge(uuid, uuid, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.consume_admin_mfa_challenge(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.clear_admin_mfa_challenge(uuid, uuid) from public, anon, authenticated;
grant execute on function public.allow_admin_auth_attempt(text) to service_role;
grant execute on function public.reset_admin_auth_attempts(text) to service_role;
grant execute on function public.create_admin_mfa_challenge(uuid, uuid, text, text, timestamptz) to service_role;
grant execute on function public.consume_admin_mfa_challenge(uuid, uuid, text) to service_role;
grant execute on function public.clear_admin_mfa_challenge(uuid, uuid) to service_role;