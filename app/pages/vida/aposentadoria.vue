<script setup lang="ts">
import { CURRENCIES, CURRENCY_CODES, formatMonths, formatNumber, formatPercent, futureValue, retirementPlan, targetByMultiplier } from '#core'
import type { LinePoint } from '~/types/chart'

useHead({ title: 'Aposentadoria · Custo da Vida' })
const c = useCalc()
const { state } = c
const r = computed(() => state.value.retirement)
const sym = computed(() => CURRENCIES[r.value.currency].symbol)
const m = (v: number) => c.money(v, r.value.currency)
const mc = (v: number) => c.moneyCompact(v, r.value.currency)

const netMonthlyInPlan = computed(() => c.fromBase(c.consolidated.value.netMonthly, r.value.currency))
const contribution = computed(() => (r.value.contributionMode === 'percent' ? netMonthlyInPlan.value * (r.value.contributionPercent / 100) : r.value.monthlyContribution))

const res = computed(() =>
  retirementPlan({
    age: c.age.value,
    retirementAge: state.value.profile.retirementAge,
    desiredMonthlyIncome: r.value.desiredMonthlyIncome,
    currentAssets: r.value.currentAssets,
    monthlyContribution: contribution.value,
    annualReturn: r.value.annualReturn,
    annualInflation: r.value.annualInflation,
    taxOnReturns: r.value.taxOnReturns,
    annualFees: r.value.annualFees,
    multiplier: r.value.multiplier,
    lifeExpectancy: state.value.profile.lifeExpectancy,
  }),
)

const points = computed<LinePoint[]>(() => res.value.projection.map((p) => ({ x: p.age, y: p.real, label: `${formatNumber(p.age, 0)} anos${p.phase === 'withdrawal' ? ' · retiradas' : ''}` })))
const multipliers = computed(() => [200, 250, 300, 350, 400, 500].map((k) => ({ k, target: targetByMultiplier(r.value.desiredMonthlyIncome, k), rate: 1200 / k })))
const contributionPct = computed(() => (netMonthlyInPlan.value > 0 ? (contribution.value / netMonthlyInPlan.value) * 100 : null))
const lastsLabel = (months: number) => (Number.isFinite(months) ? formatMonths(months) : 'para sempre (só os rendimentos cobrem as retiradas)')
const reachesExpectancy = computed(() => {
  const years = state.value.profile.lifeExpectancy - Math.max(c.age.value, state.value.profile.retirementAge)
  return !Number.isFinite(res.value.monthsProjectedLasts) || res.value.monthsProjectedLasts / 12 >= years
})
const valid = computed(() => r.value.desiredMonthlyIncome > 0)
// Valor que o aporte atual levaria até a idade escolhida, para comparação rápida
const atRetirement = computed(() => futureValue(r.value.currentAssets, contribution.value, res.value.monthlyRealRate, res.value.monthsToRetirement))
</script>

