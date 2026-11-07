// Store für den Verlauf der Stellen (Tabelle application_verlauf).
// Einträge werden je Stelle geladen und nach Stellen-id abgelegt.
// Zusätzlich eine lokale Kopie, damit der Verlauf auch offline lesbar ist.

import { ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '../lib/supabase'
import { useAuthStore } from './auth'
import { verlaufSortieren } from '../types/verlauf'
import type { VerlaufEintrag, VerlaufInput } from '../types/verlauf'
import { verlaufCacheLesen, verlaufCacheSchreiben } from '../lib/verlaufCache'
import type { VerlaufProStelle } from '../lib/verlaufCache'
import { freundlicherFehler, fehlerText } from '../lib/fehler'

const OFFLINE_SPEICHERN = 'Keine Internetverbindung – Speichern ist gerade nicht möglich.'

export const useVerlaufStore = defineStore('verlauf', () => {
  // Start: lokale Kopie laden → offline sofort lesbar.
  // Stellen-id → Einträge (bereits sortiert, neueste zuerst)
  const proStelle = ref<VerlaufProStelle>(verlaufCacheLesen())
  const loading = ref(false)
  const error = ref('')

  // Einträge einer Stelle sortiert ablegen und die lokale Kopie aktualisieren.
  function ablegen(applicationId: string, liste: VerlaufEintrag[]) {
    proStelle.value[applicationId] = verlaufSortieren(liste)
    verlaufCacheSchreiben(proStelle.value)
  }

  async function laden(applicationId: string) {
    loading.value = true
    error.value = ''
    try {
      const { data, error: err } = await supabase
        .from('application_verlauf')
        .select('*')
        .eq('application_id', applicationId)
      if (err) throw err
      ablegen(applicationId, data as VerlaufEintrag[])
    } catch (e) {
      // Offline: die lokale Kopie (falls vorhanden) bleibt einfach stehen.
      if (!navigator.onLine) {
        if (!proStelle.value[applicationId]) {
          error.value = 'Keine Internetverbindung – der Verlauf ist noch nicht gespeichert.'
        }
      } else {
        error.value = freundlicherFehler(fehlerText(e))
      }
    } finally {
      loading.value = false
    }
  }

  async function anlegen(applicationId: string, input: VerlaufInput): Promise<VerlaufEintrag> {
    if (!navigator.onLine) throw new Error(OFFLINE_SPEICHERN)
    const auth = useAuthStore()
    const { data, error: err } = await supabase
      .from('application_verlauf')
      .insert({ ...input, application_id: applicationId, user_id: auth.user?.id })
      .select()
      .single()
    if (err) throw err
    ablegen(applicationId, [...(proStelle.value[applicationId] ?? []), data as VerlaufEintrag])
    return data as VerlaufEintrag
  }

  async function aendern(eintrag: VerlaufEintrag, input: VerlaufInput): Promise<VerlaufEintrag> {
    if (!navigator.onLine) throw new Error(OFFLINE_SPEICHERN)
    const { data, error: err } = await supabase
      .from('application_verlauf')
      .update(input)
      .eq('id', eintrag.id)
      .select()
      .single()
    if (err) throw err
    const liste = proStelle.value[eintrag.application_id] ?? []
    ablegen(
      eintrag.application_id,
      liste.map((e) => (e.id === eintrag.id ? (data as VerlaufEintrag) : e)),
    )
    return data as VerlaufEintrag
  }

  async function loeschen(eintrag: VerlaufEintrag): Promise<void> {
    if (!navigator.onLine) {
      throw new Error('Keine Internetverbindung – Löschen ist gerade nicht möglich.')
    }
    const { error: err } = await supabase
      .from('application_verlauf')
      .delete()
      .eq('id', eintrag.id)
    if (err) throw err
    const liste = proStelle.value[eintrag.application_id] ?? []
    ablegen(
      eintrag.application_id,
      liste.filter((e) => e.id !== eintrag.id),
    )
  }

  return { proStelle, loading, error, laden, anlegen, aendern, loeschen }
})
