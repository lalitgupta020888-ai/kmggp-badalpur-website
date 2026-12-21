-- Shared, persistent rate limits for the website's forms and logins.
--
-- The old limiter counted in each server instance's memory, so on Vercel every
-- instance (and every deploy) started from zero. Counting here makes a limit
-- mean what it says. Only the server (service-role key) may touch it.

create table if not exists public.kmggp_rate_limits (
  key          text primary key,
  hits         integer     not null,
  window_start timestamptz not null
);

alter table public.kmggp_rate_limits enable row level security;
grant select, insert, update, delete on public.kmggp_rate_limits to service_role;

create index if not exists kmggp_rate_limits_window_idx on public.kmggp_rate_limits (window_start);

-- Count one hit against `p_key` and return the count in the current window.
-- A window older than `p_window_seconds` starts again at 1. One statement, so
-- parallel requests cannot both read the old count.
create or replace function public.kmggp_rate_take(p_key text, p_window_seconds integer)
returns table (hits integer, window_start timestamptz)
language sql
security invoker
set search_path = ''
as $$
  insert into public.kmggp_rate_limits as r (key, hits, window_start)
  values (p_key, 1, now())
  on conflict (key) do update set
    hits = case
      when r.window_start < now() - make_interval(secs => p_window_seconds) then 1
      else r.hits + 1
    end,
    window_start = case
      when r.window_start < now() - make_interval(secs => p_window_seconds) then now()
      else r.window_start
    end
  returning r.hits, r.window_start;
$$;

revoke all on function public.kmggp_rate_take(text, integer) from public, anon, authenticated;
grant execute on function public.kmggp_rate_take(text, integer) to service_role;
