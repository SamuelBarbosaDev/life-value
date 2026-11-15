<script setup lang="ts">
const props = defineProps<{ value: number; max: number; label: string; valueText?: string }>()
const pct = computed(() => (props.max > 0 ? Math.min(100, Math.max(0, (props.value / props.max) * 100)) : 0))
</script>

<template>
  <div class="progress">
    <div class="row-between small"><span class="muted">{{ label }}</span><strong class="num">{{ valueText ?? `${Math.round(pct)}%` }}</strong></div>
    <div class="track" role="progressbar" :aria-valuenow="Math.round(pct)" aria-valuemin="0" aria-valuemax="100" :aria-label="label">
      <div class="fill" :style="{ width: `${pct}%` }" />
    </div>
  </div>
</template>

<style scoped>
.progress { display: flex; flex-direction: column; gap: 6px; }
.track { height: 10px; background: var(--surface-2); border-radius: 999px; overflow: hidden; }
.fill { height: 100%; background: var(--brand); border-radius: 999px; transition: width 0.4s var(--ease); }
</style>
