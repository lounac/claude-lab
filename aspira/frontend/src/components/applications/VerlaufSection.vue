<script setup lang="ts">
// Der Verlauf einer Stelle auf der Detailseite: datierte Einträge, neueste oben, zugeklappt.
// „+ Eintrag" öffnet einen Dialog; aufgeklappte Einträge lassen sich bearbeiten/löschen.
import { ref, computed, onMounted } from 'vue'
import { useVerlaufStore } from '../../stores/verlauf'
import { VERLAUF_ARTEN, VERLAUF_ART_INFO, verlaufKopf } from '../../types/verlauf'
import type { VerlaufArt, VerlaufEintrag } from '../../types/verlauf'
import { datumKurz, datumIso } from '../../lib/datum'
import { fehlerText } from '../../lib/fehler'

const props = defineProps<{ applicationId: string }>()

// Meldet der Detailseite: Eintrag angelegt/geändert → „Zuletzt geändert" neu laden.
const emit = defineEmits<{ geaendert: [] }>()

const store = useVerlaufStore()
const eintraege = computed(() => store.proStelle[props.applicationId] ?? [])

// Welche Einträge sind aufgeklappt? (ids – bleibt richtig, auch wenn sich die Reihenfolge ändert)
const offen = ref<string[]>([])

// Auswahl im Dialog: Titel anzeigen, Schlüssel speichern.
const artOptionen = VERLAUF_ARTEN.map((art) => ({ title: VERLAUF_ART_INFO[art].titel, value: art }))

const dialog = ref(false)
const bearbeitet = ref<VerlaufEintrag | null>(null) // null = neuer Eintrag
const speichert = ref(false)
const fehler = ref('') // Fehler im Dialog
const aktionsFehler = ref('') // Fehler beim Löschen
const form = ref<{ datum: string; art: VerlaufArt; betreff: string; text: string }>({
  datum: '',
  art: 'email_erhalten',
  betreff: '',
  text: '',
})

onMounted(() => store.laden(props.applicationId))

function neu() {
  bearbeitet.value = null
  form.value = { datum: datumIso(), art: 'email_erhalten', betreff: '', text: '' }
  fehler.value = ''
  dialog.value = true
}

function bearbeiten(eintrag: VerlaufEintrag) {
  bearbeitet.value = eintrag
  form.value = {
    datum: eintrag.datum,
    art: eintrag.art,
    betreff: eintrag.betreff ?? '',
    text: eintrag.text,
  }
  fehler.value = ''
  dialog.value = true
}

async function speichern() {
  if (!form.value.datum || !form.value.text.trim()) {
    fehler.value = 'Bitte Datum und Text angeben.'
    return
  }
  speichert.value = true
  fehler.value = ''
  try {
    const eingabe = {
      datum: form.value.datum,
      art: form.value.art,
      betreff: form.value.betreff.trim() || null,
      text: form.value.text.trim(),
    }
    if (bearbeitet.value) {
      await store.aendern(bearbeitet.value, eingabe)
    } else {
      const neuer = await store.anlegen(props.applicationId, eingabe)
      offen.value = [...offen.value, neuer.id] // neuen Eintrag gleich aufgeklappt zeigen
    }
    dialog.value = false
    emit('geaendert')
  } catch (e) {
    fehler.value = fehlerText(e, 'Speichern fehlgeschlagen.')
  } finally {
    speichert.value = false
  }
}

async function loeschen(eintrag: VerlaufEintrag) {
  if (!confirm(`Eintrag „${verlaufKopf(eintrag)}" vom ${datumKurz(eintrag.datum)} wirklich löschen?`)) {
    return
  }
  aktionsFehler.value = ''
  try {
    await store.loeschen(eintrag)
  } catch (e) {
    aktionsFehler.value = fehlerText(e, 'Löschen fehlgeschlagen.')
  }
}
</script>

<template>
  <div class="mt-4">
    <div class="d-flex align-center mb-1">
      <span class="text-subtitle-2">Verlauf</span>
      <v-spacer />
      <v-btn size="small" variant="tonal" prepend-icon="mdi-plus" @click="neu">Eintrag</v-btn>
    </div>

    <v-alert
      v-if="store.error || aktionsFehler"
      type="warning"
      density="compact"
      variant="tonal"
      class="mb-2"
    >
      {{ store.error || aktionsFehler }}
    </v-alert>

    <v-progress-linear v-if="store.loading && !eintraege.length" indeterminate color="primary" />

    <div v-else-if="!eintraege.length" class="text-body-2 text-medium-emphasis">
      Noch keine Einträge – z. B. E-Mails, Telefonate oder Gespräche.
    </div>

    <v-expansion-panels v-else v-model="offen" multiple>
      <v-expansion-panel v-for="eintrag in eintraege" :key="eintrag.id" :value="eintrag.id">
        <v-expansion-panel-title>
          <!-- Kopf: Datum · Art-Icon · Betreff (bzw. erste Textzeile) -->
          <div class="d-flex align-center" style="gap: 8px; min-width: 0">
            <span class="text-caption text-medium-emphasis" style="white-space: nowrap">
              {{ datumKurz(eintrag.datum) }}
            </span>
            <v-icon
              :icon="VERLAUF_ART_INFO[eintrag.art].icon"
              :title="VERLAUF_ART_INFO[eintrag.art].titel"
              size="small"
            />
            <span class="text-truncate">{{ verlaufKopf(eintrag) }}</span>
          </div>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <div class="text-caption text-medium-emphasis mb-1">
            {{ VERLAUF_ART_INFO[eintrag.art].titel }}
          </div>
          <p style="white-space: pre-wrap" class="text-body-2">{{ eintrag.text }}</p>
          <div class="d-flex justify-end mt-2" style="gap: 4px">
            <v-btn
              size="small"
              variant="text"
              prepend-icon="mdi-pencil"
              @click="bearbeiten(eintrag)"
            >
              Bearbeiten
            </v-btn>
            <v-btn
              size="small"
              variant="text"
              color="error"
              prepend-icon="mdi-delete"
              @click="loeschen(eintrag)"
            >
              Löschen
            </v-btn>
          </div>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>

    <v-dialog v-model="dialog" max-width="560">
      <v-card>
        <v-card-title>{{ bearbeitet ? 'Eintrag bearbeiten' : 'Neuer Eintrag' }}</v-card-title>
        <v-card-text>
          <div class="d-flex flex-wrap" style="gap: 12px">
            <v-text-field
              v-model="form.datum"
              label="Datum *"
              type="date"
              style="min-width: 160px"
            />
            <v-select
              v-model="form.art"
              :items="artOptionen"
              label="Art"
              style="min-width: 200px"
            />
          </div>
          <v-text-field v-model="form.betreff" label="Betreff (optional)" />
          <v-textarea
            v-model="form.text"
            label="Text *"
            rows="6"
            max-rows="16"
            auto-grow
          />
          <v-alert v-if="fehler" type="error" density="compact">{{ fehler }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Abbrechen</v-btn>
          <v-btn color="primary" :loading="speichert" @click="speichern">Speichern</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
