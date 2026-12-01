create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.admin_profiles as profile
    where profile.user_id = auth.uid()
      and profile.is_active
  );
$fn$;

create or replace function public.is_active_admin_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select public.is_active_admin()
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$fn$;

revoke all on function public.is_active_admin() from public, anon, authenticated;
revoke all on function public.is_active_admin_aal2() from public, anon, authenticated;
grant execute on function public.is_active_admin() to authenticated, service_role;
grant execute on function public.is_active_admin_aal2() to authenticated, service_role;

create policy admin_profiles_self_aal2_read
  on public.admin_profiles
  for select
  to authenticated
  using (public.is_active_admin_aal2() and user_id = auth.uid());

create policy admin_activity_logs_self_aal2_read
  on public.admin_activity_logs
  for select
  to authenticated
  using (public.is_active_admin_aal2() and actor_id = auth.uid());

grant select on table public.admin_profiles to authenticated;
grant select on table public.admin_activity_logs to authenticated;

revoke all on table public.admin_mfa_challenges,
  public.admin_auth_rate_limits from authenticated;
