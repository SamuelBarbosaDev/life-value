<script setup lang="ts">
/**
 * Campo numérico que aceita o formato brasileiro (1.234,56) e o internacional (1234.56).
 * Usa type="text" + inputmode="decimal" para funcionar com o teclado de vírgula do celular.
 */
import { formatNumber, parseLocaleNumber } from '#core/format'

const props = withDefaults(
  defineProps<{
    modelValue: number | null
    id?: string
    prefix?: string
    suffix?: string
    min?: number
    max?: number
    decimals?: number
    nullable?: boolean
    placeholder?: string
    describedBy?: string
    invalid?: boolean
    integer?: boolean
  }>(),
  { decimals: 2, nullable: false },
)
const emit = defineEmits<{ 'update:modelValue': [number | null] }>()

const text = ref('')
const focused = ref(false)
const localError = ref(false)

function fmt(v: number | null) {
  if (v == null || !Number.isFinite(v)) return ''
  return formatNumber(v, props.integer ? 0 : props.decimals)
}

watch(
  () => props.modelValue,
  (v) => {
    if (!focused.value) text.value = fmt(v)
  },
  { immediate: true },
)

function onInput(e: Event) {
  text.value = (e.target as HTMLInputElement).value
  const v = parseLocaleNumber(text.value)
  if (v === null) {
    localError.value = false
    emit('update:modelValue', props.nullable ? null : 0)
    return
  }
  if (Number.isNaN(v)) {
    localError.value = true
    return
  }
  let n = props.integer ? Math.round(v) : v
  localError.value = (props.min != null && n < props.min) || (props.max != null && n > props.max)
  if (props.min != null) n = Math.max(props.min, n)
  if (props.max != null) n = Math.min(props.max, n)
  emit('update:modelValue', n)
}

function onBlur() {
  focused.value = false
  localError.value = false
  text.value = fmt(props.modelValue)
}
</script>

<template>
  <div class="input-group" :class="{ 'is-invalid': invalid || localError }">
    <span v-if="prefix" class="input-addon">{{ prefix }}</span>
    <input
      :id="id"
      class="input num"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      :value="text"
      :placeholder="placeholder"
      :aria-describedby="describedBy"
      :aria-invalid="invalid || localError ? 'true' : undefined"
      @focus="focused = true"
      @input="onInput"
      @blur="onBlur"
    >
    <span v-if="suffix" class="input-addon">{{ suffix }}</span>
  </div>
</template>

<style scoped>
.is-invalid { border-color: var(--bad); }
</style>
