-- Idempotent: safe to run again on every deploy.
create schema if not exists api;

create table if not exists api.notes (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 1 and 200),
  body       text not null default '',
  created_at timestamptz not null default now()
);

-- A DO block cannot read psql variables, so roles are created with \gexec:
-- the SELECT returns a statement only if the role is missing, and psql runs it.
select 'create role web_anon nologin'
where not exists (select from pg_roles where rolname = 'web_anon') \gexec

select 'create role authenticator noinherit login'
where not exists (select from pg_roles where rolname = 'authenticator') \gexec

-- :'authenticator_password' is a psql variable, inserted as a quoted SQL literal.
alter role authenticator with password :'authenticator_password';
grant web_anon to authenticator;

grant usage on schema api to web_anon;
grant select, insert on api.notes to web_anon;
grant usage on all sequences in schema api to web_anon;  -- needed for serial columns, harmless here

insert into api.notes (title, body)
select 'Welcome to Notes', 'This note was written by the migration Job.'
where not exists (select from api.notes);

-- Ask a running PostgREST to reload its schema cache.
notify pgrst, 'reload schema';
