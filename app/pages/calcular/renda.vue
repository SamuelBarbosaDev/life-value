<script setup lang="ts">
import { formatHours, formatMoney, formatNumber, incomeMetrics, newIncome, type IncomeSource } from '#core'

useHead({ title: 'Valor da hora · Custo da Vida' })
const c = useCalc()
const { state } = c
const { show } = useToast()

const editing = ref<IncomeSource | null>(null)
function add() {
  editing.value = newIncome(c.base.value)
}
function edit(src: IncomeSource) {
  editing.value = JSON.parse(JSON.stringify(src))
}
function save(src: IncomeSource) {
  const list = state.value.incomes
  const i = list.findIndex((x) => x.id === src.id)
  if (i >= 0) list.splice(i, 1, src)
  else list.push(src)
  editing.value = null
  show('Fonte de renda salva.')
}
function remove() {
  const src = editing.value
  if (!src) return
  if (!confirm(`Excluir "${src.name}"? Registros que usam esta fonte passarão a usar a referência padrão.`)) return
  const snapshot = JSON.parse(JSON.stringify(state.value.incomes)) as IncomeSource[]
  state.value.incomes = state.value.incomes.filter((x) => x.id !== src.id)
  state.value.entries.forEach((e) => {
    if (e.incomeSourceId === src.id) e.incomeSourceId = ''
  })
  if (state.value.profile.referenceIncomeId === src.id) state.value.profile.referenceIncomeId = 'all'
  editing.value = null
  show('Fonte excluída.', 'info', { label: 'Desfazer', run: () => (state.value.incomes = snapshot) })
}

const rows = computed(() =>
  state.value.incomes.map((s) => {
    const m = incomeMetrics(s)
    const conv = (v: number) => c.toBase(v, s.currency)
    return { s, m, conv }
  }),
)
const con = computed(() => c.consolidated.value)
const view = ref<'net' | 'gross'>('net')
const KIND_LABEL: Record<string, string> = { employment: 'Emprego', freelance: 'Freelancer', business: 'Negócio próprio', other: 'Outra' }
</script>

