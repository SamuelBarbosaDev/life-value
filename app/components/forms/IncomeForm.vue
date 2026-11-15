<script setup lang="ts">
import { CURRENCIES, CURRENCY_CODES, formatHours, formatMoney, formatNumber, incomeMetrics, type IncomeKind, type IncomePeriod, type IncomeSource } from '#core'

const props = defineProps<{ modelValue: IncomeSource; canRemove?: boolean }>()
const emit = defineEmits<{ save: [IncomeSource]; cancel: []; remove: [] }>()
const f = reactive<IncomeSource>(JSON.parse(JSON.stringify(props.modelValue)))
const netMode = ref<'unknown' | 'net' | 'rate'>(f.netAmount != null ? 'net' : f.deductionRate != null ? 'rate' : 'unknown')
const useOverride = ref(f.hoursPerDayOverride != null)
const errors = reactive<Record<string, string | null>>({})

const KINDS: { value: IncomeKind; label: string }[] = [
  { value: 'employment', label: 'Emprego' },
  { value: 'freelance', label: 'Freelancer' },
  { value: 'business', label: 'Negócio próprio' },
  { value: 'other', label: 'Outra' },
]
const PERIODS: { value: IncomePeriod; label: string }[] = [
  { value: 'month', label: 'Mês' },
  { value: 'week', label: 'Semana' },
  { value: 'day', label: 'Dia' },
  { value: 'hour', label: 'Hora' },
  { value: 'project', label: 'Projeto' },
]
const periodWord = computed(() => ({ month: 'por mês', week: 'por semana', day: 'por dia', hour: 'por hora', project: 'por projeto' })[f.period])
const amountLabel = computed(() => (f.kind === 'business' ? `Faturamento ${periodWord.value}` : `Valor bruto ${periodWord.value}`))

const draft = computed<IncomeSource>(() => ({
  ...f,
  netAmount: netMode.value === 'net' ? f.netAmount : null,
  deductionRate: netMode.value === 'rate' ? f.deductionRate : null,
  hoursPerDayOverride: useOverride.value ? f.hoursPerDayOverride : null,
}))
const m = computed(() => incomeMetrics(draft.value))
const sym = computed(() => CURRENCIES[f.currency].symbol)
const money = (v: number) => formatMoney(v, f.currency)

function applyCLT() {
  f.paymentsPerYear = 13.33
  f.vacationDaysPerYear = 22
  f.holidaysPerYear = 9
}

function submit() {
  Object.keys(errors).forEach((k) => (errors[k] = null))
  if (!f.name.trim()) errors.name = 'Dê um nome à atividade.'
  if (!(f.amount > 0)) errors.amount = 'Informe um valor maior que zero.'
  if (f.period !== 'project' && f.workDays.length === 0) errors.days = 'Selecione os dias trabalhados.'
  if (f.period !== 'project' && m.value.hoursPerDay <= 0) errors.hours = 'O horário precisa resultar em horas trabalhadas.'
  if (f.period === 'project' && !(f.hoursPerProject > 0)) errors.hoursPerProject = 'Informe as horas por projeto.'
  if (netMode.value === 'net' && (f.netAmount == null || f.netAmount <= 0)) errors.net = 'Informe o valor líquido.'
  if (netMode.value === 'net' && f.netAmount != null && f.netAmount > f.amount) errors.net = 'O líquido não pode ser maior que o bruto.'
  if (m.value.annualWorkDays <= 0 && f.period !== 'project') errors.vacation = 'Férias e feriados não podem superar os dias de trabalho do ano.'
  if (Object.values(errors).some(Boolean)) return
  emit('save', { ...draft.value, name: f.name.trim() })
}
</script>

