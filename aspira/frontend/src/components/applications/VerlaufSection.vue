<script setup lang="ts">
// Der Verlauf einer Stelle auf der Detailseite: datierte Einträge, neueste oben, zugeklappt.
import { computed, onMounted } from 'vue'
import { useVerlaufStore } from '../../stores/verlauf'
import { VERLAUF_ART_INFO, verlaufKopf } from '../../types/verlauf'
import { datumKurz } from '../../lib/datum'

const props = defineProps<{ applicationId: string }>()

const store = useVerlaufStore()
const eintraege = computed(() => store.proStelle[props.applicationId] ?? [])

onMounted(() => store.laden(props.applicationId))
</script>

<template>
  <div class="mt-4">
    <div class="text-subtitle-2 mb-1">Verlauf</div>

    <v-progress-linear v-if="store.loading && !eintraege.length" indeterminate color="primary" />

    <v-alert v-else-if="store.error" type="warning" density="compact" variant="tonal">
      {{ store.error }}
    </v-alert>

    <div v-else-if="!eintraege.length" class="text-body-2 text-medium-emphasis">
      Noch keine Einträge.
    </div>

    <v-expansion-panels v-else multiple>
      <v-expansion-panel v-for="eintrag in eintraege" :key="eintrag.id">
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
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>