<template>
  <div class="page">
    <UiPageHeader back="/calcular" eyebrow="Calculadora" title="Valor da sua hora" description="Cadastre todas as suas fontes de renda. Cada uma tem jornada, descontos e despesas próprios — e um valor de hora diferente.">
      <template #actions><button type="button" class="btn btn-primary" @click="add"><UiIcon name="plus" :size="18" /> Nova fonte</button></template>
    </UiPageHeader>

    <section v-if="state.incomes.length" class="panel consolidated" aria-labelledby="con-title">
      <div class="stack-sm">
        <span id="con-title" class="eyebrow">Consolidado · todas as fontes ativas</span>
        <span class="hero-number">{{ c.money(con.hourlyNet) }}<span class="per">/hora líquida</span></span>
        <span class="small muted">Bruta: {{ c.money(con.hourlyGross) }}/h · {{ formatHours(con.avgWeeklyHours) }} por semana em média · média ponderada pelas horas de cada fonte</span>
      </div>
      <div class="stats stats-4">
        <UiStat label="Por dia de trabalho" :value="c.money(con.hourlyNet * con.hoursPerWorkDay)" :sub="`${formatHours(con.hoursPerWorkDay)}/dia`" />
        <UiStat label="Por semana" :value="c.money(con.netAnnual / 52.1775)" />
        <UiStat label="Por mês" :value="c.money(con.netMonthly)" />
        <UiStat label="Por ano" :value="c.money(con.netAnnual)" />
      </div>
      <UiNotice v-if="!con.netKnown" tone="warn">Alguma fonte não tem valor líquido nem % de descontos: os valores líquidos são estimativas iguais ao bruto menos despesas.</UiNotice>
      <UiField v-slot="{ id }" label="Referência padrão para converter dinheiro em tempo" hint="Usada no painel, nas calculadoras e nos registros que não escolherem outra fonte.">
        <select :id="id" v-model="state.profile.referenceIncomeId" class="select">
          <option value="all">Todas as fontes (consolidado)</option>
          <option v-for="s in state.incomes.filter((x) => x.active)" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select>
      </UiField>
    </section>

    <section v-if="state.incomes.length" class="panel" aria-labelledby="src-title">
      <div class="panel-head">
        <h2 id="src-title">Fontes de renda</h2>
        <UiSegmented v-model="view" label="Valores" :options="[{ value: 'net', label: 'Líquido' }, { value: 'gross', label: 'Bruto' }]" />
      </div>
      <div class="list">
        <button v-for="r in rows" :key="r.s.id" type="button" class="list-item" @click="edit(r.s)">
          <span class="list-main">
            <span class="list-title">{{ r.s.name || 'Sem nome' }}</span>
            <span class="list-meta">
              {{ KIND_LABEL[r.s.kind] }} · {{ r.s.period === 'project' ? `${formatNumber(r.s.projectsPerMonth, 1)} projeto(s)/mês` : `${formatHours(r.m.hoursPerDay)}/dia, ${r.s.workDays.length} dia(s)/semana` }}
              <span v-if="!r.s.active" class="badge">inativa</span>
              <span v-if="!r.m.netKnown" class="badge badge-warn">líquido estimado</span>
            </span>
          </span>
          <span class="list-side">
            <strong>{{ formatMoney(view === 'net' ? r.m.hourly.net : r.m.hourly.gross, r.s.currency) }}/h</strong>
            <span class="xs subtle">{{ formatMoney(view === 'net' ? r.m.perMonth.net : r.m.perMonth.gross, r.s.currency) }}/mês</span>
          </span>
        </button>
      </div>

      <h3 style="margin-top: var(--s-6); font-size: var(--fs-md)">Comparação ({{ view === 'net' ? 'líquido' : 'bruto' }}, em {{ c.base.value }})</h3>
      <div class="table-wrap" style="margin-top: var(--s-2)">
        <table class="table">
          <thead>
            <tr><th>Fonte</th><th class="r">Hora</th><th class="r">Dia</th><th class="r">Semana</th><th class="r">Mês</th><th class="r">Ano</th><th class="r">Horas/ano</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.s.id">
              <td>{{ r.s.name }}</td>
              <td class="r">{{ c.money(r.conv(view === 'net' ? r.m.hourly.net : r.m.hourly.gross)) }}</td>
              <td class="r">{{ c.money(r.conv(view === 'net' ? r.m.perDay.net : r.m.perDay.gross)) }}</td>
              <td class="r">{{ c.money(r.conv(view === 'net' ? r.m.perWeek.net : r.m.perWeek.gross)) }}</td>
              <td class="r">{{ c.money(r.conv(view === 'net' ? r.m.perMonth.net : r.m.perMonth.gross)) }}</td>
              <td class="r">{{ c.money(r.conv(view === 'net' ? r.m.perYear.net : r.m.perYear.gross)) }}</td>
              <td class="r">{{ formatNumber(r.m.annualHours, 0) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <details class="assumptions" style="margin-top: var(--s-4)">
        <summary>Como calculamos</summary>
        <ul>
          <li>Horas anuais = dias de trabalho na semana × 52,18 semanas − férias − feriados, × horas por dia. Um mês tem em média 4,35 semanas, nunca 4.</li>
          <li>Valor da hora = rendimento anual ÷ horas trabalhadas no ano. Assim 13º, 1/3 de férias e férias remuneradas aumentam o valor real da hora.</li>
          <li>Líquido = bruto × (1 − % de descontos) ou o líquido informado, menos as despesas da atividade.</li>
          <li>Empreendimentos: faturamento − custos = lucro; lucro − impostos = remuneração. Faturamento nunca é tratado como renda pessoal.</li>
          <li>Valores em outras moedas são convertidos pelas cotações de Ajustes → Moedas.</li>
        </ul>
      </details>
    </section>

    <section v-else class="panel">
      <UiEmpty icon="wallet" title="Cadastre sua primeira fonte de renda" text="Emprego, freelas, programação, marcenaria, um negócio próprio… Cada fonte terá o próprio valor de hora.">
        <button type="button" class="btn btn-primary" @click="add"><UiIcon name="plus" :size="18" /> Nova fonte</button>
      </UiEmpty>
    </section>

    <UiModal :open="!!editing" :title="editing && state.incomes.some((x) => x.id === editing!.id) ? 'Editar fonte de renda' : 'Nova fonte de renda'" wide @close="editing = null">
      <IncomeForm v-if="editing" :key="editing.id"   :model-value="editing" :can-remove="state.incomes.some((x) => x.id === editing!.id)" @save="save" @cancel="editing = null" @remove="remove" />
    </UiModal>
  </div>
</template>

<style scoped>
.consolidated { display: flex; flex-direction: column; gap: var(--s-5); }
.per { font-size: var(--fs-md); font-weight: 500; color: var(--text-2); letter-spacing: 0; margin-left: 6px; }
</style>
