<script setup lang="ts">
/**
 * Linha/área de uma série ao longo do tempo, com linha de referência opcional (meta)
 * e cruz de leitura (crosshair) com dica.
 */
import type { LinePoint } from '~/types/chart'

const props = withDefaults(
  defineProps<{
    points: LinePoint[]
    title: string
    format: (v: number) => string
    xFormat?: (x: number) => string
    reference?: { value: number; label: string } | null
    marker?: { x: number; label: string } | null
    height?: number
  }>(),
  { height: 220, xFormat: (x: number) => String(x) },
)
const wrap = ref<HTMLElement | null>(null)
const width = ref(320)
let ro: ResizeObserver | null = null
onMounted(() => {
  if (!wrap.value) return
  ro = new ResizeObserver((e) => (width.value = Math.max(240, e[0]!.contentRect.width)))
  ro.observe(wrap.value)
})
onBeforeUnmount(() => ro?.disconnect())

const PAD = { top: 16, right: 12, bottom: 26, left: 8 }
const xs = computed(() => props.points.map((p) => p.x))
const minX = computed(() => Math.min(...xs.value))
const maxX = computed(() => Math.max(...xs.value))
const maxY = computed(() => {
  const m = Math.max(0, ...props.points.map((p) => p.y), props.reference?.value ?? 0)
  if (m <= 0) return 1
  const p = Math.pow(10, Math.floor(Math.log10(m)))
  const n = m / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
})
const iw = computed(() => width.value - PAD.left - PAD.right)
const ih = computed(() => props.height - PAD.top - PAD.bottom)
const sx = (x: number) => PAD.left + (maxX.value > minX.value ? ((x - minX.value) / (maxX.value - minX.value)) * iw.value : 0)
const sy = (y: number) => PAD.top + ih.value - (Math.max(0, y) / maxY.value) * ih.value
const line = computed(() => props.points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(''))
const area = computed(() => (props.points.length ? `${line.value}L${sx(maxX.value)},${PAD.top + ih.value}L${sx(minX.value)},${PAD.top + ih.value}Z` : ''))
const grid = computed(() => [0.5, 1].map((f) => ({ y: sy(maxY.value * f), label: props.format(maxY.value * f) })))
const xTicks = computed(() => {
  const n = Math.max(2, Math.min(6, Math.floor(iw.value / 70)))
  const step = (maxX.value - minX.value) / (n - 1)
  return Array.from({ length: n }, (_, i) => Math.round(minX.value + step * i))
})
const active = ref<number | null>(null)
function onMove(e: PointerEvent) {
  const rect = (e.currentTarget as SVGElement).getBoundingClientRect()
  const x = e.clientX - rect.left
  let best = 0
  let bd = Infinity
  props.points.forEach((p, i) => {
    const d = Math.abs(sx(p.x) - x)
    if (d < bd) {
      bd = d
      best = i
    }
  })
  active.value = best
}
const tip = computed(() => (active.value == null ? null : props.points[active.value]))
const showTable = ref(false)
</script>

<template>
  <figure class="linechart">
    <figcaption class="sr-only">{{ title }}</figcaption>
    <div ref="wrap" class="plot">
      <svg :width="width" :height="height" role="img" :aria-label="title" @pointermove="onMove" @pointerleave="active = null">
        <defs>
          <linearGradient id="lc-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="var(--series-1)" stop-opacity="0.22" />
            <stop offset="100%" stop-color="var(--series-1)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line v-for="g in grid" :key="g.y" :x1="PAD.left" :x2="width - PAD.right" :y1="g.y" :y2="g.y" stroke="var(--chart-grid)" />
        <text v-for="g in grid" :key="`t${g.y}`" :x="PAD.left" :y="g.y - 4" class="axis-t">{{ g.label }}</text>
        <line :x1="PAD.left" :x2="width - PAD.right" :y1="PAD.top + ih" :y2="PAD.top + ih" stroke="var(--chart-axis)" />
        <text v-for="t in xTicks" :key="`x${t}`" :x="sx(t)" :y="height - 8" text-anchor="middle" class="axis-t">{{ xFormat(t) }}</text>

        <g v-if="marker">
          <line :x1="sx(marker.x)" :x2="sx(marker.x)" :y1="PAD.top" :y2="PAD.top + ih" stroke="var(--text-3)" stroke-dasharray="2 3" />
          <text :x="sx(marker.x) + 4" :y="PAD.top + 10" class="axis-t">{{ marker.label }}</text>
        </g>
        <path :d="area" fill="url(#lc-fill)" />
        <path :d="line" fill="none" stroke="var(--series-1)" stroke-width="2" stroke-linejoin="round" />
        <g v-if="reference && reference.value > 0">
          <line :x1="PAD.left" :x2="width - PAD.right" :y1="sy(reference.value)" :y2="sy(reference.value)" stroke="var(--series-2)" stroke-width="2" stroke-dasharray="6 4" />
          <text :x="width - PAD.right" :y="sy(reference.value) - 6" text-anchor="end" class="axis-t ref-t">{{ reference.label }}</text>
        </g>
        <g v-if="tip">
          <line :x1="sx(tip.x)" :x2="sx(tip.x)" :y1="PAD.top" :y2="PAD.top + ih" stroke="var(--text-3)" />
          <circle :cx="sx(tip.x)" :cy="sy(tip.y)" r="5" fill="var(--series-1)" stroke="var(--surface)" stroke-width="2" />
        </g>
      </svg>
      <div v-if="tip" class="tooltip" :style="{ left: `${Math.min(Math.max(sx(tip.x), 80), width - 80)}px` }">
        <strong>{{ tip.label }}</strong>
        <span class="num">{{ format(tip.y) }}</span>
      </div>
    </div>
    <button type="button" class="btn btn-ghost btn-sm" style="align-self: flex-start" :aria-expanded="showTable" @click="showTable = !showTable">
      {{ showTable ? 'Ocultar tabela' : 'Ver como tabela' }}
    </button>
    <div v-if="showTable" class="table-wrap" style="max-height: 280px; overflow-y: auto">
      <table class="table">
        <thead><tr><th>Ponto</th><th class="r">Valor</th></tr></thead>
        <tbody><tr v-for="p in points" :key="p.x"><td>{{ p.label }}</td><td class="r">{{ format(p.y) }}</td></tr></tbody>
      </table>
    </div>
  </figure>
</template>

<style scoped>
.linechart { margin: 0; display: flex; flex-direction: column; gap: var(--s-2); }
.plot { position: relative; width: 100%; touch-action: pan-y; }
.plot svg { overflow: visible; }
.axis-t { font-size: 11px; fill: var(--text-3); font-variant-numeric: tabular-nums; }
.ref-t { fill: var(--text-2); font-weight: 600; }
.tooltip { position: absolute; top: 0; transform: translate(-50%, -100%); background: var(--surface); border: 1px solid var(--border); box-shadow: var(--shadow); border-radius: var(--radius-sm); padding: 6px 10px; font-size: var(--fs-xs); display: flex; flex-direction: column; pointer-events: none; white-space: nowrap; }
</style>
