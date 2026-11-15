<script setup lang="ts">
import {
  CURRENCIES,
  CURRENCY_CODES,
  DEFAULT_CATEGORIES,
  annualizedCost,
  formatDate,
  formatHours,
  formatNumber,
  formatPercent,
  humanizeHours,
  installmentPlan,
  newEntry,
  occurrencesPerYear,
  type CurrencyCode,
  type EntryType,
  type PaymentMethod,
  type Recurrence,
} from '#core'

useHead({ title: 'Custo de uma compra · Custo da Vida' })
const c = useCalc()
const { state } = c
const route = useRoute()
const { show } = useToast()

const f = reactive({
  name: '',
  category: '',
  type: 'purchase' as EntryType,
  price: (Number(route.query.valor) || null) as number | null,
  currency: c.base.value as CurrencyCode,
  paymentMethod: 'pix' as PaymentMethod,
  installments: 10,
  installmentAmount: null as number | null,
  interest: 0 as number | null,
  recurrence: 'none' as Recurrence,
  date: new Date().toISOString().slice(0, 10),
  incomeSourceId: '',
  notes: '',
})

const ref0 = computed(() => c.reference(f.incomeSourceId))
const priceBase = computed(() => (f.price && f.price > 0 ? c.toBase(f.price, f.currency) : 0))
const isInstallments = computed(() => f.paymentMethod === 'installments' && f.installments > 1)
const plan = computed(() =>
  isInstallments.value ? installmentPlan(priceBase.value, f.installments, f.installmentAmount ? c.toBase(f.installmentAmount, f.currency) : null, f.interest) : null,
)
const totalPaid = computed(() => plan.value?.totalPaid ?? priceBase.value)
const cost = computed(() => c.costOf(totalPaid.value, ref0.value))
const cashCost = computed(() => c.costOf(priceBase.value, ref0.value))
const installmentCost = computed(() => (plan.value ? c.costOf(plan.value.installmentAmount, ref0.value) : null))
const annual = computed(() => annualizedCost(priceBase.value, f.recurrence))
const annualCost = computed(() => c.costOf(annual.value, ref0.value))

// Comparação entre fontes de renda
const compare = computed(() =>
  [
    { id: 'all', label: 'Todas as fontes', ref: c.consolidated.value },
    ...state.value.incomes.filter((s) => s.active).map((s) => ({ id: s.id, label: s.name, ref: c.reference(s.id) })),
  ].map((x) => ({ ...x, cost: c.costOf(totalPaid.value, x.ref) })),
)

