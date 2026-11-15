<script setup lang="ts">
import { CURRENCIES, CURRENCY_CODES, DEFAULT_CATEGORIES, ENTRY_TYPES, formatHours, nowISO, type Entry, type PaymentMethod } from '#core'

const props = defineProps<{ modelValue: Entry; canRemove?: boolean; categories: string[] }>()
const emit = defineEmits<{ save: [Entry]; cancel: []; remove: [] }>()
const c = useCalc()
const f = reactive<Entry>(JSON.parse(JSON.stringify(props.modelValue)))
const errors = reactive<Record<string, string | null>>({})

const PAY: { value: PaymentMethod; label: string }[] = [
  { value: 'pix', label: 'Pix' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Crédito à vista' },
  { value: 'installments', label: 'Parcelado' },
  { value: 'other', label: 'Outro' },
]
const desiredOpt = computed({
  get: () => (f.desired === true ? 'yes' : f.desired === false ? 'no' : 'na'),
  set: (v: string) => (f.desired = v === 'yes' ? true : v === 'no' ? false : null),
})
watch(() => f.type, (t) => {
  if (t === 'recurring' && f.recurrence === 'none') f.recurrence = 'monthly'
  if (t === 'obligation' && f.desired == null) f.desired = false
})
const allCats = computed(() => [...new Set([...props.categories, ...DEFAULT_CATEGORIES])])
const preview = computed(() => c.costOfEntry({ ...f, recurrence: f.type === 'recurring' ? f.recurrence : 'none' }))

function submit() {
  Object.keys(errors).forEach((k) => (errors[k] = null))
  if (!f.name.trim()) errors.name = 'Dê um nome ao registro.'
  if (!f.date) errors.date = 'Informe a data.'
  if (!(f.amount && f.amount > 0) && !(f.durationMinutes && f.durationMinutes > 0)) errors.amount = 'Informe um valor, uma duração, ou ambos.'
  if (f.paymentMethod === 'installments' && !(f.installments && f.installments >= 2)) errors.inst = 'Informe 2 ou mais parcelas.'
  if (Object.values(errors).some(Boolean)) return
  const out: Entry = {
    ...f,
    name: f.name.trim(),
    category: f.category.trim(),
    recurrence: f.type === 'recurring' ? f.recurrence : 'none',
    paymentMethod: f.amount && f.amount > 0 ? f.paymentMethod : null,
    installments: f.paymentMethod === 'installments' ? f.installments : null,
    installmentAmount: f.paymentMethod === 'installments' ? f.installmentAmount : null,
    interestRateMonthly: f.paymentMethod === 'installments' ? f.interestRateMonthly : null,
    updatedAt: nowISO(),
  }
  emit('save', out)
}
</script>

<template>
  <form class="stack-lg" novalidate @submit.prevent="submit">
    <div class="form-grid">
      <UiField v-slot="{ id }" label="Nome" :error="errors.name" class="span-2"><input :id="id" v-model="f.name" class="input" maxlength="120" placeholder="O que aconteceu?"></UiField>
      <UiField v-slot="{ id }" label="Tipo">
        <select :id="id" v-model="f.type" class="select"><option v-for="t in ENTRY_TYPES" :key="t.value" :value="t.value">{{ t.label }}</option></select>
      </UiField>
      <UiField v-slot="{ id }" label="Categoria">
        <input :id="id" v-model="f.category" class="input" list="entry-cats" placeholder="Ex.: Lazer">
        <datalist id="entry-cats"><option v-for="cat in allCats" :key="cat" :value="cat" /></datalist>
      </UiField>
      <UiField v-slot="{ id }" label="Valor financeiro" :error="errors.amount" optional>
        <div class="row" style="flex-wrap: nowrap; gap: var(--s-2)">
          <UiNumber :id="id" v-model="f.amount" nullable :prefix="CURRENCIES[f.currency].symbol" :min="0" style="flex: 1" />
          <select v-model="f.currency" class="select" style="width: 96px" aria-label="Moeda"><option v-for="cc in CURRENCY_CODES" :key="cc" :value="cc">{{ cc }}</option></select>
        </div>
      </UiField>
      <UiField v-slot="{ id }" label="Duração" optional hint="Tempo que você viveu nisso."><UiDuration :id="id" v-model="f.durationMinutes" /></UiField>
      <UiField v-slot="{ id }" label="Data" :error="errors.date"><input :id="id" v-model="f.date" type="date" class="input"></UiField>
      <UiField v-slot="{ id }" label="Fonte de renda de referência">
        <select :id="id" v-model="f.incomeSourceId" class="select"><option v-for="o in c.incomeOptions.value" :key="o.value" :value="o.value">{{ o.label }}</option></select>
      </UiField>
      <UiField v-if="f.type === 'recurring'" label="Frequência" class="span-2">
        <UiSegmented v-model="f.recurrence" label="Frequência" :options="[{ value: 'weekly', label: 'Semanal' }, { value: 'monthly', label: 'Mensal' }, { value: 'yearly', label: 'Anual' }]" full />
      </UiField>
      <template v-if="f.amount && f.amount > 0">
        <UiField v-slot="{ id }" label="Forma de pagamento">
          <select :id="id" v-model="f.paymentMethod" class="select"><option :value="null">—</option><option v-for="p in PAY" :key="p.value" :value="p.value">{{ p.label }}</option></select>
        </UiField>
        <UiField v-if="f.paymentMethod === 'installments'" v-slot="{ id, invalid }" label="Parcelas" :error="errors.inst"><UiNumber :id="id" v-model="f.installments" nullable integer suffix="x" :min="1" :max="480" :invalid="invalid" /></UiField>
        <UiField v-if="f.paymentMethod === 'installments'" v-slot="{ id }" label="Valor da parcela" optional><UiNumber :id="id" v-model="f.installmentAmount" nullable :prefix="CURRENCIES[f.currency].symbol" :min="0" /></UiField>
        <UiField v-if="f.paymentMethod === 'installments' && !f.installmentAmount" v-slot="{ id }" label="Juros ao mês" optional><UiNumber :id="id" v-model="f.interestRateMonthly" nullable suffix="% a.m." :min="0" :max="100" :decimals="2" /></UiField>
      </template>
      <UiField label="Foi uma escolha sua?" class="span-2">
        <UiSegmented v-model="desiredOpt" label="Desejada ou obrigação" :options="[{ value: 'yes', label: 'Desejada' }, { value: 'no', label: 'Obrigação' }, { value: 'na', label: 'Não se aplica' }]" full />
      </UiField>
      <UiField v-slot="{ id }" label="Descrição" optional class="span-2"><input :id="id" v-model="f.description" class="input" maxlength="300"></UiField>
      <UiField v-slot="{ id }" label="Observações" optional class="span-2"><textarea :id="id" v-model="f.notes" class="textarea" rows="2" /></UiField>
    </div>

    <section class="preview" aria-live="polite">
      <strong>Custo em vida</strong>
      <div class="stats">
        <UiStat label="Dinheiro" :value="c.money(preview.totalPaid)" :sub="preview.interestCost > 0.005 ? `${c.money(preview.interestCost)} de juros` : undefined" />
        <UiStat label="Trabalho para pagar" :value="preview.computable ? formatHours(preview.workHours) : '—'" />
        <UiStat label="Tempo vivido" :value="formatHours(preview.durationHours)" :sub="preview.opportunityValue > 0 ? `${c.money(preview.opportunityValue)} de custo de oportunidade` : undefined" />
        <UiStat label="Tempo de vida total" :value="formatHours(preview.lifeHours)" />
      </div>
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
.preview { background: var(--surface-2); border-radius: var(--radius); padding: var(--s-4); display: flex; flex-direction: column; gap: var(--s-3); }
</style>
