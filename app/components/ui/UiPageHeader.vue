<script setup lang="ts">
defineProps<{ title: string; eyebrow?: string; back?: string; description?: string }>()
</script>

<template>
  <header class="page-header">
    <NuxtLink v-if="back" :to="back" class="back-link"><UiIcon name="back" :size="16" /> Voltar</NuxtLink>
    <div class="row-between" style="align-items: flex-end">
      <div class="stack-sm" style="gap: 6px; min-width: 0">
        <span v-if="eyebrow" class="eyebrow">{{ eyebrow }}</span>
        <h1>{{ title }}</h1>
        <p v-if="description" class="muted" style="max-width: 62ch">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="row"><slot name="actions" /></div>
    </div>
  </header>
</template>

<style scoped>
.page-header { display: flex; flex-direction: column; gap: var(--s-3); }
.back-link { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-sm); font-weight: 600; color: var(--text-2); text-decoration: none; width: fit-content; min-height: 32px; }
.back-link:hover { color: var(--brand); }
</style>
