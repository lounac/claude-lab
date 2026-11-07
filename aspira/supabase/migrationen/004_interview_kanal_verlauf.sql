-- 004 – 1./2. Interview, „Beworben über“, Verlauf (#51, #52, #53)
--
-- Kann JETZT laufen, noch vor dem Deploy: Es kommt nur etwas dazu, nichts fällt weg.
-- Die live laufende App arbeitet unverändert weiter.
--   #51: Status-Regel erlaubt zusätzlich '1. interview' und '2. interview'.
--        'interview' bleibt vorerst erlaubt – Umstellung + Aufräumen erst in 006 (nach dem Deploy).
--   #52: neue Spalte application_channel (wie habe ich mich beworben?)
--   #53: neue Tabelle application_verlauf (datierte Einträge je Stelle)
--
-- Eine Transaktion: alles oder nichts.

begin;

-- ---------------------------------------------------------------------------
-- #51 – Status-Regel erweitern (Übergang: alt + neu erlaubt)
-- ---------------------------------------------------------------------------
alter table aspira.applications drop constraint applications_status_check;
alter table aspira.applications
  add constraint applications_status_check check (status = any (array[
    'interessant', 'Telefonat nach Recruiter-Anfrage', 'in vorbereitung', 'beworben',
    'interview', '1. interview', '2. interview',
    'warte auf Rückmeldung', 'zusage', 'absage', 'zurückgezogen'
  ]));

-- ---------------------------------------------------------------------------
-- #52 – Bewerbungsweg (Werte prüft das Frontend, bewusst kein Constraint)
-- ---------------------------------------------------------------------------
alter table aspira.applications add column application_channel text;

-- ---------------------------------------------------------------------------
-- #53 – Verlauf
-- ---------------------------------------------------------------------------
create table aspira.application_verlauf (
  id             uuid        not null default gen_random_uuid(),
  application_id uuid        not null,
  user_id        uuid        not null,
  datum          date        not null default current_date,
  art            text        not null,
  betreff        text,
  text           text        not null,
  created_at     timestamptz not null default now(),
  constraint application_verlauf_pkey primary key (id),
  -- Stelle gelöscht → ihre Einträge gelöscht
  constraint application_verlauf_application_id_fkey
    foreign key (application_id) references aspira.applications (id) on delete cascade,
  constraint application_verlauf_user_id_fkey
    foreign key (user_id) references auth.users (id) on delete cascade,
  constraint application_verlauf_art_check
    check (art in ('email_erhalten', 'email_gesendet', 'telefonat', 'gespraech', 'notiz'))
);

-- Einträge werden immer je Stelle geladen.
create index application_verlauf_application_id_idx
  on aspira.application_verlauf (application_id);

-- Wie alle Aspira-Tabellen: nur das eine erlaubte Konto (siehe 003).
alter table aspira.application_verlauf enable row level security;

create policy "Nur eigenes Konto" on aspira.application_verlauf
  for all to authenticated
  using (aspira.ist_erlaubt(user_id))
  with check (aspira.ist_erlaubt(user_id));

-- Neue Tabellen in "aspira" bekommen keine automatischen Rechte (siehe 001).
-- anon bekommt nichts, authenticated nur lesen/schreiben/löschen.
grant select, insert, update, delete on aspira.application_verlauf to authenticated;

commit;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- Kontrolle: erwartet je Zeile anzahl = 1, nur "verlauf-rechte" = 4
-- ---------------------------------------------------------------------------
select 'status-regel kennt 2. interview' as pruefung, count(*) as anzahl
from pg_constraint
where conname = 'applications_status_check'
  and pg_get_constraintdef(oid) like '%2. interview%'
union all
select 'spalte application_channel', count(*)
from information_schema.columns
where table_schema = 'aspira' and table_name = 'applications' and column_name = 'application_channel'
union all
select 'verlauf-policy', count(*)
from pg_policies
where schemaname = 'aspira' and tablename = 'application_verlauf'
union all
select 'verlauf-rechte', count(*)
from information_schema.role_table_grants
where table_schema = 'aspira' and table_name = 'application_verlauf' and grantee = 'authenticated';