const TYPES: { value: EntryType; label: string }[] = [
  { value: 'purchase', label: 'Bem' },
  { value: 'service', label: 'Serviço' },
  { value: 'recurring', label: 'Recorrente' },
]
watch(() => f.type, (t) => {
  if (t === 'recurring' && f.recurrence === 'none') f.recurrence = 'monthly'
  if (t !== 'recurring') f.recurrence = 'none'
})
const RECUR = [
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensal' },
  { value: 'yearly', label: 'Anual' },
] as const
const PAY: { value: PaymentMethod; label: string }[] = [
  { value: 'pix', label: 'Pix' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Crédito à vista' },
  { value: 'installments', label: 'Parcelado' },
  { value: 'other', label: 'Outro' },
]

const error = ref<string | null>(null)
function saveEntry() {
  error.value = null
  if (!f.name.trim()) {
    error.value = 'Dê um nome para registrar.'
    return
  }
  if (!(f.price && f.price > 0)) {
    error.value = 'Informe o preço.'
    return
  }
  state.value.entries.push(
    newEntry(f.currency, {
      name: f.name.trim(),
      category: f.category,
      type: f.type,
      amount: f.price,
      date: f.date,
      incomeSourceId: f.incomeSourceId,
      paymentMethod: f.paymentMethod,
      installments: isInstallments.value ? f.installments : null,
      installmentAmount: isInstallments.value ? f.installmentAmount : null,
      interestRateMonthly: isInstallments.value ? f.interest : null,
      recurrence: f.type === 'recurring' ? f.recurrence : 'none',
      desired: true,
      notes: f.notes,
    }),
  )
  show(`"${f.name.trim()}" registrado no diário.`, 'good', { label: 'Ver diário', run: () => navigateTo('/diario') })
  f.name = ''
  f.notes = ''
}

const saved = computed(() => c.entriesWithCost.value.filter((x) => ['purchase', 'service', 'recurring'].includes(x.entry.type)).slice(0, 6))
const sym = computed(() => CURRENCIES[f.currency].symbol)
</script>

<template>
  <div class="page">
    <UiPageHeader back="/calcular" eyebrow="Calculadora" title="Quanto custa, em vida?" description="Descubra quantas horas de trabalho e quanto do seu tempo um bem, serviço ou assinatura realmente custa." />

    <UiNotice v-if="!c.hasIncome.value" tone="warn">
      <p>Cadastre sua renda para converter preços em tempo. <NuxtLink to="/calcular/renda">Cadastrar agora</NuxtLink></p>
    </UiNotice>

    <div class="layout-split">
      <section class="panel stack" aria-labelledby="in-title">
        <h2 id="in-title">O que você quer comprar?</h2>
        <UiSegmented v-model="f.type" label="Tipo" :options="TYPES" full />
        <div class="form-grid">
          <UiField v-slot="{ id }" label="Preço à vista" class="span-2">
            <div class="row" style="flex-wrap: nowrap; gap: var(--s-2)">
              <UiNumber :id="id" v-model="f.price" nullable :prefix="sym" :min="0" placeholder="7.000,00" style="flex: 1" />
              <select v-model="f.currency" class="select" style="width: 104px" aria-label="Moeda">
                <option v-for="cc in CURRENCY_CODES" :key="cc" :value="cc">{{ cc }}</option>
              </select>
            </div>
          </UiField>
          <UiField v-slot="{ id }" label="Nome"><input :id="id" v-model="f.name" class="input" placeholder="Ex.: Celular"></UiField>
          <UiField v-slot="{ id }" label="Categoria">
            <input :id="id" v-model="f.category" class="input" list="cats" placeholder="Ex.: Tecnologia">
            <datalist id="cats"><option v-for="cat in DEFAULT_CATEGORIES" :key="cat" :value="cat" /></datalist>
          </UiField>
          <UiField v-if="f.type === 'recurring'" label="Frequência" class="span-2">
            <UiSegmented v-model="f.recurrence" label="Frequência" :options="[...RECUR]" full />
          </UiField>
          <UiField v-slot="{ id }" label="Forma de pagamento">
            <select :id="id" v-model="f.paymentMethod" class="select"><option v-for="p in PAY" :key="p.value" :value="p.value">{{ p.label }}</option></select>
          </UiField>
          <UiField v-slot="{ id }" label="Calcular com a renda de">
            <select :id="id" v-model="f.incomeSourceId" class="select"><option v-for="o in c.incomeOptions.value" :key="o.value" :value="o.value">{{ o.label }}</option></select>
          </UiField>
          <template v-if="f.paymentMethod === 'installments'">
            <UiField v-slot="{ id }" label="Número de parcelas"><UiNumber :id="id" v-model="f.installments" integer suffix="x" :min="1" :max="480" /></UiField>
            <UiField v-slot="{ id }" label="Valor da parcela" optional hint="Se souber, calculamos os juros embutidos.">
              <UiNumber :id="id" v-model="f.installmentAmount" nullable :prefix="sym" :min="0" />
            </UiField>
            <UiField v-if="!f.installmentAmount" v-slot="{ id }" label="Juros ao mês" hint="0% = sem juros.">
              <UiNumber :id="id" v-model="f.interest" nullable suffix="% a.m." :min="0" :max="100" :decimals="2" />
            </UiField>
          </template>
          <UiField v-slot="{ id }" label="Data da compra"><input :id="id" v-model="f.date" type="date" class="input"></UiField>
          <UiField v-slot="{ id }" label="Observações" optional class="span-2"><textarea :id="id" v-model="f.notes" class="textarea" rows="2" /></UiField>
        </div>
        <p v-if="error" class="field-error" role="alert">{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="saveEntry"><UiIcon name="book" :size="18" /> Registrar no diário</button>
      </section>

      <section class="stack sticky" aria-live="polite" aria-labelledby="out-title">
        <div class="panel result">
          <h2 id="out-title" class="sr-only">Resultado</h2>
          <template v-if="priceBase > 0 && cost.computable">
            <span class="small muted">{{ f.name || 'Isso' }} custa</span>
            <span class="hero-number" style="color: var(--brand)">{{ formatHours(cost.workHours) }}</span>
            <span class="small muted">da sua vida trabalhando<span v-if="plan && plan.interestCost > 0.005"> (com juros)</span></span>
            <hr class="divider" style="margin: var(--s-4) 0">
            <dl class="kv">
              <div><dt>Preço em dinheiro</dt><dd>{{ c.money(totalPaid) }}</dd></div>
              <div><dt>Horas de trabalho</dt><dd>{{ formatNumber(cost.workHours, 1) }} h</dd></div>
              <div><dt>Dias de trabalho (jornadas de {{ formatHours(ref0.hoursPerWorkDay) }})</dt><dd>{{ formatNumber(cost.workDays, 1) }}</dd></div>
              <div><dt>Dias corridos de renda</dt><dd>{{ formatNumber(cost.calendarDays, 1) }}</dd></div>
              <div><dt>% da renda líquida mensal</dt><dd>{{ formatPercent(cost.pctMonthlyIncome) }}</dd></div>
              <div v-if="cost.pctRemainingWork != null"><dt>% das horas de trabalho até aposentar</dt><dd>{{ formatPercent(cost.pctRemainingWork, 2) }}</dd></div>
              <div v-if="cost.pctRemainingLife != null"><dt>% da vida restante estimada</dt><dd>{{ formatPercent(cost.pctRemainingLife, 3) }}</dd></div>
            </dl>
          </template>
          <template v-else-if="priceBase > 0">
            <span class="big-number">{{ c.money(priceBase) }}</span>
            <p class="muted small">Sem renda cadastrada não dá para converter em tempo.</p>
          </template>
          <UiEmpty v-else icon="bag" title="Digite um preço" text="O resultado aparece aqui na hora." />
        </div>

        <div v-if="plan && cost.computable" class="panel">
          <h3>Parcelamento</h3>
          <dl class="kv" style="margin-top: var(--s-2)">
            <div><dt>Parcela mensal</dt><dd>{{ f.installments }}× {{ c.money(plan.installmentAmount) }}</dd></div>
            <div><dt>Compromisso mensal</dt><dd>{{ installmentCost ? formatHours(installmentCost.workHours) : '—' }} de trabalho · {{ installmentCost ? formatPercent(installmentCost.pctMonthlyIncome) : '—' }} da renda</dd></div>
            <div><dt>Valor total</dt><dd>{{ c.money(plan.totalPaid) }}</dd></div>
            <div><dt>Juros pagos</dt><dd>{{ c.money(plan.interestCost) }} · {{ formatHours(cost.workHours - cashCost.workHours) }}</dd></div>
            <div v-if="plan.monthlyRatePct != null && plan.monthlyRatePct > 0"><dt>Taxa efetiva</dt><dd>{{ formatNumber(plan.monthlyRatePct, 2) }}% a.m.</dd></div>
          </dl>
          <p class="xs subtle" style="margin-top: var(--s-2)">O valor total é o compromisso financeiro; a parcela é o quanto da renda fica comprometida por mês durante {{ f.installments }} meses.</p>
        </div>

        <div v-if="f.type === 'recurring' && annual > 0 && cost.computable" class="panel">
          <h3>Despesa recorrente</h3>
          <dl class="kv" style="margin-top: var(--s-2)">
            <div><dt>Por ano ({{ formatNumber(occurrencesPerYear(f.recurrence), 1) }}×)</dt><dd>{{ c.money(annual) }} · {{ formatHours(annualCost.workHours) }}</dd></div>
            <div><dt>Em 10 anos</dt><dd>{{ c.money(annual * 10) }} · {{ humanizeHours(annualCost.workHours * 10) }}</dd></div>
            <div v-if="c.yearsToRetirement.value > 0"><dt>Até a aposentadoria ({{ formatNumber(c.yearsToRetirement.value, 0) }} anos)</dt><dd>{{ c.money(annual * c.yearsToRetirement.value) }} · {{ humanizeHours(annualCost.workHours * c.yearsToRetirement.value) }}</dd></div>
          </dl>
          <p class="xs subtle" style="margin-top: var(--s-2)">Valores nominais, sem reajustes ou inflação.</p>
        </div>

        <div v-if="compare.length > 2 && priceBase > 0" class="panel">
          <h3>Comparar fontes de renda</h3>
          <div class="table-wrap" style="margin-top: var(--s-2)">
            <table class="table">
              <thead><tr><th>Trabalhando como…</th><th class="r">Hora líquida</th><th class="r">Horas</th><th class="r">Jornadas</th></tr></thead>
              <tbody>
                <tr v-for="x in compare" :key="x.id" :class="{ 'is-active': (f.incomeSourceId || state.profile.referenceIncomeId) === x.id }">
                  <td>{{ x.label }}</td>
                  <td class="r">{{ c.money(x.ref.hourlyNet) }}</td>
                  <td class="r">{{ x.cost.computable ? formatHours(x.cost.workHours) : '—' }}</td>
                  <td class="r">{{ x.cost.computable ? formatNumber(x.cost.workDays, 1) : '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <details class="assumptions">
          <summary>Premissas</summary>
          <ul>
            <li>Horas = valor ÷ hora líquida de "{{ ref0.label }}" ({{ c.money(ref0.hourlyNet) }}/h){{ ref0.netKnown ? '' : ' — estimativa sem descontos' }}.</li>
            <li>Dias corridos = valor ÷ (renda líquida anual ÷ 365,24): quantos dias do calendário de renda isso consome.</li>
            <li>% da vida restante = horas de trabalho ÷ horas de vida restantes estimadas ({{ formatNumber(c.life.value.remainingHours, 0) }} h).</li>
            <li>Parcelado: Tabela Price; o tempo é calculado sobre o total efetivamente pago.</li>
          </ul>
        </details>
      </section>
    </div>

    <section v-if="saved.length" class="panel">
      <div class="panel-head"><h2>Registrados recentemente</h2><NuxtLink to="/diario" class="small">Ver diário</NuxtLink></div>
      <div class="list">
        <NuxtLink v-for="x in saved" :key="x.entry.id" :to="{ path: '/diario', query: { editar: x.entry.id } }" class="list-item" style="text-decoration: none">
          <span class="list-main"><span class="list-title">{{ x.entry.name }}</span><span class="list-meta">{{ x.entry.category || 'Sem categoria' }} · {{ formatDate(x.entry.date) }}</span></span>
          <span class="list-side"><strong>{{ c.money(x.cost.totalPaid) }}</strong><span class="xs subtle">{{ x.cost.computable ? formatHours(x.cost.workHours) : '—' }}</span></span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.result { display: flex; flex-direction: column; gap: 2px; }
.result h3, .panel h3 { font-size: var(--fs-md); }
</style>
