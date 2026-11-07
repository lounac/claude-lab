<script setup lang="ts">
import type { ApplicationStatus } from '../../types/application'

const props = defineProps<{ status: ApplicationStatus }>()

// Jeder Status bekommt eine eigene Farbe (Vuetify-Farbnamen).
// Record<ApplicationStatus, string> sorgt dafür, dass TypeScript meckert,
// falls mal ein Status ohne Farbe vergessen wird.
const farben: Record<ApplicationStatus, string> = {
  interessant: 'blue-grey',
  'Telefonat nach Recruiter-Anfrage': 'cyan',
  'in vorbereitung': 'orange',
  beworben: 'teal',
  '1. interview': 'deep-purple',
  '2. interview': 'purple',
  'warte auf Rückmeldung': 'indigo',
  zusage: 'green',
  absage: 'red',
  zurückgezogen: 'grey',
}
</script>

<template>
  <v-chip
    :color="farben[props.status]"
    size="small"
    variant="flat"
    label
    class="text-capitalize"
  >
    {{ props.status }}
  </v-chip>
</template>
