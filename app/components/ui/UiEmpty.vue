<script setup lang="ts">
defineProps<{ icon?: string; title: string; text?: string }>()
</script>

<template>
  <div class="empty">
    <div class="empty-icon"><UiIcon :name="icon ?? 'sparkles'" :size="22" /></div>
    <h3>{{ title }}</h3>
    <p v-if="text" class="muted small">{{ text }}</p>
    <div v-if="$slots.default" class="row" style="justify-content: center; margin-top: var(--s-2)"><slot /></div>
  </div>
</template>

<style scoped>
.empty { display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--s-2); padding: var(--s-8) var(--s-4); }
.empty h3 { font-size: var(--fs-md); }
.empty p { max-width: 36ch; }
.empty-icon { width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; background: var(--brand-soft); color: var(--brand); margin-bottom: var(--s-1); }
</style>
