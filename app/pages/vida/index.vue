<script setup lang="ts">
import { LIFE_EXPECTANCY, TIME_UNITS, formatHours, formatInUnit, formatNumber, freeTimeSeries, hoursTo, humanizeHours, newObligation, suggestedLifeExpectancy } from '#core'
import type { Segment } from '~/types/chart'

useHead({ title: 'Tempo de vida · Custo da Vida' })
const c = useCalc()
const { state } = c
const p = computed(() => state.value.profile)
const L = computed(() => c.life.value)

const unitsTable = computed(() => [
  { label: 'Anos', lived: L.value.livedYears, left: L.value.remainingYears, d: 1 },
  { label: 'Décadas', lived: L.value.decadesLived, left: L.value.decadesRemaining, d: 1 },
  { label: 'Meses', lived: L.value.livedYears * 12, left: L.value.remainingMonths, d: 0 },
  { label: 'Semanas', lived: L.value.livedYears * 52.1775, left: L.value.remainingWeeks, d: 0 },
  { label: 'Dias', lived: L.value.livedYears * 365.2425, left: L.value.remainingDays, d: 0 },
  { label: 'Horas', lived: L.value.livedHours, left: L.value.remainingHours, d: 0 },
])

const b = computed(() => c.budget.value)
const weekSegments = computed<Segment[]>(() => [
  { label: 'Sono', value: b.value.sleep, color: 'var(--series-6)', display: formatHours(b.value.sleep) },
  { label: 'Trabalho', value: b.value.work, color: 'var(--series-1)', display: formatHours(b.value.work) },
  { label: 'Deslocamento', value: b.value.commute, color: 'var(--series-2)', display: formatHours(b.value.commute) },
  { label: 'Obrigações', value: b.value.obligations, color: 'var(--series-4)', display: formatHours(b.value.obligations) },
  { label: 'Tempo livre', value: b.value.free, color: 'var(--series-3)', display: formatHours(b.value.free) },
])
const free = computed(() => freeTimeSeries(b.value.free))
const proj = computed(() => c.projection.value)
const unit = computed(() => p.value.timeUnit)
const fmtU = (h: number) => formatInUnit(hoursTo(h, unit.value), unit.value)
const lifeSegments = computed<Segment[]>(() => {
  const t = proj.value.totals
  return [
    { label: 'Sono', value: t.sleep, color: 'var(--series-6)', display: fmtU(t.sleep) },
    { label: 'Trabalho', value: t.work, color: 'var(--series-1)', display: fmtU(t.work) },
    { label: 'Deslocamento', value: t.commute, color: 'var(--series-2)', display: fmtU(t.commute) },
    { label: 'Obrigações', value: t.obligations, color: 'var(--series-4)', display: fmtU(t.obligations) },
    { label: 'Tempo livre', value: t.free, color: 'var(--series-3)', display: fmtU(t.free) },
  ]
})
const suggested = computed(() => suggestedLifeExpectancy(p.value.country))
const source = computed(() => (LIFE_EXPECTANCY[p.value.country] ?? LIFE_EXPECTANCY.OTHER!).source)
function addObligation() {
  state.value.life.obligations.push(newObligation({ name: '' }))
}
function removeObligation(id: string) {
  state.value.life.obligations = state.value.life.obligations.filter((o) => o.id !== id)
}
</script>

