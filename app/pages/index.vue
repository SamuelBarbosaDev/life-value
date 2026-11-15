<script setup lang="ts">
import { CURRENCIES, formatHours, formatInUnit, formatNumber, formatPercent, hoursTo, humanizeHours, retirementPlan, type TimeUnit } from '#core'
import type { BarDatum, Segment } from '~/types/chart'

useHead({ title: 'Painel · Custo da Vida' })
const c = useCalc()
const { state } = c

const unit = computed<TimeUnit>(() => state.value.profile.timeUnit)
const ref0 = computed(() => c.defaultRef.value)

// ---- Calculadora rápida ----
const quick = ref<number | null>(null)
const quickCost = computed(() => (quick.value && quick.value > 0 ? c.costOf(quick.value) : null))

// ---- Vida ----
const remainingInUnit = computed(() => hoursTo(c.life.value.remainingHours, unit.value))

// ---- Distribuição do tempo (semana média) ----
const timeSegments = computed<Segment[]>(() => {
  const b = c.budget.value
  return [
    { label: 'Sono', value: b.sleep, color: 'var(--series-6)', display: formatHours(b.sleep) },
    { label: 'Trabalho', value: b.work, color: 'var(--series-1)', display: formatHours(b.work) },
    { label: 'Deslocamento', value: b.commute, color: 'var(--series-2)', display: formatHours(b.commute) },
    { label: 'Obrigações', value: b.obligations, color: 'var(--series-4)', display: formatHours(b.obligations) },
    { label: 'Tempo livre', value: b.free, color: 'var(--series-3)', display: formatHours(b.free) },
  ]
})

// ---- Fontes de renda ----
const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)', 'var(--series-6)']
const incomeSegments = computed<Segment[]>(() => {
  const list = c.consolidated.value.bySource.filter((x) => x.netAnnualBase > 0)
  const top = list.slice(0, 5)
  const rest = list.slice(5).reduce((s, x) => s + x.netAnnualBase, 0)
  const segs = top.map((x, i) => ({ label: x.source.name || 'Sem nome', value: x.netAnnualBase / 12, color: SERIES[i]!, display: c.money(x.netAnnualBase / 12) }))
  if (rest > 0) segs.push({ label: 'Outras', value: rest / 12, color: 'var(--text-3)', display: c.money(rest / 12) })
  return segs
})

// ---- Diário ----
const entries = computed(() => c.entriesWithCost.value)
const totals = computed(() => {
  const goods = entries.value.filter((x) => x.entry.amount && x.entry.amount > 0)
  return {
    goodsAmount: goods.reduce((s, x) => s + x.cost.totalPaid, 0),
    goodsHours: goods.reduce((s, x) => s + x.cost.workHours, 0),
    lifeHours: entries.value.reduce((s, x) => s + x.cost.lifeHours, 0),
    count: entries.value.length,
  }
})
const monthly = computed<BarDatum[]>(() => {
  const now = new Date()
  const months: BarDatum[] = []
  for (let k = 5; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const items = entries.value.filter((x) => x.entry.date.startsWith(key))
    const amount = items.reduce((s, x) => s + x.cost.totalPaid, 0)
    const hours = items.reduce((s, x) => s + x.cost.workHours, 0)
    months.push({ key, label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(d).replace('.', ''), value: amount, detail: `${formatHours(hours)} de trabalho` })
  }
  return months
})
const hasMonthly = computed(() => monthly.value.some((m) => m.value > 0))
const byCategory = computed(() => {
  const map = new Map<string, { amount: number; hours: number }>()
  for (const { entry, cost } of entries.value) {
    const k = entry.category || 'Sem categoria'
    const t = map.get(k) ?? { amount: 0, hours: 0 }
    t.amount += cost.totalPaid
    t.hours += cost.lifeHours
    map.set(k, t)
  }
  const list = [...map.entries()].map(([k, v]) => ({ category: k, ...v })).sort((a, b) => b.hours - a.hours).slice(0, 5)
  const max = Math.max(1e-9, ...list.map((x) => x.hours))
  return list.map((x) => ({ ...x, pct: (x.hours / max) * 100 }))
})

