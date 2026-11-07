<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApplicationsStore } from '../stores/applications'
import { APPLICATION_STATUSES, BEWERBUNGSWEGE, listenPfad } from '../types/application'
import type { ApplicationInput, ApplicationStatus } from '../types/application'

const route = useRoute()
const router = useRouter()
const store = useApplicationsStore()

// Hat die Adresse eine id? Dann sind wir im Bearbeiten-Modus, sonst Neu-Modus.
const id = computed(() => route.params.id as string | undefined)
const istBearbeiten = computed(() => !!id.value)

// Auswahlliste für das Status-Dropdown (als normales Array).
const statusOptionen = [...APPLICATION_STATUSES]
const bewerbungswegOptionen = [...BEWERBUNGSWEGE]

// Die Eingabefelder. Start-Status: "beworben".
const form = reactive<ApplicationInput>({
  company_name: '',
  position: '',
  status: 'beworben',
  source: '',
  application_channel: null,
  contact_person: '',
  application_date: null,
  job_url: '',
  job_description: '',
  cover_letter: '',
  notes: '',
  next_deadline: null,
  interview_chance: null,
})

// Kommt man von der gefilterten Liste (z. B. Filter "interessant"), wird der
// Status als Vorauswahl übernommen – nur beim Neu-Anlegen.
const statusAusFilter = route.query.status
if (
  !istBearbeiten.value &&
  typeof statusAusFilter === 'string' &&
  (APPLICATION_STATUSES as readonly string[]).includes(statusAusFilter)
) {
  form.status = statusAusFilter as ApplicationStatus
}

// Von welcher Liste kommt man? Dorthin führt "Abbrechen" zurück.
const herkunftsStatus = ref<ApplicationStatus>(form.status)

const fehler = ref('')
const laeuft = ref(false)
const laden = ref(false)

// Im Bearbeiten-Modus: bestehende Bewerbung laden und ins Formular füllen.
onMounted(async () => {
  if (istBearbeiten.value && id.value) {
    laden.value = true
    const vorhandene = await store.getById(id.value)
    if (vorhandene) {
      form.company_name = vorhandene.company_name
      form.position = vorhandene.position
      form.status = vorhandene.status
      herkunftsStatus.value = vorhandene.status
      form.source = vorhandene.source ?? ''
      form.application_channel = vorhandene.application_channel
      form.contact_person = vorhandene.contact_person ?? ''
      form.application_date = vorhandene.application_date
      form.job_url = vorhandene.job_url ?? ''
      form.job_description = vorhandene.job_description ?? ''
      form.cover_letter = vorhandene.cover_letter ?? ''
      form.notes = vorhandene.notes ?? ''
      form.next_deadline = vorhandene.next_deadline
      form.interview_chance = vorhandene.interview_chance
    }
    laden.value = false
  }
})

// Leere Texte in echte "Leerwerte" (null) umwandeln – wichtig für Datumsfelder.
function bereinigt(): ApplicationInput {
  const leerZuNull = (v: string | null) => (v === '' ? null : v)
  return {
    company_name: form.company_name,
    position: form.position,
    status: form.status,
    source: leerZuNull(form.source),
    application_channel: form.application_channel ?? null, // "Leeren" im Dropdown liefert sonst undefined
    contact_person: leerZuNull(form.contact_person),
    application_date: leerZuNull(form.application_date),
    job_url: leerZuNull(form.job_url),
    job_description: leerZuNull(form.job_description),
    cover_letter: leerZuNull(form.cover_letter),
    notes: leerZuNull(form.notes),
    next_deadline: leerZuNull(form.next_deadline),
    interview_chance: form.interview_chance,
  }
}

// Macht aus einem unbekannten Fehler (auch Supabase-Objekten) einen lesbaren Text.
function fehlerText(e: unknown): string {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object') {
    const o = e as Record<string, unknown>
    const teile = [o.message, o.details, o.hint].filter(Boolean)
    if (teile.length) return teile.join(' — ')
    return JSON.stringify(e)
  }
  return String(e)
}

