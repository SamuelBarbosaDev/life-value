<script setup lang="ts">
/**
 * Janela modal baseada em <dialog> nativo (foco preso, Esc fecha).
 * No celular aparece como "bottom sheet"; no computador, centralizada.
 */
const props = defineProps<{ open: boolean; title: string; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const el = ref<HTMLDialogElement | null>(null)

watch(
  () => props.open,
  async (v) => {
    await nextTick()
    if (!el.value) return
    if (v && !el.value.open) el.value.showModal()
    else if (!v && el.value.open) el.value.close()
  },
  { immediate: true },
)
onMounted(() => {
  if (props.open && el.value && !el.value.open) el.value.showModal()
})
function onBackdrop(e: MouseEvent) {
  if (e.target === el.value) emit('close')
}
</script>

<template>
  <dialog ref="el" class="modal" :class="{ wide }" :aria-label="title" @close="emit('close')" @click="onBackdrop">
    <div class="modal-inner">
      <header class="modal-head">
        <h2>{{ title }}</h2>
        <button type="button" class="btn btn-ghost btn-icon" aria-label="Fechar" @click="emit('close')"><UiIcon name="x" /></button>
      </header>
      <div class="modal-body"><slot /></div>
      <footer v-if="$slots.footer" class="modal-foot"><slot name="footer" /></footer>
    </div>
  </dialog>
</template>

<style scoped>
.modal {
  padding: 0; border: 0; background: var(--surface); color: var(--text);
  width: 100%; max-width: 100%; max-height: 92dvh; margin: auto auto 0;
  border-radius: var(--radius-lg) var(--radius-lg) 0 0; box-shadow: var(--shadow-lg);
}
.modal::backdrop { background: rgb(8 12 20 / 0.5); }
.modal-inner { display: flex; flex-direction: column; max-height: 92dvh; }
.modal-head { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); padding: var(--s-4) var(--s-4) var(--s-2) var(--s-5); }
.modal-head h2 { font-size: var(--fs-lg); }
.modal-body { padding: var(--s-2) var(--s-5) var(--s-5); overflow-y: auto; }
.modal-foot { display: flex; gap: var(--s-2); justify-content: flex-end; padding: var(--s-3) var(--s-5) calc(var(--s-4) + env(safe-area-inset-bottom)); border-top: 1px solid var(--border); flex-wrap: wrap; }
@media (min-width: 640px) {
  .modal { max-width: 560px; margin: auto; border-radius: var(--radius-lg); }
  .modal.wide { max-width: 760px; }
}
@media (prefers-reduced-motion: no-preference) {
  .modal[open] { animation: sheet-in 0.22s var(--ease); }
  @keyframes sheet-in { from { transform: translateY(16px); opacity: 0; } to { transform: none; opacity: 1; } }
}
</style>
