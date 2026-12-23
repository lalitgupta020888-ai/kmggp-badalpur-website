-- One-time password-reset codes, issued and checked atomically.
--
-- The codes used to live in kmggp_collections as a read-change-write from the
-- website. Two Vercel instances doing that at once lost each other's counts,
-- so the wrong-guess cap could be outrun and one code accepted twice. Each
-- function below locks the login's row first, so callers queue up instead.
--
-- Purely additive: safe to run while the previous site version is live. Run
-- it BEFORE deploying the code that uses it.

create table if not exists public.kmggp_reset_codes (
  name         text primary key,                      -- 'admin-otp' | 'igrs-otp'
  codes        jsonb       not null default '[]'::jsonb, -- [{hash, expires_at}]
  sends        integer     not null default 0,
  send_window  timestamptz not null default now(),
  wrong        integer     not null default 0,
  wrong_window timestamptz not null default now()
);

-- Only the website server (service-role key) may touch it.
alter table public.kmggp_reset_codes enable row level security;
revoke all on public.kmggp_reset_codes from anon, authenticated;
grant select, insert, update, delete on public.kmggp_reset_codes to service_role;

-- Record a new code's HMAC. Returns 0, or the seconds to wait when the hourly
-- send cap is reached. The newest p_max_live unexpired codes are kept.
create or replace function public.kmggp_reset_code_issue(
  p_name text, p_hash text, p_ttl_seconds integer, p_max_live integer, p_max_sends integer
) returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  r public.kmggp_reset_codes;
  live jsonb;
begin
  insert into public.kmggp_reset_codes (name) values (p_name) on conflict (name) do nothing;
  select * into r from public.kmggp_reset_codes where name = p_name for update;

  if r.send_window <= now() - interval '1 hour' then
    r.sends := 0;
    r.send_window := now();
  end if;
  if r.sends >= p_max_sends then
    return greatest(1, ceil(extract(epoch from r.send_window + interval '1 hour' - now()))::integer);
  end if;

  select coalesce(jsonb_agg(c order by (c->>'expires_at')::timestamptz), '[]'::jsonb) into live
  from (
    select c from jsonb_array_elements(r.codes) as t(c)
    where (c->>'expires_at')::timestamptz > now()
    order by (c->>'expires_at')::timestamptz desc
    limit greatest(p_max_live - 1, 0)
  ) as kept;

  update public.kmggp_reset_codes set
    codes = live || jsonb_build_array(jsonb_build_object(
      'hash', p_hash, 'expires_at', now() + make_interval(secs => p_ttl_seconds))),
    sends = r.sends + 1,
    send_window = r.send_window
  where name = p_name;
  return 0;
end;
$$;

-- Check a code and use it up, with every other live code. Returns 'ok',
-- 'wrong', 'missing' (no live code) or 'locked' (hourly wrong cap reached,
-- which also burns every live code).
create or replace function public.kmggp_reset_code_consume(
  p_name text, p_hash text, p_max_wrong integer
) returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  r public.kmggp_reset_codes;
  live integer;
  hit boolean;
begin
  select * into r from public.kmggp_reset_codes where name = p_name for update;
  if not found then return 'missing'; end if;

  if r.wrong_window <= now() - interval '1 hour' then
    r.wrong := 0;
    r.wrong_window := now();
  end if;
  if r.wrong >= p_max_wrong then
    update public.kmggp_reset_codes set codes = '[]'::jsonb where name = p_name;
    return 'locked';
  end if;

  select count(*), coalesce(bool_or(c->>'hash' = p_hash), false) into live, hit
  from jsonb_array_elements(r.codes) as t(c)
  where (c->>'expires_at')::timestamptz > now();

  if live = 0 then return 'missing'; end if;
  if hit then
    update public.kmggp_reset_codes set codes = '[]'::jsonb where name = p_name;
    return 'ok';
  end if;

  r.wrong := r.wrong + 1;
  update public.kmggp_reset_codes set
    wrong = r.wrong,
    wrong_window = r.wrong_window,
    codes = case when r.wrong >= p_max_wrong then '[]'::jsonb else r.codes end
  where name = p_name;
  return case when r.wrong >= p_max_wrong then 'locked' else 'wrong' end;
end;
$$;

-- Undo a code whose email could not be sent.
create or replace function public.kmggp_reset_code_withdraw(p_name text, p_hash text)
returns void
language sql security invoker set search_path = ''
as $$
  update public.kmggp_reset_codes set
    codes = (select coalesce(jsonb_agg(c), '[]'::jsonb)
             from jsonb_array_elements(codes) as t(c) where c->>'hash' <> p_hash),
    sends = greatest(0, sends - 1)
  where name = p_name;
$$;

revoke all on function public.kmggp_reset_code_issue(text, text, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.kmggp_reset_code_consume(text, text, integer) from public, anon, authenticated;
revoke all on function public.kmggp_reset_code_withdraw(text, text) from public, anon, authenticated;
grant execute on function public.kmggp_reset_code_issue(text, text, integer, integer, integer) to service_role;
grant execute on function public.kmggp_reset_code_consume(text, text, integer) to service_role;
grant execute on function public.kmggp_reset_code_withdraw(text, text) to service_role;

-- Let the REST API see the new functions immediately.
notify pgrst, 'reload schema';
