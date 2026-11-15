<script setup lang="ts">
const { toasts, dismiss } = useToast()
</script>

<template>
  <div class="toasts" aria-live="polite" aria-atomic="false">
    <TransitionGroup name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast" :class="`toast-${t.tone}`" role="status">
        <UiIcon :name="t.tone === 'bad' ? 'alert' : t.tone === 'good' ? 'check' : 'info'" :size="18" />
        <span class="toast-msg">{{ t.message }}</span>
        <button v-if="t.action" type="button" class="toast-action" @click="t.action.run(); dismiss(t.id)">{{ t.action.label }}</button>
        <button type="button" class="toast-close" aria-label="Fechar aviso" @click="dismiss(t.id)"><UiIcon name="x" :size="16" /></button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts { position: fixed; left: 0; right: 0; bottom: calc(var(--nav-h) + var(--s-3) + env(safe-area-inset-bottom)); display: flex; flex-direction: column; align-items: center; gap: var(--s-2); padding: 0 var(--s-4); z-index: 60; pointer-events: none; }
@media (min-width: 960px) { .toasts { bottom: var(--s-6); left: var(--rail-w); } }
.toast { pointer-events: auto; display: flex; align-items: center; gap: var(--s-2); max-width: 460px; width: 100%; padding: 10px 10px 10px 14px; border-radius: var(--radius); background: var(--text); color: var(--surface); box-shadow: var(--shadow-lg); font-size: var(--fs-sm); }
.toast-good svg { color: #4ccb7f; }
.toast-bad svg { color: #ff8a80; }
.toast-msg { flex: 1; }
.toast-action { background: none; border: 0; color: #79b4ff; font-weight: 700; cursor: pointer; padding: 6px; }
.toast-close { background: none; border: 0; color: inherit; opacity: 0.7; cursor: pointer; padding: 6px; display: grid; place-items: center; }
.toast-enter-active, .toast-leave-active { transition: all 0.2s var(--ease); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(8px); }
</style>
