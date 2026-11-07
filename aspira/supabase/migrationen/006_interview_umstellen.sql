-- 006 – 'interview' → '1. interview' umstellen und alten Wert verbieten (#51)
--
-- ERST NACH dem Deploy der neuen Frontend-Version ausführen!
-- Vorher kennt die live laufende App '1. interview' nicht (Chip ohne Farbe,
-- Speichern mit dem alten Wert würde nach dieser Migration abgelehnt).
--
-- Eine Transaktion: alles oder nichts.

begin;

-- Die Umstellung soll „Zuletzt geändert“ der betroffenen Stellen NICHT verändern
-- → updated_at-Trigger (003) nur für diese Änderung abschalten.
alter table aspira.applications disable trigger applications_updated_at;

update aspira.applications set status = '1. interview' where status = 'interview';

alter table aspira.applications enable trigger applications_updated_at;

-- Status-Regel ohne den alten Wert 'interview'
alter table aspira.applications drop constraint applications_status_check;
alter table aspira.applications
  add constraint applications_status_check check (status = any (array[
    'interessant', 'Telefonat nach Recruiter-Anfrage', 'in vorbereitung', 'beworben',
    '1. interview', '2. interview',
    'warte auf Rückmeldung', 'zusage', 'absage', 'zurückgezogen'
  ]));

commit;

notify pgrst, 'reload schema';

-- Kontrolle: Stellen je Status – es darf KEINE Zeile 'interview' mehr geben.
select status, count(*) as anzahl
from aspira.applications
group by status
order by status;