async function speichern() {
  if (!form.company_name) {
    fehler.value = 'Bitte gib mindestens den Firmennamen ein.'
    return
  }
  fehler.value = ''
  laeuft.value = true
  try {
    if (istBearbeiten.value && id.value) {
      await store.update(id.value, bereinigt())
    } else {
      await store.create(bereinigt())
    }
    router.push(listenPfad(form.status)) // zur Liste, in der der Eintrag jetzt steht
  } catch (e) {
    fehler.value = fehlerText(e)
  } finally {
    laeuft.value = false
  }
}

function abbrechen() {
  router.push(listenPfad(herkunftsStatus.value))
}
</script>

<template>
  <v-container class="py-6" style="max-width: 640px">
    <h2 class="text-h5 mb-4">
      {{ istBearbeiten ? 'Stelle bearbeiten' : 'Neue Stelle' }}
    </h2>

    <div v-if="laden" class="text-center py-8">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <v-form v-else @submit.prevent="speichern">
      <v-text-field
        v-model="form.company_name"
        label="Firma *"
        prepend-inner-icon="mdi-domain"
      />
      <v-text-field v-model="form.position" label="Position" />

      <v-select v-model="form.status" :items="statusOptionen" label="Status" />

      <v-text-field
        v-model="form.application_date"
        label="Beworben am"
        type="date"
      />
      <v-text-field
        v-model="form.next_deadline"
        label="Nächster Termin"
        type="date"
      />

      <div class="mb-4">
        <div class="d-flex align-center justify-space-between">
          <span class="text-body-2">
            Einschätzung: Chance auf Einladung zum Erstgespräch
          </span>
          <v-btn
            v-if="form.interview_chance !== null"
            size="small"
            variant="text"
            density="compact"
            @click="form.interview_chance = null"
          >
            Zurücksetzen
          </v-btn>
        </div>
        <v-slider
          :model-value="form.interview_chance ?? 0"
          min="0"
          max="100"
          step="5"
          thumb-label="always"
          :color="form.interview_chance === null ? 'grey' : 'primary'"
          hide-details
          @update:model-value="form.interview_chance = $event"
        >
          <template #append>
            <span class="text-body-2" style="min-width: 44px">
              {{ form.interview_chance === null ? '–' : `${form.interview_chance}%` }}
            </span>
          </template>
        </v-slider>
      </div>

      <v-text-field v-model="form.source" label="Quelle (wo gefunden)" />
      <v-select
        v-model="form.application_channel"
        :items="bewerbungswegOptionen"
        label="Beworben über"
        clearable
      />
      <v-text-field v-model="form.contact_person" label="Ansprechpartner" />
      <v-text-field v-model="form.job_url" label="Link zur Stelle" type="url" />
      <v-textarea
        v-model="form.job_description"
        label="Stellenbeschreibung (für die KI-Analyse)"
        hint="Den Anzeigentext hier einfügen – dagegen vergleicht die Stärken-Analyse deinen CV."
        persistent-hint
        rows="4"
        class="mb-2"
      />
      <v-textarea
        v-model="form.cover_letter"
        label="Anschreiben"
        hint="Das tatsächlich verschickte Anschreiben – nur zur Ablage, damit du es griffbereit hast."
        persistent-hint
        rows="4"
        class="mb-2"
      />
      <v-textarea
        v-model="form.notes"
        label="Allgemeine Notizen"
        hint="Feste Infos wie Gehalt, Team, Eindrücke. E-Mails und Telefonate gehören in den Verlauf (Detailseite)."
        persistent-hint
        rows="3"
        class="mb-2"
      />

      <v-alert v-if="fehler" type="error" density="compact" class="mb-3">
        {{ fehler }}
      </v-alert>

      <div class="d-flex" style="gap: 8px">
        <v-btn type="submit" color="primary" :loading="laeuft">Speichern</v-btn>
        <v-btn variant="text" @click="abbrechen">Abbrechen</v-btn>
      </div>
    </v-form>
  </v-container>
</template>
