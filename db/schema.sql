-- Safe to run again. Everything lives in its own schema, which Supabase's public
-- API does not serve. Row level security with no policies is a second lock: only
-- the server's own database login can read or write.

create schema if not exists app;

create table if not exists app.runs (
  id uuid primary key default gen_random_uuid(),
  app_name text not null check (length(app_name) between 1 and 60),
  -- The confirmed site. Evidence from any other site never belongs to this run.
  site text not null check (length(site) between 3 and 253),
  status text not null check (status in (
    'pretend', 'researching', 'ready', 'no_outside_access', 'not_enough_evidence', 'failed'
  )),
  pretend boolean not null generated always as (status = 'pretend') stored,
  problem text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (id, pretend)
);

-- One real run at a time for each site, even if two people press the button together.
create unique index if not exists one_active_run_per_site
  on app.runs (site) where status = 'researching';

-- The "pretend" column below is always false, and must match the run it points to.
-- So the database itself refuses a guide, a page or a cost for a pretend run.

create table if not exists app.pages (
  run_id uuid not null,
  pretend boolean not null default false check (not pretend),
  id text not null,
  url text not null,
  title text not null,
  kind text not null check (kind in ('official', 'community')),
  text text not null,
  retrieved_at timestamptz not null,
  primary key (run_id, id),
  foreign key (run_id, pretend) references app.runs (id, pretend)
);

create table if not exists app.costs (
  id bigint generated always as identity primary key,
  run_id uuid not null,
  pretend boolean not null default false check (not pretend),
  call text not null,
  usd numeric(10, 6) not null check (usd >= 0),
  created_at timestamptz not null default now(),
  foreign key (run_id, pretend) references app.runs (id, pretend)
);

create table if not exists app.guides (
  slug text primary key,
  -- Each guide belongs to one site.
  site text not null unique,
  run_id uuid not null,
  pretend boolean not null default false check (not pretend),
  guide jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (run_id, pretend) references app.runs (id, pretend)
);

alter table app.runs enable row level security;
alter table app.pages enable row level security;
alter table app.costs enable row level security;
alter table app.guides enable row level security;

-- Third lock: Supabase's public roles get nothing here, now or for later tables.
-- The roles exist only on Supabase, so this is skipped elsewhere.
do $$
declare
  public_role text;
begin
  revoke all on schema app from public;
  foreach public_role in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_roles where rolname = public_role) then
      execute format('revoke all on schema app from %I', public_role);
      execute format('revoke all on all tables in schema app from %I', public_role);
      execute format('revoke all on all sequences in schema app from %I', public_role);
      execute format('alter default privileges in schema app revoke all on tables from %I', public_role);
    end if;
  end loop;
end $$;