<template>
  <div class="page">
    <UiPageHeader eyebrow="Vida" title="O tempo que você tem" description="Estimativas, não previsões. Ajuste as premissas e veja quanto do seu tempo é realmente seu." />

    <section class="panel life-hero" aria-labelledby="lh">
      <div class="stack-sm">
        <span id="lh" class="eyebrow">Tempo restante estimado</span>
        <span class="hero-number">{{ formatInUnit(hoursTo(L.remainingHours, unit), unit) }}</span>
        <span class="small muted">Com {{ formatNumber(c.age.value, 1) }} anos e expectativa de {{ formatNumber(p.lifeExpectancy, 1) }} anos · {{ formatNumber(L.pctLived, 0) }}% já vivido</span>
        <UiSegmented v-model="state.profile.timeUnit" label="Unidade de tempo" :options="TIME_UNITS" style="margin-top: var(--s-3)" />
      </div>
      <ChartLifeGrid :age="c.age.value" :expectancy="p.lifeExpectancy" :retirement-age="p.retirementAge" />
      <UiNotice v-if="L.beyondExpectancy" tone="info">Você já passou da expectativa informada. Aumente-a em “Premissas” para continuar planejando — cada ano a mais é um ganho.</UiNotice>
    </section>

    <div class="grid-2">
      <section class="panel" aria-labelledby="units">
        <div class="panel-head"><h2 id="units">Em todas as unidades</h2></div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Unidade</th><th class="r">Vivido</th><th class="r">Restante</th></tr></thead>
            <tbody><tr v-for="u in unitsTable" :key="u.label"><td>{{ u.label }}</td><td class="r">{{ formatNumber(u.lived, u.d) }}</td><td class="r">{{ formatNumber(u.left, u.d) }}</td></tr></tbody>
          </table>
        </div>
      </section>

      <section class="panel stack" aria-labelledby="prem">
        <h2 id="prem">Premissas</h2>
        <div class="form-grid">
          <UiField v-if="!p.birthDate" v-slot="{ id }" label="Idade atual"><UiNumber :id="id" v-model="state.profile.age" suffix="anos" integer :min="0" :max="120" /></UiField>
          <UiField v-else label="Idade atual" hint="Calculada pela data de nascimento (Ajustes)."><p class="input num" style="display: flex; align-items: center">{{ formatNumber(c.age.value, 1) }} anos</p></UiField>
          <UiField v-slot="{ id }" label="Expectativa de vida" :hint="`Sugestão: ${formatNumber(suggested, 1)} (${source}).`">
            <UiNumber :id="id" v-model="state.profile.lifeExpectancy" suffix="anos" :decimals="1" :min="1" :max="130" />
          </UiField>
          <UiField v-slot="{ id }" label="Idade para se aposentar"><UiNumber :id="id" v-model="state.profile.retirementAge" suffix="anos" :min="0" :max="130" :decimals="0" /></UiField>
          <UiField v-slot="{ id }" label="Horas de sono por dia"><UiNumber :id="id" v-model="state.life.sleepHoursPerDay" suffix="h" :min="0" :max="24" :decimals="1" /></UiField>
        </div>
        <p class="xs subtle">A expectativa sugerida é uma média estatística ao nascer, não uma previsão individual.</p>
      </section>
    </div>

    <section class="panel stack" aria-labelledby="week">
      <div class="panel-head" style="margin-bottom: 0"><h2 id="week">Sua semana média (168 h)</h2></div>
      <ChartStackBar :segments="weekSegments" title="Distribuição da semana média" />
      <UiNotice v-if="b.overflow > 0" tone="warn">A soma ultrapassa 168 h em {{ formatHours(b.overflow) }}. Revise as horas.</UiNotice>
      <div class="stats stats-3">
        <UiStat label="Livre por dia" :value="formatHours(free.perDay)" />
        <UiStat label="Por semana" :value="formatHours(free.perWeek)" />
        <UiStat label="Por mês" :value="formatHours(free.perMonth)" />
        <UiStat label="Por ano" :value="formatHours(free.perYear)" :sub="`${formatNumber(free.perYear / 24, 0)} dias inteiros`" />
        <UiStat label="Por década" :value="humanizeHours(free.perDecade)" />
        <UiStat label="Na vida restante" :value="humanizeHours(proj.totals.free)" sub="com aposentadoria" />
      </div>
      <p class="xs subtle">Trabalho: média semanal das suas fontes de renda, já considerando férias e feriados. Deslocamento: o cenário marcado como atual em <NuxtLink to="/calcular/deslocamento">Deslocamento</NuxtLink>.</p>
    </section>

    <section class="panel stack" aria-labelledby="obl">
      <div class="panel-head" style="margin-bottom: 0">
        <h2 id="obl">Outras obrigações recorrentes</h2>
        <button type="button" class="btn btn-secondary btn-sm" @click="addObligation"><UiIcon name="plus" :size="16" /> Adicionar</button>
      </div>
      <p class="small muted">Tempo que não é trabalho, mas também não é livre: refeições, higiene, tarefas domésticas, cuidar de alguém, estudar por obrigação…</p>
      <div v-if="state.life.obligations.length" class="obls">
        <div v-for="o in state.life.obligations" :key="o.id" class="obl">
          <input v-model="o.name" class="input" placeholder="Ex.: Tarefas domésticas" aria-label="Nome da obrigação">
          <UiNumber v-model="o.hoursPerWeek" suffix="h/sem" :min="0" :max="168" :decimals="1" aria-label="Horas por semana" />
          <button type="button" class="btn btn-ghost btn-icon" :aria-label="`Remover ${o.name || 'obrigação'}`" @click="removeObligation(o.id)"><UiIcon name="trash" :size="18" /></button>
        </div>
      </div>
      <p v-else class="small subtle">Nenhuma obrigação cadastrada. Sem elas, todo o tempo fora de sono, trabalho e deslocamento é considerado livre.</p>
    </section>

    <section class="panel stack" aria-labelledby="life">
      <div class="panel-head" style="margin-bottom: 0"><h2 id="life">Sua vida restante, por atividade</h2><span class="xs subtle">{{ formatNumber(proj.yearsWorking, 1) }} anos trabalhando + {{ formatNumber(proj.yearsRetired, 1) }} aposentado</span></div>
      <ChartStackBar v-if="proj.totalHours > 0" :segments="lifeSegments" title="Distribuição estimada da vida restante" />
      <details class="assumptions">
        <summary>Premissas desta projeção</summary>
        <ul>
          <li>Até a aposentadoria ({{ formatNumber(p.retirementAge, 0) }} anos) vale a semana atual; depois, trabalho e deslocamento viram tempo livre. Sono e obrigações continuam.</li>
          <li>Semana = 168 h; ano = 52,18 semanas (365,24 dias).</li>
          <li>Tempo livre = 168 − sono − trabalho − deslocamento − obrigações. Não tratamos todo tempo fora do trabalho como livre.</li>
          <li>Expectativa de vida é uma hipótese estatística ajustável, não uma previsão.</li>
        </ul>
      </details>
    </section>
  </div>
</template>

<style scoped>
.life-hero { display: grid; gap: var(--s-6); grid-template-columns: minmax(0, 1fr); }
@media (min-width: 860px) { .life-hero { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; } }
.obls { display: flex; flex-direction: column; gap: var(--s-2); }
.obl { display: grid; grid-template-columns: minmax(0, 1fr) 130px 40px; gap: var(--s-2); align-items: center; }
</style>
