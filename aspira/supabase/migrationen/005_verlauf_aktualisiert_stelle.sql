-- 005 – Neuer oder bearbeiteter Verlaufs-Eintrag setzt „Zuletzt geändert“ der Stelle (#53)
--
-- Kann JETZT laufen, direkt nach 004.
-- Hintergrund: Verlaufs-Einträge liegen in einer eigenen Tabelle. Beim Speichern
-- eines Eintrags wird die Stelle selbst nicht angefasst – der updated_at-Trigger
-- der Stelle (003) feuert also nicht von allein. Dieser Trigger holt das nach.
--
-- Bewusst nur bei insert/update, nicht bei delete: Beim Löschen einer Stelle werden
-- ihre Einträge per Kaskade mitgelöscht – ein delete-Trigger würde dann versuchen,
-- die gerade gelöschte Stelle anzufassen.

begin;

create or replace function aspira.verlauf_aktualisiert_stelle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- updated_at setzt der Trigger applications_updated_at (003) beim Update ohnehin auf now()
  update aspira.applications
     set updated_at = now()
   where id = new.application_id;
  return null; -- AFTER-Trigger: Rückgabewert wird ignoriert
end;
$$;

revoke all on function aspira.verlauf_aktualisiert_stelle() from public;

create trigger application_verlauf_aktualisiert_stelle
  after insert or update on aspira.application_verlauf
  for each row execute function aspira.verlauf_aktualisiert_stelle();

commit;

-- Kontrolle: erwartet 2 Zeilen (INSERT, UPDATE) für application_verlauf
select event_object_table as tabelle, trigger_name, event_manipulation as bei
from information_schema.triggers
where trigger_schema = 'aspira' and event_object_table = 'application_verlauf'
order by bei;