// ---- Aposentadoria ----
const retire = computed(() => {
  const r = state.value.retirement
  if (!(r.desiredMonthlyIncome > 0)) return null
  const contribution = r.contributionMode === 'percent' ? c.fromBase(c.consolidated.value.netMonthly * (r.contributionPercent / 100), r.currency) : r.monthlyContribution
  return {
    plan: retirementPlan({
      age: c.age.value,
      retirementAge: state.value.profile.retirementAge,
      desiredMonthlyIncome: r.desiredMonthlyIncome,
      currentAssets: r.currentAssets,
      monthlyContribution: contribution,
      annualReturn: r.annualReturn,
      annualInflation: r.annualInflation,
      taxOnReturns: r.taxOnReturns,
      annualFees: r.annualFees,
      multiplier: r.multiplier,
      lifeExpectancy: state.value.profile.lifeExpectancy,
    }),
    currency: r.currency,
    assets: r.currentAssets,
  }
})

const greeting = computed(() => {
  const h = new Date().getHours()
  const g = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
  return state.value.profile.name ? `${g}, ${state.value.profile.name}` : g
})
</script>

<template>
  <div class="page">
    <header class="stack-sm">
      <span class="eyebrow">{{ greeting }}</span>
      <h1 class="dash-title">Quanto da sua vida custa cada escolha?</h1>
    </header>

    <!-- Calculadora rápida: o coração do produto -->
    <section class="panel quick" aria-labelledby="quick-title">
      <div class="stack">
        <h2 id="quick-title">Quanto custa, em vida?</h2>
        <UiField v-slot="{ id }" label="Digite um preço">
          <UiNumber :id="id" v-model="quick" nullable :prefix="CURRENCIES[c.base.value].symbol" placeholder="7.000,00" :min="0" />
        </UiField>
      </div>
      <div class="quick-result" aria-live="polite">
        <template v-if="!c.hasIncome.value">
          <p class="muted small">Cadastre sua renda para transformar preços em tempo de vida.</p>
          <NuxtLink to="/calcular/renda" class="btn btn-primary btn-sm" style="align-self: flex-start">Cadastrar renda</NuxtLink>
        </template>
        <template v-else-if="quickCost && quickCost.computable">
          <span class="small muted">Isso custa</span>
          <span class="hero-number" style="color: var(--brand)">{{ formatHours(quickCost.workHours) }}</span>
          <span class="small muted">da sua vida trabalhando</span>
          <div class="stats stats-3" style="margin-top: var(--s-3)">
            <UiStat label="Jornadas" :value="formatNumber(quickCost.workDays, 1)" sub="dias de trabalho" />
            <UiStat label="Renda do mês" :value="formatPercent(quickCost.pctMonthlyIncome)" sub="da renda líquida" />
            <UiStat label="Dias corridos" :value="formatNumber(quickCost.calendarDays, 1)" sub="de renda" />
          </div>
          <NuxtLink :to="{ path: '/calcular/compra', query: { valor: String(quick) } }" class="btn btn-secondary btn-sm" style="align-self: flex-start; margin-top: var(--s-2)">Detalhar e registrar</NuxtLink>
        </template>
        <template v-else>
          <span class="small muted">Sua hora líquida vale</span>
          <span class="hero-number">{{ c.money(ref0.hourlyNet) }}</span>
          <span class="small subtle">{{ ref0.label }}{{ ref0.netKnown ? '' : ' · estimativa sem descontos' }}</span>
        </template>
      </div>
    </section>

    <!-- Indicadores principais -->
    <section class="panel" aria-labelledby="ind-title">
      <div class="panel-head"><h2 id="ind-title">Seus números</h2><NuxtLink to="/ajustes" class="small">Premissas</NuxtLink></div>
      <div class="stats stats-4">
        <UiStat label="Valor da hora (líquido)" :value="c.hasIncome.value ? c.money(c.consolidated.value.hourlyNet) : '—'" :sub="c.hasIncome.value ? 'todas as fontes' : 'sem renda'" />
        <UiStat label="Renda mensal líquida" :value="c.hasIncome.value ? c.money(c.consolidated.value.netMonthly) : '—'" sub="média do ano" />
        <UiStat label="Vida restante (estimada)" :value="formatInUnit(remainingInUnit, unit)" :sub="`${formatNumber(c.life.value.pctLived, 0)}% já vivido`" />
        <UiStat label="Horas livres por semana" :value="formatHours(c.budget.value.free)" :sub="`${formatHours(c.budget.value.free / 7)} por dia`" />
        <UiStat label="Horas trabalhadas por mês" :value="formatHours(c.consolidated.value.annualHours / 12)" sub="média, com férias" />
        <UiStat label="Deslocamento" :value="c.activeCommuteMetrics.value ? `${formatHours(c.activeCommuteMetrics.value.hoursPerMonth)}/mês` : '—'" :sub="c.activeCommuteMetrics.value ? `${c.money(c.activeCommuteMetrics.value.directMonthly)} gastos/mês` : 'não configurado'" />
        <UiStat label="Gastos registrados" :value="c.money(totals.goodsAmount)" :sub="c.hasIncome.value ? `${formatHours(totals.goodsHours)} de trabalho` : `${totals.count} registros`" />
        <UiStat label="Vida em registros" :value="humanizeHours(totals.lifeHours)" sub="pagar + viver" />
      </div>
      <UiNotice v-if="c.budget.value.overflow > 0" tone="warn">
        Sua semana soma {{ formatHours(c.budget.value.overflow) }} a mais que 168 h. Revise sono, trabalho, deslocamento e obrigações.
      </UiNotice>
    </section>

    <div class="grid-2">
      <section class="panel" aria-labelledby="dist-title">
        <div class="panel-head"><h2 id="dist-title">Sua semana média</h2><NuxtLink to="/vida" class="small">Detalhar</NuxtLink></div>
        <ChartStackBar :segments="timeSegments" title="Distribuição das 168 horas da semana" />
      </section>

      <section class="panel" aria-labelledby="inc-title">
        <div class="panel-head"><h2 id="inc-title">Fontes de renda</h2><NuxtLink to="/calcular/renda" class="small">Gerenciar</NuxtLink></div>
        <ChartDonut
          v-if="incomeSegments.length"
          :segments="incomeSegments"
          title="Renda líquida mensal por fonte"
          center-label="por mês"
          :center-value="c.moneyCompact(c.consolidated.value.netMonthly)"
        />
        <UiEmpty v-else icon="wallet" title="Nenhuma renda cadastrada" text="Cadastre suas fontes de renda para descobrir o valor da sua hora.">
          <NuxtLink to="/calcular/renda" class="btn btn-primary btn-sm">Cadastrar renda</NuxtLink>
        </UiEmpty>
      </section>
    </div>

    <div class="grid-2">
      <section class="panel" aria-labelledby="ev-title">
        <div class="panel-head"><h2 id="ev-title">Evolução dos gastos</h2><span class="xs subtle">últimos 6 meses · diário</span></div>
        <ChartBars v-if="hasMonthly" :data="monthly" title="Gastos registrados por mês" :format="(v: number) => c.moneyCompact(v)" />
        <UiEmpty v-else icon="book" title="Sem gastos registrados" text="Registre compras e despesas no diário para ver a evolução aqui.">
          <NuxtLink to="/diario?novo=1" class="btn btn-primary btn-sm">Novo registro</NuxtLink>
        </UiEmpty>
      </section>

      <section class="panel" aria-labelledby="cat-title">
        <div class="panel-head"><h2 id="cat-title">Para onde vai sua vida</h2><span class="xs subtle">tempo por categoria</span></div>
        <ul v-if="byCategory.length" class="cats">
          <li v-for="x in byCategory" :key="x.category">
            <div class="row-between small"><span>{{ x.category }}</span><span class="num"><strong>{{ humanizeHours(x.hours) }}</strong> <span class="subtle">· {{ c.money(x.amount) }}</span></span></div>
            <div class="cat-track"><div class="cat-fill" :style="{ width: `${x.pct}%` }" /></div>
          </li>
        </ul>
        <UiEmpty v-else icon="clock" title="Nada registrado ainda" text="Cada registro mostra quanto tempo de vida ele custou — trabalhando para pagar e vivendo a atividade." />
      </section>
    </div>

    <section class="panel" aria-labelledby="ret-title">
      <div class="panel-head"><h2 id="ret-title">Independência financeira</h2><NuxtLink to="/vida/aposentadoria" class="small">Planejar</NuxtLink></div>
      <template v-if="retire">
        <ChartProgress
          :value="retire.assets"
          :max="retire.plan.target"
          :label="`Patrimônio acumulado de ${c.money(retire.plan.target, retire.currency)} (meta pelo multiplicador)`"
          :value-text="`${formatPercent(retire.plan.target > 0 ? (retire.assets / retire.plan.target) * 100 : 0, 1)}`"
        />
        <div class="stats stats-3" style="margin-top: var(--s-4)">
          <UiStat label="Acumulado" :value="c.moneyCompact(retire.assets, retire.currency)" />
          <UiStat label="Falta" :value="c.moneyCompact(retire.plan.remaining, retire.currency)" />
          <UiStat label="Idade estimada da meta" :value="retire.plan.ageAtGoal != null ? `${formatNumber(retire.plan.ageAtGoal, 1)} anos` : 'não alcança'" sub="valores de hoje" />
        </div>
      </template>
      <UiEmpty v-else icon="piggy" title="Plano não configurado" text="Defina a renda que deseja na aposentadoria e veja quanto falta e em quanto tempo chega lá.">
        <NuxtLink to="/vida/aposentadoria" class="btn btn-primary btn-sm">Planejar aposentadoria</NuxtLink>
      </UiEmpty>
    </section>

    <section class="reflection">
      <UiIcon name="hourglass" :size="28" />
      <p>Se você soubesse exatamente quanto da sua vida custa cada escolha, o que faria diferente?</p>
      <span class="small subtle">Restam cerca de {{ formatInUnit(remainingInUnit, unit) }} — {{ formatNumber(c.life.value.remainingWeeks, 0) }} semanas — pela sua estimativa.</span>
    </section>
  </div>
</template>

<style scoped>
.dash-title { font-size: clamp(1.5rem, 5vw, 2rem); letter-spacing: -0.025em; }
.quick { display: grid; gap: var(--s-5); grid-template-columns: minmax(0, 1fr); border-color: color-mix(in srgb, var(--brand) 25%, var(--border)); }
@media (min-width: 760px) { .quick { grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); align-items: center; } }
.quick-result { display: flex; flex-direction: column; gap: 2px; min-height: 120px; justify-content: center; }
.cats { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--s-3); }
.cat-track { height: 8px; background: var(--surface-2); border-radius: 999px; margin-top: 6px; overflow: hidden; }
.cat-fill { height: 100%; background: var(--series-1); border-radius: 999px; }
.reflection { display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--s-3); padding: var(--s-8) var(--s-4); color: var(--brand); }
.reflection p { color: var(--text); font-size: clamp(1.15rem, 3.5vw, 1.5rem); font-weight: 650; letter-spacing: -0.015em; max-width: 30ch; line-height: 1.3; }
</style>
