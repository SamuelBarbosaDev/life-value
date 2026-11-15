<script setup lang="ts">
/**
 * Barra horizontal segmentada (partes de um todo). Legenda com rótulos diretos e
 * tabela acessível — a identidade nunca depende só da cor.
 */
import type { Segment } from '~/types/chart'
const props = defineProps<{ segments: Segment[]; title: string; unit?: string; format?: (v: number) => string }>()
const total = computed(() => props.segments.reduce((s, x) => s + Math.max(0, x.value), 0))
const visible = computed(() => props.segments.filter((s) => s.value > 0))
const active = ref<number | null>(null)
const pct = (v: number) => (total.value > 0 ? (v / total.value) * 100 : 0)
const fmt = (s: Segment) => s.display ?? (props.format ? props.format(s.value) : String(s.value))
</script>

<template>
  <figure class="stackbar">
    <figcaption class="sr-only">{{ title }}</figcaption>
    <div class="bar" role="img" :aria-label="`${title}: ` + visible.map((s) => `${s.label} ${Math.round(pct(s.value))}%`).join(', ')">
      <div
        v-for="(s, i) in visible"
        :key="s.label"
        class="seg"
        :class="{ dim: active !== null && active !== i }"
        :style="{ flexGrow: s.value, background: s.color }"
        @mouseenter="active = i"
        @mouseleave="active = null"
      />
    </div>
    <ul class="legend">
      <li v-for="(s, i) in visible" :key="s.label" :class="{ on: active === i }" @mouseenter="active = i" @mouseleave="active = null">
        <span class="sw" :style="{ background: s.color }" />
        <span class="lbl">{{ s.label }}</span>
        <span class="val num">{{ fmt(s) }}</span>
        <span class="pc num subtle">{{ Math.round(pct(s.value)) }}%</span>
      </li>
    </ul>
  </figure>
</template>

<style scoped>
.stackbar { container-type: inline-size; margin: 0; display: flex; flex-direction: column; gap: var(--s-4); }
.bar { display: flex; gap: 2px; height: 28px; border-radius: 8px; overflow: hidden; background: var(--surface-2); }
.seg { min-width: 3px; transition: opacity 0.15s var(--ease); }
.seg:first-child { border-radius: 8px 0 0 8px; }
.seg:last-child { border-radius: 0 8px 8px 0; }
.seg.dim { opacity: 0.35; }
.legend { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 2px; }
@container (min-width: 600px) { .legend { grid-template-columns: 1fr 1fr; column-gap: var(--s-6); } }
.legend li { display: grid; grid-template-columns: 12px 1fr auto 44px; align-items: center; gap: var(--s-2); padding: 6px 4px; border-radius: 6px; font-size: var(--fs-sm); }
.legend li.on { background: var(--surface-2); }
.sw { width: 12px; height: 12px; border-radius: 3px; }
.lbl { color: var(--text-2); }
.val { font-weight: 650; text-align: right; white-space: nowrap; }
.pc { text-align: right; font-size: var(--fs-xs); }
</style>