<template>
  <div class="page">
    <UiPageHeader back="/vida" eyebrow="Vida" title="Independência financeira" description="Quanto patrimônio você precisa para que o seu tempo deixe de ser trocado por dinheiro — e quando chega lá." />

    <div class="layout-split">
      <section class="panel stack" aria-labelledby="in">
        <h2 id="in">Seu plano</h2>
        <div class="form-grid">
          <UiField v-slot="{ id }" label="Renda mensal desejada (valores de hoje)" class="span-2">
            <div class="row" style="flex-wrap: nowrap; gap: var(--s-2)">
              <UiNumber :id="id" v-model="state.retirement.desiredMonthlyIncome" :prefix="sym" :min="0" style="flex: 1" />
              <select v-model="state.retirement.currency" class="select" style="width: 104px" aria-label="Moeda do plano"><option v-for="cc in CURRENCY_CODES" :key="cc" :value="cc">{{ cc }}</option></select>
            </div>
          </UiField>
          <UiField v-slot="{ id }" label="Multiplicador" hint="Patrimônio-meta = renda mensal × multiplicador."><UiNumber :id="id" v-model="state.retirement.multiplier" suffix="×" :min="1" :max="2000" :decimals="0" /></UiField>
          <UiField v-slot="{ id }" label="Patrimônio já acumulado"><UiNumber :id="id" v-model="state.retirement.currentAssets" :prefix="sym" :min="0" /></UiField>
          <UiField label="Quanto pretende investir por mês" class="span-2">
            <UiSegmented v-model="state.retirement.contributionMode" label="Forma do aporte" :options="[{ value: 'amount', label: 'Valor fixo' }, { value: 'percent', label: '% da renda' }]" full />
          </UiField>
          <UiField v-if="r.contributionMode === 'amount'" v-slot="{ id }" label="Aporte mensal" :hint="contributionPct != null ? `${formatPercent(contributionPct)} da renda líquida` : undefined">
            <UiNumber :id="id" v-model="state.retirement.monthlyContribution" :prefix="sym" :min="0" />
          </UiField>
          <UiField v-else v-slot="{ id }" label="Percentual da renda líquida" :hint="`= ${m(contribution)} por mês`">
            <UiNumber :id="id" v-model="state.retirement.contributionPercent" suffix="%" :min="0" :max="100" :decimals="1" />
          </UiField>
          <UiField v-slot="{ id }" label="Idade para se aposentar"><UiNumber :id="id" v-model="state.profile.retirementAge" suffix="anos" :min="0" :max="130" :decimals="0" /></UiField>
        </div>
        <fieldset class="group">
          <legend>Premissas econômicas (ao ano)</legend>
          <div class="form-grid">
            <UiField v-slot="{ id }" label="Rentabilidade nominal"><UiNumber :id="id" v-model="state.retirement.annualReturn" suffix="% a.a." :min="-100" :max="1000" :decimals="2" /></UiField>
            <UiField v-slot="{ id }" label="Inflação"><UiNumber :id="id" v-model="state.retirement.annualInflation" suffix="% a.a." :min="-50" :max="1000" :decimals="2" /></UiField>
            <UiField v-slot="{ id }" label="Imposto sobre rendimentos"><UiNumber :id="id" v-model="state.retirement.taxOnReturns" suffix="%" :min="0" :max="100" :decimals="1" /></UiField>
            <UiField v-slot="{ id }" label="Taxas e custos"><UiNumber :id="id" v-model="state.retirement.annualFees" suffix="% a.a." :min="0" :max="100" :decimals="2" /></UiField>
          </div>
          <p class="small muted">Rentabilidade real líquida: <strong class="num">{{ formatPercent(res.annualRealRate * 100, 2) }} ao ano</strong> ({{ formatPercent(res.monthlyRealRate * 100, 3) }} ao mês). Todos os valores abaixo estão em <strong>dinheiro de hoje</strong>.</p>
        </fieldset>
      </section>

      <section class="stack sticky" aria-live="polite">
        <template v-if="valid">
          <div class="panel">
            <span class="eyebrow">Patrimônio necessário ({{ formatNumber(r.multiplier, 0) }}×)</span>
            <p class="hero-number" style="margin-top: 4px">{{ m(res.target) }}</p>
            <p class="small muted">{{ m(r.desiredMonthlyIncome) }} × {{ formatNumber(r.multiplier, 0) }} · equivale a retirar {{ formatPercent(res.withdrawalRate, 2) }} do patrimônio por ano. Na data da aposentadoria, isso será cerca de {{ mc(res.targetNominalAtRetirement) }} nominais (inflação).</p>
            <ChartProgress style="margin-top: var(--s-4)" :value="r.currentAssets" :max="res.target" label="Progresso" />
            <dl class="kv" style="margin-top: var(--s-3)">
              <div><dt>Falta acumular</dt><dd>{{ m(res.remaining) }}</dd></div>
              <div><dt>Tempo até a meta com {{ m(contribution) }}/mês</dt><dd>{{ formatMonths(res.monthsToGoal) }}</dd></div>
              <div><dt>Idade estimada da independência</dt><dd>{{ res.ageAtGoal != null ? `${formatNumber(res.ageAtGoal, 1)} anos` : '—' }}</dd></div>
              <div v-if="res.monthsToRetirement > 0"><dt>Aporte necessário para chegar aos {{ formatNumber(state.profile.retirementAge, 0) }} anos</dt><dd>{{ m(res.requiredContribution) }}/mês</dd></div>
              <div><dt>Patrimônio projetado aos {{ formatNumber(state.profile.retirementAge, 0) }} anos</dt><dd>{{ m(atRetirement) }}</dd></div>
            </dl>
          </div>
          <div class="panel">
            <span class="eyebrow">Quanto tempo o patrimônio dura</span>
            <dl class="kv" style="margin-top: var(--s-2)">
              <div><dt>A meta ({{ m(res.target) }}), retirando {{ m(r.desiredMonthlyIncome) }}/mês</dt><dd>{{ lastsLabel(res.monthsTargetLasts) }}</dd></div>
              <div><dt>O projetado aos {{ formatNumber(state.profile.retirementAge, 0) }} anos</dt><dd>{{ lastsLabel(res.monthsProjectedLasts) }}</dd></div>
              <div><dt>Necessário para durar até {{ formatNumber(state.profile.lifeExpectancy, 0) }} anos</dt><dd>{{ m(res.neededToExpectancy) }}</dd></div>
            </dl>
            <UiNotice :tone="reachesExpectancy ? 'good' : 'warn'" style="margin-top: var(--s-3)">
              {{ reachesExpectancy ? 'Com essas premissas, o patrimônio projetado sustenta a renda desejada até a sua expectativa de vida.' : 'Com essas premissas, o patrimônio projetado se esgota antes da sua expectativa de vida.' }}
            </UiNotice>
          </div>
        </template>
        <div v-else class="panel"><UiEmpty icon="piggy" title="Informe a renda desejada" text="Quanto você gostaria de receber por mês, em valores de hoje, quando não precisar mais trabalhar?" /></div>
      </section>
    </div>

    <template v-if="valid">
      <section class="panel stack" aria-labelledby="proj">
        <div class="panel-head" style="margin-bottom: 0"><h2 id="proj">Projeção do patrimônio</h2><span class="xs subtle">valores de hoje · juros compostos mensais</span></div>
        <ChartLine
          :points="points"
          title="Patrimônio projetado por idade"
          :format="mc"
          :x-format="(x: number) => `${x}`"
          :reference="{ value: res.target, label: `Meta ${mc(res.target)}` }"
          :marker="{ x: state.profile.retirementAge, label: 'aposentadoria' }"
        />
        <p class="xs subtle">Acumulação com aportes mensais até a aposentadoria; depois, retiradas mensais de {{ m(r.desiredMonthlyIncome) }}.</p>
      </section>

      <div class="grid-2">
        <section class="panel" aria-labelledby="dur">
          <div class="panel-head"><h2 id="dur">Por quantos anos de aposentadoria?</h2></div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Duração</th><th class="r">Patrimônio necessário</th><th class="r">Multiplicador</th></tr></thead>
              <tbody><tr v-for="s in res.scenarios" :key="s.years"><td>{{ s.years }} anos</td><td class="r">{{ m(s.needed) }}</td><td class="r">{{ formatNumber(s.multiplierEquivalent, 0) }}×</td></tr></tbody>
            </table>
          </div>
          <p class="xs subtle" style="margin-top: var(--s-2)">Valor presente das retiradas, consumindo o patrimônio até zerar no fim do período, com a rentabilidade real informada.</p>
        </section>
        <section class="panel" aria-labelledby="mul">
          <div class="panel-head"><h2 id="mul">Comparar multiplicadores</h2></div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Multiplicador</th><th class="r">Meta</th><th class="r">Retirada/ano</th></tr></thead>
              <tbody>
                <tr v-for="x in multipliers" :key="x.k" :class="{ 'is-active': x.k === r.multiplier }" style="cursor: pointer" @click="state.retirement.multiplier = x.k">
                  <td>{{ x.k }}×</td><td class="r">{{ m(x.target) }}</td><td class="r">{{ formatPercent(x.rate, 2) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <UiNotice tone="warn">
        <p><strong>A regra dos {{ formatNumber(r.multiplier, 0) }}× é uma referência simplificada, não uma garantia.</strong> Ela equivale a retirar {{ formatPercent(res.withdrawalRate, 2) }} ao ano e ignora inflação, impostos e sequência de retornos. A projeção acima já considera rentabilidade real, impostos e taxas, mas continua sendo uma simulação com premissas constantes. Revise periodicamente.</p>
      </UiNotice>
      <details class="assumptions">
        <summary>Fórmulas</summary>
        <ul>
          <li>Rentabilidade real = (1 + r × (1 − imposto) − taxas) ÷ (1 + inflação) − 1; mensal = (1 + real)^(1/12) − 1.</li>
          <li>Valor futuro: VF = P₀(1+i)ⁿ + A × ((1+i)ⁿ − 1) ÷ i.</li>
          <li>Meses até a meta: n = ln((M·i + A) ÷ (P₀·i + A)) ÷ ln(1+i).</li>
          <li>Aporte necessário: A = (M − P₀(1+i)ⁿ) × i ÷ ((1+i)ⁿ − 1).</li>
          <li>Duração: n = −ln(1 − P·i ÷ R) ÷ ln(1+i); se P·i ≥ R, o patrimônio é perpétuo.</li>
        </ul>
      </details>
    </template>
  </div>
</template>

<style scoped>
.group { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-4); }
.group legend { font-weight: 700; margin-bottom: var(--s-3); padding: 0; }
</style>
