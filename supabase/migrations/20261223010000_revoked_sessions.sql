-- Signed-out login sessions.
--
-- Sessions are signed cookies, so clearing the cookie alone left a stolen
-- copy working until it expired. Signing out now records the session here,
-- and every request checks it.
--
-- Purely additive: safe to run while the previous site version is live. Run
-- it BEFORE deploying the code that uses it.

create table if not exists public.kmggp_revoked_sessions (
  id         text primary key,          -- SHA-256 of the cookie's signature
  expires_at timestamptz not null       -- after this the cookie is dead anyway
);

-- Only the website server (service-role key) may touch it.
alter table public.kmggp_revoked_sessions enable row level security;
revoke all on public.kmggp_revoked_sessions from anon, authenticated;
grant select, insert, update, delete on public.kmggp_revoked_sessions to service_role;
