<script setup lang="ts">
/** Rosca para poucas partes de um todo (≤ 6). Legenda direta + valor no centro. */
import type { Segment } from '~/types/chart'

const props = defineProps<{ segments: Segment[]; title: string; centerLabel?: string; centerValue?: string; format?: (v: number) => string }>()
const total = computed(() => props.segments.reduce((s, x) => s + Math.max(0, x.value), 0))
const active = ref<number | null>(null)
const R = 42
const STROKE = 14
const C = 2 * Math.PI * R
const GAP = 1.2 // ~2px de espaço entre segmentos

const arcs = computed(() => {
  let offset = 0
  const items = props.segments.filter((s) => s.value > 0)
  return items.map((s, i) => {
    const len = total.value > 0 ? (s.value / total.value) * C : 0
    const dash = Math.max(0.1, len - (items.length > 1 ? GAP : 0))
    const arc = { ...s, i, dasharray: `${dash} ${C - dash}`, dashoffset: -offset, pct: total.value > 0 ? (s.value / total.value) * 100 : 0 }
    offset += len
    return arc
  })
})
const fmt = (s: Segment) => s.display ?? (props.format ? props.format(s.value) : String(s.value))
</script>

<template>
  <div class="donut-wrap"><figure class="donut">
    <figcaption class="sr-only">{{ title }}</figcaption>
    <div class="ring">
      <svg viewBox="0 0 100 100" role="img" :aria-label="`${title}: ` + arcs.map((a) => `${a.label} ${Math.round(a.pct)}%`).join(', ')">
        <circle cx="50" cy="50" :r="R" fill="none" stroke="var(--surface-2)" :stroke-width="STROKE" />
        <circle
          v-for="a in arcs"
          :key="a.label"
          cx="50"
          cy="50"
          :r="R"
          fill="none"
          :stroke="a.color"
          :stroke-width="active === a.i ? STROKE + 3 : STROKE"
          :stroke-dasharray="a.dasharray"
          :stroke-dashoffset="a.dashoffset"
          transform="rotate(-90 50 50)"
          :opacity="active !== null && active !== a.i ? 0.35 : 1"
          style="transition: opacity 0.15s, stroke-width 0.15s"
          @mouseenter="active = a.i"
          @mouseleave="active = null"
        />
      </svg>
      <div class="center">
        <span class="cv num">{{ active !== null && arcs[active] ? `${Math.round(arcs[active]!.pct)}%` : centerValue }}</span>
        <span class="cl">{{ active !== null && arcs[active] ? arcs[active]!.label : centerLabel }}</span>
      </div>
    </div>
    <ul class="legend">
      <li v-for="a in arcs" :key="a.label" :class="{ on: active === a.i }" @mouseenter="active = a.i" @mouseleave="active = null">
        <span class="sw" :style="{ background: a.color }" />
        <span class="lbl">{{ a.label }}</span>
        <span class="val num">{{ fmt(a) }}</span>
        <span class="pc num subtle">{{ Math.round(a.pct) }}%</span>
      </li>
    </ul>
  </figure></div>
</template>

<style scoped>
.donut { margin: 0; display: flex; flex-direction: column; align-items: center; gap: var(--s-4); }
.donut-wrap { container-type: inline-size; }
@container (min-width: 520px) { .donut { flex-direction: row; align-items: center; gap: var(--s-6); } }
.ring { position: relative; width: 168px; flex: none; }
.center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 30px; }
.cv { font-size: var(--fs-sm); font-weight: 700; line-height: 1.15; overflow-wrap: anywhere; }
.cl { font-size: var(--fs-xs); color: var(--text-2); line-height: 1.2; }
.legend { list-style: none; margin: 0; padding: 0; width: 100%; display: flex; flex-direction: column; gap: 2px; }
.legend li { display: grid; grid-template-columns: 12px 1fr auto 40px; align-items: center; gap: var(--s-2); padding: 6px 4px; border-radius: 6px; font-size: var(--fs-sm); }
.legend li.on { background: var(--surface-2); }
.sw { width: 12px; height: 12px; border-radius: 3px; }
.lbl { color: var(--text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.val { font-weight: 650; text-align: right; }
.pc { text-align: right; font-size: var(--fs-xs); }
</style>
