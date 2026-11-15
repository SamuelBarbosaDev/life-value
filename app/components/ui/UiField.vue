<script setup lang="ts">
/** Rótulo + controle + dica/erro, com ids conectados para leitores de tela. */
const props = defineProps<{ label: string; hint?: string; error?: string | null; optional?: boolean }>()
const id = useId()
</script>

<template>
  <div class="field">
    <label :for="id" class="field-label">
      {{ props.label }}<span v-if="props.optional" class="subtle" style="font-weight: 400"> (opcional)</span>
    </label>
    <slot :id="id" :described-by="props.hint || props.error ? `${id}-desc` : undefined" :invalid="!!props.error" />
    <p v-if="props.error" :id="`${id}-desc`" class="field-error" role="alert">{{ props.error }}</p>
    <p v-else-if="props.hint" :id="`${id}-desc`" class="field-hint">{{ props.hint }}</p>
  </div>
</template>