<template>
  <form class="stack-lg" novalidate @submit.prevent="submit">
    <div class="form-grid">
      <UiField v-slot="{ id }" label="Nome da atividade" :error="errors.name" class="span-2">
        <input :id="id" v-model="f.name" class="input" placeholder="Ex.: Programação, Marcenaria" maxlength="80">
      </UiField>
      <UiField v-slot="{ id }" label="Tipo">
        <select :id="id" v-model="f.kind" class="select"><option v-for="k in KINDS" :key="k.value" :value="k.value">{{ k.label }}</option></select>
      </UiField>
      <UiField v-slot="{ id }" label="Moeda">
        <select :id="id" v-model="f.currency" class="select"><option v-for="c in CURRENCY_CODES" :key="c" :value="c">{{ c }} — {{ CURRENCIES[c].label }}</option></select>
      </UiField>
    </div>

    <fieldset class="group">
      <legend>Rendimento</legend>
      <UiField label="Recebo por">
        <UiSegmented v-model="f.period" label="Período do rendimento" :options="PERIODS" full />
      </UiField>
      <UiField v-slot="{ id, describedBy, invalid }" :label="amountLabel" :error="errors.amount" :hint="f.kind === 'business' ? 'Faturamento não é lucro: informe também os custos do negócio abaixo.' : undefined">
        <UiNumber :id="id" v-model="f.amount" :prefix="sym" :min="0" :decimals="f.currency === 'BTC' ? 8 : 2" :described-by="describedBy" :invalid="invalid" />
      </UiField>
      <div v-if="f.period === 'project'" class="form-grid">
        <UiField v-slot="{ id }" label="Projetos por mês (média)"><UiNumber :id="id" v-model="f.projectsPerMonth" :min="0" :decimals="1" /></UiField>
        <UiField v-slot="{ id, invalid }" label="Horas por projeto" :error="errors.hoursPerProject"><UiNumber :id="id" v-model="f.hoursPerProject" suffix="h" :min="0" :decimals="1" :invalid="invalid" /></UiField>
      </div>
      <UiField label="Descontos e impostos" hint="Para o valor líquido da hora. Sem essa informação o líquido é estimado igual ao bruto.">
        <UiSegmented v-model="netMode" label="Como informar descontos" :options="[{ value: 'net', label: 'Sei o líquido' }, { value: 'rate', label: 'Sei o % de descontos' }, { value: 'unknown', label: 'Não sei' }]" full />
      </UiField>
      <UiField v-if="netMode === 'net'" v-slot="{ id, invalid }" :label="`Valor líquido ${periodWord}`" :error="errors.net">
        <UiNumber :id="id" v-model="f.netAmount" nullable :prefix="sym" :min="0" :invalid="invalid" />
      </UiField>
      <UiField v-if="netMode === 'rate'" v-slot="{ id }" label="Descontos sobre o bruto" hint="INSS + IR efetivos, ou a alíquota do Simples/MEI sobre o faturamento.">
        <UiNumber :id="id" v-model="f.deductionRate" nullable suffix="%" :min="0" :max="100" :decimals="2" />
      </UiField>
      <UiField v-slot="{ id }" label="Despesas mensais da atividade" :hint="f.kind === 'business' ? 'Material, aluguel, energia, ferramentas, funcionários…' : 'Custos que você paga para poder trabalhar (ex.: ferramentas, internet do trabalho).'">
        <UiNumber :id="id" v-model="f.monthlyExpenses" :prefix="sym" :min="0" />
      </UiField>
      <div v-if="f.period === 'month'" class="form-grid">
        <UiField v-slot="{ id }" label="Pagamentos por ano" hint="12 = só salários. CLT: 13,33 (13º + 1/3 de férias).">
          <UiNumber :id="id" v-model="f.paymentsPerYear" :min="1" :max="60" />
        </UiField>
        <div class="field" style="justify-content: flex-end">
          <button type="button" class="btn btn-secondary" @click="applyCLT">Aplicar padrão CLT</button>
        </div>
      </div>
    </fieldset>

    <fieldset v-if="f.period !== 'project'" class="group">
      <legend>Jornada</legend>
      <UiField label="Dias trabalhados" :error="errors.days"><UiWeekdays v-model="f.workDays" /></UiField>
      <div class="grid-3">
        <UiField v-slot="{ id }" label="Início"><input :id="id" v-model="f.startTime" type="time" class="input"></UiField>
        <UiField v-slot="{ id }" label="Término"><input :id="id" v-model="f.endTime" type="time" class="input"></UiField>
        <UiField v-slot="{ id }" label="Intervalos"><UiNumber :id="id" v-model="f.breakMinutes" suffix="min" integer :min="0" :max="1440" /></UiField>
      </div>
      <label class="check"><input v-model="useOverride" type="checkbox"> Trabalho efetivamente um número diferente de horas por dia</label>
      <UiField v-if="useOverride" v-slot="{ id }" label="Horas efetivamente trabalhadas por dia" hint="Inclua horas extras habituais ou trabalho levado para casa.">
        <UiNumber :id="id" v-model="f.hoursPerDayOverride" nullable suffix="h" :min="0" :max="24" :decimals="2" />
      </UiField>
      <p v-if="errors.hours" class="field-error">{{ errors.hours }}</p>
      <div class="form-grid">
        <UiField v-slot="{ id }" label="Dias de férias por ano" hint="Em dias de trabalho (30 dias corridos ≈ 22 dias úteis).">
          <UiNumber :id="id" v-model="f.vacationDaysPerYear" suffix="dias" :min="0" :max="366" :decimals="0" />
        </UiField>
        <UiField v-slot="{ id }" label="Feriados em dias de trabalho" :error="errors.vacation">
          <UiNumber :id="id" v-model="f.holidaysPerYear" suffix="dias" :min="0" :max="366" :decimals="0" />
        </UiField>
      </div>
    </fieldset>

    <UiField v-slot="{ id }" label="Observações" optional>
      <textarea :id="id" v-model="f.notes" class="textarea" rows="2" />
    </UiField>
    <label class="check"><input v-model="f.active" type="checkbox"> Fonte ativa (entra no consolidado)</label>

    <section class="preview" aria-live="polite">
      <div class="row-between"><strong>Prévia</strong><span class="xs subtle num">{{ formatHours(m.hoursPerDay) }}/dia · {{ formatNumber(m.annualWorkDays, 0) }} dias/ano</span></div>
      <div class="stats">
        <UiStat label="Hora bruta" :value="money(m.hourly.gross)" />
        <UiStat label="Hora líquida" :value="money(m.hourly.net)" :sub="m.netKnown ? undefined : 'estimativa'" />
        <UiStat label="Líquido por mês" :value="money(m.perMonth.net)" sub="média anual" />
        <UiStat v-if="f.kind === 'business'" label="Lucro por mês" :value="money(m.operatingAnnual / 12)" sub="antes de impostos" />
      </div>
      <ul v-if="m.assumptions.length" class="xs muted" style="margin: 0; padding-left: 18px">
        <li v-for="a in m.assumptions" :key="a">{{ a }}</li>
      </ul>
    </section>

    <div class="row-between">
      <button v-if="canRemove" type="button" class="btn btn-danger-ghost" @click="emit('remove')"><UiIcon name="trash" :size="18" /> Excluir</button>
      <span v-else />
      <div class="row">
        <button type="button" class="btn btn-ghost" @click="emit('cancel')">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </div>
  </form>
</template>

<style scoped>
.group { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-4); }
.group legend { font-weight: 700; font-size: var(--fs-md); margin-bottom: var(--s-3); padding: 0; }
.preview { background: var(--surface-2); border-radius: var(--radius); padding: var(--s-4); display: flex; flex-direction: column; gap: var(--s-3); }
</style>
