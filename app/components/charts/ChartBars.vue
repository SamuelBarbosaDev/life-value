<script setup lang="ts">
/**
 * Colunas verticais com um único eixo, grade discreta, dica ao passar o mouse/tocar
 * e tabela acessível. Usado para evolução no tempo (ex.: gastos por mês).
 */
import type { BarDatum } from '~/types/chart'

const props = withDefaults(defineProps<{ data: BarDatum[]; title: string; format: (v: number) => string; height?: number; color?: string }>(), {
  height: 200,
  color: 'var(--series-1)',
})
const wrap = ref<HTMLElement | null>(null)
const width = ref(320)
let ro: ResizeObserver | null = null
onMounted(() => {
  if (!wrap.value) return
  ro = new ResizeObserver((e) => (width.value = Math.max(240, e[0]!.contentRect.width)))
  ro.observe(wrap.value)
})
onBeforeUnmount(() => ro?.disconnect())

const PAD = { top: 12, right: 8, bottom: 26, left: 8 }
const max = computed(() => niceMax(Math.max(0, ...props.data.map((d) => d.value))))
function niceMax(v: number) {
  if (v <= 0) return 1
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
const innerW = computed(() => width.value - PAD.left - PAD.right)
const innerH = computed(() => props.height - PAD.top - PAD.bottom)
const slot = computed(() => innerW.value / Math.max(1, props.data.length))
const barW = computed(() => Math.max(4, Math.min(36, slot.value - 2 - slot.value * 0.3)))
const bars = computed(() =>
  props.data.map((d, i) => {
    const h = max.value > 0 ? (Math.max(0, d.value) / max.value) * innerH.value : 0
    const x = PAD.left + i * slot.value + (slot.value - barW.value) / 2
    return { ...d, i, x, y: PAD.top + innerH.value - h, h }
  }),
)
const grid = computed(() => [0.5, 1].map((f) => ({ y: PAD.top + innerH.value * (1 - f), label: props.format(max.value * f) })))
const labelEvery = computed(() => Math.ceil(props.data.length / Math.max(1, Math.floor(innerW.value / 44))))
const active = ref<number | null>(null)
const tip = computed(() => (active.value == null ? null : bars.value[active.value]))
const showTable = ref(false)

/** Raio de 4px apenas no topo (a base fica ancorada no eixo). */
function barPath(b: { x: number; y: number; h: number }) {
  const r = Math.min(4, b.h, barW.value / 2)
  const w = barW.value
  const base = b.y + b.h
  if (b.h <= 0) return ''
  return `M${b.x},${base}V${b.y + r}Q${b.x},${b.y} ${b.x + r},${b.y}H${b.x + w - r}Q${b.x + w},${b.y} ${b.x + w},${b.y + r}V${base}Z`
}
</script>

<template>
  <figure class="bars">
    <figcaption class="sr-only">{{ title }}</figcaption>
    <div ref="wrap" class="plot" @mouseleave="active = null">
      <svg :width="width" :height="height" role="img" :aria-label="title">
        <g>
          <line v-for="g in grid" :key="g.y" :x1="PAD.left" :x2="width - PAD.right" :y1="g.y" :y2="g.y" stroke="var(--chart-grid)" stroke-width="1" />
          <text v-for="g in grid" :key="`t${g.y}`" :x="PAD.left" :y="g.y - 4" class="axis-t">{{ g.label }}</text>
          <line :x1="PAD.left" :x2="width - PAD.right" :y1="PAD.top + innerH" :y2="PAD.top + innerH" stroke="var(--chart-axis)" stroke-width="1" />
        </g>
        <g>
          <path v-for="b in bars" :key="b.key" :d="barPath(b)" :fill="color" :opacity="active !== null && active !== b.i ? 0.4 : 1" />
          <text
            v-for="b in bars"
            v-show="b.i % labelEvery === 0"
            :key="`l${b.key}`"
            :x="b.x + barW / 2"
            :y="height - 8"
            text-anchor="middle"
            class="axis-t"
          >{{ b.label }}</text>
        </g>
        <!-- alvos de toque maiores que a barra -->
        <rect
          v-for="b in bars"
          :key="`h${b.key}`"
          :x="PAD.left + b.i * slot"
          :y="PAD.top"
          :width="slot"
          :height="innerH"
          fill="transparent"
          @mouseenter="active = b.i"
          @click="active = b.i"
        />
      </svg>
      <div v-if="tip" class="tooltip" :style="{ left: `${Math.min(Math.max(tip.x + barW / 2, 70), width - 70)}px`, top: `${Math.max(0, tip.y - 8)}px` }">
        <strong>{{ tip.label }}</strong>
        <span class="num">{{ format(tip.value) }}</span>
        <span v-if="tip.detail" class="subtle">{{ tip.detail }}</span>
      </div>
    </div>
    <button type="button" class="btn btn-ghost btn-sm" style="align-self: flex-start" :aria-expanded="showTable" @click="showTable = !showTable">
      {{ showTable ? 'Ocultar tabela' : 'Ver como tabela' }}
    </button>
    <div v-if="showTable" class="table-wrap">
      <table class="table">
        <thead><tr><th>Período</th><th class="r">Valor</th><th v-if="data.some((d) => d.detail)" class="r">Detalhe</th></tr></thead>
        <tbody>
          <tr v-for="d in data" :key="d.key"><td>{{ d.label }}</td><td class="r">{{ format(d.value) }}</td><td v-if="data.some((x) => x.detail)" class="r">{{ d.detail }}</td></tr>
        </tbody>
      </table>
    </div>
  </figure>
</template>

<style scoped>
.bars { margin: 0; display: flex; flex-direction: column; gap: var(--s-2); }
.plot { position: relative; width: 100%; }
.plot svg { overflow: visible; }
.axis-t { font-size: 11px; fill: var(--text-3); font-variant-numeric: tabular-nums; }
.tooltip { position: absolute; transform: translate(-50%, -100%); background: var(--surface); border: 1px solid var(--border); box-shadow: var(--shadow); border-radius: var(--radius-sm); padding: 6px 10px; font-size: var(--fs-xs); display: flex; flex-direction: column; gap: 1px; pointer-events: none; white-space: nowrap; z-index: 2; }
</style>
