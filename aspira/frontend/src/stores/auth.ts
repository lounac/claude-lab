// Zentraler "Speicher" für den Login-Zustand (Pinia-Store).
// Merkt sich, wer eingeloggt ist, und bietet die Login-Aktionen an.
// Eine Registrierung gibt es nicht: Konten werden im Supabase-Dashboard angelegt.

import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { cacheLeeren } from '../lib/applicationsCache'
import { verlaufCacheLeeren } from '../lib/verlaufCache'

export const useAuthStore = defineStore('auth', () => {
  // Die aktuell eingeloggte Person – oder null, wenn niemand eingeloggt ist.
  const user = ref<User | null>(null)

  // true, solange wir beim Start noch prüfen, ob eine Session existiert.
  const loading = ref(true)

  // Beim App-Start aufrufen: bestehende Session laden und auf Änderungen lauschen.
  async function init() {
    // Altlast: lokale CV-Kopie der früheren „Mein CV"-Seite vom Gerät entfernen.
    try {
      localStorage.removeItem('bt_cv')
    } catch {
      // localStorage nicht verfügbar (z. B. privater Modus) – nichts zu tun.
    }

    const { data } = await supabase.auth.getSession()
    user.value = data.session?.user ?? null
    loading.value = false

    // Reagiert automatisch auf Login/Logout (auch in anderen Tabs).
    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
    })
  }

  // Einloggen mit E-Mail + Passwort.
  async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    user.value = data.session?.user ?? null
  }

  // Ausloggen.
  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    user.value = null
    cacheLeeren() // lokale Bewerbungs-Kopie entfernen
    verlaufCacheLeeren() // lokale Verlaufs-Kopie entfernen
  }

  return { user, loading, init, signIn, signOut }
})
