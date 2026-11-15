<script setup lang="ts">
import type { Weekday } from '#core/types'

const props = defineProps<{ modelValue: Weekday[]; label?: string }>()
const emit = defineEmits<{ 'update:modelValue': [Weekday[]] }>()
// Ordem brasileira: segunda a domingo.
const DAYS: { d: Weekday; short: string; long: string }[] = [
  { d: 1, short: 'S', long: 'Segunda' },
  { d: 2, short: 'T', long: 'Terça' },
  { d: 3, short: 'Q', long: 'Quarta' },
  { d: 4, short: 'Q', long: 'Quinta' },
  { d: 5, short: 'S', long: 'Sexta' },
  { d: 6, short: 'S', long: 'Sábado' },
  { d: 0, short: 'D', long: 'Domingo' },
]
function toggle(d: Weekday) {
  const set = new Set(props.modelValue)
  if (set.has(d)) set.delete(d)
  else set.add(d)
  emit('update:modelValue', [...set].sort() as Weekday[])
}
</script>

<template>
  <div class="weekdays" role="group" :aria-label="props.label ?? 'Dias trabalhados'">
    <button
      v-for="x in DAYS"
      :key="x.d"
      type="button"
      :aria-pressed="props.modelValue.includes(x.d)"
      :aria-label="x.long"
      :title="x.long"
      @click="toggle(x.d)"
    >
      {{ x.short }}
    </button>
  </div>
</template>
