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

-- Added for real runs.
alter table app.runs add column if not exists stage smallint not null default 0;
-- A keyed code for the visitor, never their address. Cleared when the next run starts after two days.
alter table app.runs add column if not exists visitor text;
-- Set aside when the run starts and freed when it ends.
alter table app.runs add column if not exists reserved_usd numeric(10, 6) not null default 0;

-- Looking up an app's name costs a little and belongs to no run.
alter table app.costs alter column run_id drop not null;
alter table app.costs add column if not exists visitor text;

-- What a run has worked out so far, so a retry does not pay for it again.
create table if not exists app.work (
  run_id uuid not null,
  pretend boolean not null default false check (not pretend),
  name text not null,
  data jsonb not null,
  primary key (run_id, name),
  foreign key (run_id, pretend) references app.runs (id, pretend)
);

-- Answers to name lookups, so the same name is paid for once.
create table if not exists app.names (
  name text primary key,
  sites jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists runs_by_visitor on app.runs (visitor, created_at);
create index if not exists costs_by_run on app.costs (run_id);

alter table app.work enable row level security;
alter table app.names enable row level security;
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
