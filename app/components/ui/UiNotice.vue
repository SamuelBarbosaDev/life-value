<script setup lang="ts">
const props = withDefaults(defineProps<{ tone?: 'info' | 'warn' | 'bad' | 'good' }>(), { tone: 'info' })
const icon = computed(() => ({ info: 'info', warn: 'alert', bad: 'alert', good: 'check' })[props.tone])
</script>

<template>
  <div class="notice" :class="`notice-${props.tone}`" :role="props.tone === 'bad' ? 'alert' : 'note'">
    <UiIcon :name="icon" :size="18" />
    <div class="stack-sm" style="gap: 4px; min-width: 0"><slot /></div>
  </div>
</template>
