<script setup lang="ts">
/**
 * A vida em anos: cada linha é uma década, cada ponto um ano.
 * Vivido · ano atual · anos de trabalho restantes · anos após a aposentadoria.
 */
const props = defineProps<{ age: number; expectancy: number; retirementAge: number }>()
const total = computed(() => Math.max(1, Math.ceil(props.expectancy)))
const decades = computed(() => Math.ceil(total.value / 10))
function state(year: number) {
  if (year < Math.floor(props.age)) return 'lived'
  if (year === Math.floor(props.age)) return 'now'
  if (year >= props.retirementAge) return 'retired'
  return 'work'
}
const counts = computed(() => {
  const c = { lived: 0, now: 0, work: 0, retired: 0 }
  for (let y = 0; y < total.value; y++) c[state(y) as keyof typeof c]++
  return c
})
</script>

<template>
  <figure class="lifegrid">
    <figcaption class="sr-only">
      Linha da vida: {{ counts.lived }} anos vividos, {{ counts.work }} anos restantes até a aposentadoria e {{ counts.retired }} anos após, de um total estimado de {{ total }}.
    </figcaption>
    <div class="rows" aria-hidden="true">
      <div v-for="d in decades" :key="d" class="row-d">
        <span class="dl num">{{ (d - 1) * 10 }}</span>
        <div class="dots">
          <span
            v-for="i in 10"
            v-show="(d - 1) * 10 + i - 1 < total"
            :key="i"
            class="dot"
            :class="state((d - 1) * 10 + i - 1)"
            :title="`${(d - 1) * 10 + i - 1} anos`"
          />
        </div>
      </div>
    </div>
    <ul class="legend">
      <li><span class="dot lived" /> Vivido ({{ counts.lived }})</li>
      <li><span class="dot now" /> Ano atual</li>
      <li><span class="dot work" /> Até a aposentadoria ({{ counts.work }})</li>
      <li><span class="dot retired" /> Após a aposentadoria ({{ counts.retired }})</li>
    </ul>
  </figure>
</template>

<style scoped>
.lifegrid { margin: 0; display: flex; flex-direction: column; gap: var(--s-4); }
.rows { display: flex; flex-direction: column; gap: 6px; }
.row-d { display: grid; grid-template-columns: 24px 1fr; align-items: center; gap: var(--s-2); }
.dl { font-size: 11px; color: var(--text-3); text-align: right; }
.dots { display: grid; grid-template-columns: repeat(10, 1fr); gap: 6px; max-width: 360px; }
.dot { display: inline-block; aspect-ratio: 1; width: 100%; max-width: 26px; border-radius: 50%; }
.legend .dot { width: 12px; height: 12px; flex: none; }
.lived { background: var(--brand); }
.now { background: var(--surface); box-shadow: inset 0 0 0 3px var(--brand); }
.work { background: var(--surface-3); }
.retired { background: color-mix(in srgb, var(--series-3) 35%, var(--surface)); }
.legend { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: var(--s-2) var(--s-4); font-size: var(--fs-xs); color: var(--text-2); }
.legend li { display: flex; align-items: center; gap: 6px; }
</style>
