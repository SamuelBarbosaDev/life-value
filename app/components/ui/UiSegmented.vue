<script setup lang="ts" generic="T extends string | number | boolean">
/** Controle segmentado acessível (grupo de botões com aria-pressed). */
const props = defineProps<{ modelValue: T; options: { value: T; label: string }[]; label: string; full?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [T] }>()
</script>

<template>
  <div class="segmented" :class="{ full: props.full }" role="group" :aria-label="props.label">
    <button
      v-for="o in props.options"
      :key="String(o.value)"
      type="button"
      :aria-pressed="o.value === props.modelValue"
      @click="emit('update:modelValue', o.value)"
    >
      {{ o.label }}
    </button>
  </div>
</template>
