-- 007 – Altlasten der KI-Stärken-Analyse entfernen
--   - Tabelle aspira.cv (Lebenslauf-Text der früheren Seite „Mein CV")
--   - Spalten last_analysis, analyzed_at, gaps in aspira.applications
--
-- ERST NACH dem Deploy der Frontend-Version ohne KI-Analyse und „Mein CV" ausführen!
-- Vorher greift die live laufende App noch auf aspira.cv zu („Mein CV" würde mit
-- Fehler laden).
--
-- VORHER SICHERN (sicherung/, npm run export): Gespeicherte Analysen und Lebenslauf-
-- Text sind danach unwiederbringlich weg. Die Analysen landen in der Sicherung, solange
-- die Spalten noch existieren (applications wird komplett exportiert). Die Tabelle cv
-- sichert das Skript nicht mehr – wer den CV-Text behalten will, kopiert ihn vorher im
-- Dashboard (Table Editor → aspira.cv).
--
-- Eine Transaktion: alles oder nichts.

begin;

-- Nimmt Trigger (cv_updated_at), Policy, Rechte und Constraints der Tabelle mit.
-- Bewusst ohne "cascade": Hängt noch etwas Unerwartetes an der Tabelle, bricht die
-- Migration ab, statt es still mitzulöschen.
drop table aspira.cv;

alter table aspira.applications
  drop column last_analysis,
  drop column analyzed_at,
  drop column gaps;

commit;

notify pgrst, 'reload schema';

-- Kontrolle danach (optional): muss 0 Zeilen liefern.
-- select table_name, column_name from information_schema.columns
-- where table_schema = 'aspira'
--   and (table_name = 'cv' or column_name in ('last_analysis', 'analyzed_at', 'gaps'));
