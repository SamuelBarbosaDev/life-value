<script setup lang="ts">
/** Duração em horas + minutos, emitida em minutos totais. */
const props = defineProps<{ modelValue: number | null; id?: string; describedBy?: string }>()
const emit = defineEmits<{ 'update:modelValue': [number | null] }>()
const hours = computed({
  get: () => (props.modelValue == null ? null : Math.floor(props.modelValue / 60)),
  set: (h) => emit('update:modelValue', h == null && minutes.value == null ? null : (h ?? 0) * 60 + (minutes.value ?? 0)),
})
const minutes = computed({
  get: () => (props.modelValue == null ? null : Math.round(props.modelValue % 60)),
  set: (m) => emit('update:modelValue', m == null && hours.value == null ? null : (hours.value ?? 0) * 60 + (m ?? 0)),
})
</script>

<template>
  <div class="duration">
    <UiNumber :id="id" v-model="hours" suffix="h" integer nullable :min="0" :max="9999" placeholder="0" :described-by="describedBy" />
    <UiNumber v-model="minutes" suffix="min" integer nullable :min="0" :max="59" placeholder="0" aria-label="Minutos" />
  </div>
</template>

<style scoped>
.duration { display: grid; grid-template-columns: 1fr 1fr; gap: var(--s-2); }
</style>
