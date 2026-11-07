<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApplicationsStore } from '../stores/applications'
import { listenPfad } from '../types/application'
import type { Application } from '../types/application'
import StatusChip from '../components/applications/StatusChip.vue'
import StaerkenAnalyse from '../components/applications/StaerkenAnalyse.vue'
import VerlaufSection from '../components/applications/VerlaufSection.vue'
import { analyseAktiv } from '../lib/analyse'
import { datumMitAbstand } from '../lib/datum'

const route = useRoute()
const router = useRouter()
const store = useApplicationsStore()

const id = route.params.id as string
const bewerbung = ref<Application | null>(null)
const laden = ref(true)

// Zurück zur passenden Liste: Merkliste oder "Meine Stellen".
const zurueckPfad = computed(() => (bewerbung.value ? listenPfad(bewerbung.value.status) : '/'))

const loeschDialog = ref(false)
const loescht = ref(false)

// Neue KI-Analysen nur, wenn sie eingeschaltet ist (VITE_ANALYSE_AKTIV=true) UND ein
// Backend erreichbar ist: lokal (Entwicklung) oder mit VITE_API_URL (gehostetes Backend).
// Gespeicherte Ergebnisse bleiben auch bei pausierter Analyse sichtbar.
const kiAktiv =
  analyseAktiv(import.meta.env.VITE_ANALYSE_AKTIV) &&
  (import.meta.env.DEV || !!import.meta.env.VITE_API_URL)

onMounted(async () => {
  bewerbung.value = await store.getById(id)
  laden.value = false
})

// Neuer/geänderter Verlaufs-Eintrag setzt in der Datenbank „Zuletzt geändert" (Trigger, 005)
// → Stelle neu laden, damit die Anzeige stimmt.
async function verlaufGeaendert() {
  const neu = await store.getById(id)
  if (neu) bewerbung.value = neu
}

function bearbeiten() {
  router.push({ name: 'edit', params: { id } })
}

async function loeschenBestaetigt() {
  loescht.value = true
  const ziel = zurueckPfad.value // vor dem Löschen merken
  try {
    await store.remove(id)
    router.push(ziel) // zurück zur Liste
  } finally {
    loescht.value = false
    loeschDialog.value = false
  }
}
</script>

<template>
  <v-container class="py-6" style="max-width: 640px">
    <v-btn variant="text" prepend-icon="mdi-arrow-left" class="mb-4" :to="zurueckPfad">
      Zurück zur Liste
    </v-btn>

    <div v-if="laden" class="text-center py-8">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <v-card v-else-if="bewerbung">
      <v-card-item>
        <v-card-title class="text-h5">{{ bewerbung.company_name }}</v-card-title>
        <v-card-subtitle>{{ bewerbung.position || '—' }}</v-card-subtitle>
      </v-card-item>

      <v-card-text>
        <div
          class="mb-2"
          style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center"
        >
          <StatusChip :status="bewerbung.status" />
        </div>

        <!-- Wann hat sich zuletzt etwas getan? -->
        <div class="text-caption text-medium-emphasis mb-4">
          Zuletzt geändert: {{ datumMitAbstand(bewerbung.updated_at) }}
        </div>

        <v-list density="compact" class="bg-transparent">
          <v-list-item
            v-if="bewerbung.application_date"
            prepend-icon="mdi-calendar"
            :title="bewerbung.application_date"
            subtitle="Beworben am"
          />
          <v-list-item
            v-if="bewerbung.next_deadline"
            prepend-icon="mdi-calendar-clock"
            :title="bewerbung.next_deadline"
            subtitle="Nächster Termin"
          />
          <v-list-item
            v-if="bewerbung.interview_chance !== null"
            prepend-icon="mdi-percent"
            :title="`${bewerbung.interview_chance}%`"
            subtitle="Chance auf Erstgespräch (Einschätzung)"
          />
          <v-list-item
            v-if="bewerbung.source"
            prepend-icon="mdi-magnify"
            :title="bewerbung.source"
            subtitle="Quelle"
          />
          <v-list-item
            v-if="bewerbung.application_channel"
            prepend-icon="mdi-send-outline"
            :title="bewerbung.application_channel"
            subtitle="Beworben über"
          />
          <v-list-item
            v-if="bewerbung.contact_person"
            prepend-icon="mdi-account"
            :title="bewerbung.contact_person"
            subtitle="Ansprechpartner"
          />
          <v-list-item
            v-if="bewerbung.job_url"
            prepend-icon="mdi-link-variant"
            subtitle="Link zur Stelle"
          >
            <template #title>
              <a :href="bewerbung.job_url" target="_blank" rel="noopener">
                {{ bewerbung.job_url }}
              </a>
            </template>
          </v-list-item>
        </v-list>

        <div v-if="bewerbung.notes" class="mt-4">
          <div class="text-subtitle-2 mb-1">Allgemeine Notizen</div>
          <p style="white-space: pre-wrap">{{ bewerbung.notes }}</p>
        </div>

        <VerlaufSection :application-id="bewerbung.id" @geaendert="verlaufGeaendert" />

        <!-- Stellenbeschreibung + Anschreiben: direkt unter den Notizen, nur der Titel, ausklappbar -->
        <v-expansion-panels
          v-if="bewerbung.job_description || bewerbung.cover_letter"
          class="mt-4"
        >
          <v-expansion-panel v-if="bewerbung.job_description" title="Stellenbeschreibung">
            <v-expansion-panel-text>
              <p style="white-space: pre-wrap" class="text-body-2">
                {{ bewerbung.job_description }}
              </p>
            </v-expansion-panel-text>
          </v-expansion-panel>
          <v-expansion-panel v-if="bewerbung.cover_letter" title="Anschreiben">
            <v-expansion-panel-text>
              <p style="white-space: pre-wrap" class="text-body-2">
                {{ bewerbung.cover_letter }}
              </p>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>

        <!-- KI-Stärken-Analyse: starten nur wenn aktiv; Gespeichertes immer sichtbar -->
        <div v-if="kiAktiv || bewerbung.last_analysis || bewerbung.gaps" class="mt-4">
          <StaerkenAnalyse :application="bewerbung" :aktiv="kiAktiv" />
        </div>
      </v-card-text>

      <v-card-actions>
        <v-btn color="primary" prepend-icon="mdi-pencil" @click="bearbeiten">
          Bearbeiten
        </v-btn>
        <v-spacer />
        <v-btn
          color="error"
          variant="text"
          prepend-icon="mdi-delete"
          @click="loeschDialog = true"
        >
          Löschen
        </v-btn>
      </v-card-actions>
    </v-card>

    <v-alert v-else type="warning">Stelle nicht gefunden.</v-alert>

    <!-- Sicherheitsabfrage vor dem Löschen -->
    <v-dialog v-model="loeschDialog" max-width="400">
      <v-card>
        <v-card-title>Wirklich löschen?</v-card-title>
        <v-card-text>Diese Stelle wird dauerhaft entfernt.</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="loeschDialog = false">Abbrechen</v-btn>
          <v-btn color="error" :loading="loescht" @click="loeschenBestaetigt">
            Löschen
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
