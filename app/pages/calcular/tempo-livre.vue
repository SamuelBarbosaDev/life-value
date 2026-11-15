<script setup lang="ts">
import { CURRENCIES, DEFAULT_CATEGORIES, formatDate, formatHours, formatNumber, formatPercent, newEntry, pctOfWeeklyFree, valueOfTime, workdayEquivalent, type EntryType } from '#core'

useHead({ title: 'Custo do tempo livre · Custo da Vida' })
const c = useCalc()
const { state } = c
const { show } = useToast()

const f = reactive({
  name: '',
  minutes: 240 as number | null,
  date: new Date().toISOString().slice(0, 10),
  category: '',
  desired: false,
  amount: null as number | null,
  incomeSourceId: '',
  notes: '',
})
const ref0 = computed(() => c.reference(f.incomeSourceId))
const hours = computed(() => (f.minutes ?? 0) / 60)
const p = computed(() => state.value.profile)
const val = computed(() => valueOfTime(hours.value, p.value.freeTimeMethod, ref0.value.hourlyNet, p.value.freeHourValue))
const workVal = computed(() => valueOfTime(hours.value, 'work', ref0.value.hourlyNet, null))
const pctWeek = computed(() => pctOfWeeklyFree(hours.value, c.budget.value.free))
const workdays = computed(() => workdayEquivalent(hours.value, ref0.value.hoursPerWorkDay))
const extraCost = computed(() => (f.amount && f.amount > 0 ? c.costOf(f.amount, ref0.value) : null))

const error = ref<string | null>(null)
function save() {
  error.value = null
  if (!f.name.trim()) return (error.value = 'Dê um nome à atividade.')
  if (!(hours.value > 0)) return (error.value = 'Informe a duração.')
  const type: EntryType = f.desired ? 'activity' : 'obligation'
  state.value.entries.push(
    newEntry(c.base.value, {
      name: f.name.trim(),
      type,
      category: f.category,
      durationMinutes: f.minutes,
      amount: f.amount,
      date: f.date,
      desired: f.desired,
      incomeSourceId: f.incomeSourceId,
      notes: f.notes,
    }),
  )
  show(`"${f.name.trim()}" registrado no diário.`, 'good', { label: 'Ver diário', run: () => navigateTo('/diario') })
  f.name = ''
  f.notes = ''
}

// Resumo do mês atual a partir do diário
const monthKey = new Date().toISOString().slice(0, 7)
const month = computed(() => {
  const items = c.entriesWithCost.value.filter((x) => x.entry.date.startsWith(monthKey) && x.cost.durationHours > 0)
  const sum = (pred: (d: boolean | null) => boolean) => items.filter((x) => pred(x.entry.desired)).reduce((s, x) => s + x.cost.durationHours, 0)
  return { obligation: sum((d) => d === false), desired: sum((d) => d === true), other: sum((d) => d === null), value: items.reduce((s, x) => s + x.cost.opportunityValue, 0), count: items.length }
})
const monthlyFree = computed(() => c.budget.value.free * 4.348125)
const recent = computed(() => c.entriesWithCost.value.filter((x) => x.cost.durationHours > 0).slice(0, 6))
</script>

<template>
  <div class="page">
    <UiPageHeader back="/calcular" eyebrow="Calculadora" title="O custo do seu tempo livre" description="Um sábado inteiro num compromisso que você não queria tem um custo: o que você deixou de viver. Veja quanto ele representa." />

    <section class="panel stack" aria-labelledby="m-title">
      <div class="panel-head" style="margin-bottom: 0"><h2 id="m-title">Quanto vale uma hora do seu tempo livre?</h2></div>
      <UiSegmented
        v-model="state.profile.freeTimeMethod"
        label="Método de valoração"
        :options="[{ value: 'work', label: 'Valor da hora de trabalho' }, { value: 'custom', label: 'Valor personalizado' }]"
        full
      />
      <p v-if="p.freeTimeMethod === 'work'" class="small muted">Usamos o valor líquido da hora de trabalho ({{ c.money(ref0.hourlyNet) }}/h) como referência: é o que você ganharia se trabalhasse nesse tempo.</p>
      <UiField v-else v-slot="{ id }" label="Uma hora do meu tempo livre vale" hint="Pode ser mais ou menos que sua hora de trabalho. Quanto você pagaria para ter uma hora livre a mais?">
        <UiNumber :id="id" v-model="state.profile.freeHourValue" nullable :prefix="CURRENCIES[c.base.value].symbol" suffix="/hora" :min="0" />
      </UiField>
      <UiNotice tone="info">Esse valor é uma <strong>referência econômica (custo de oportunidade)</strong>, não dinheiro efetivamente gasto ou recebido. A ideia não é colocar preço em relações pessoais, e sim tornar visível o que cada escolha ocupa.</UiNotice>
    </section>

    <div class="layout-split">
      <section class="panel stack" aria-labelledby="a-title">
        <h2 id="a-title">Uma atividade</h2>
        <UiField label="Era algo que você queria fazer?">
          <UiSegmented v-model="f.desired" label="Desejada ou obrigação" :options="[{ value: false, label: 'Obrigação' }, { value: true, label: 'Desejada' }]" full />
        </UiField>
        <div class="form-grid">
          <UiField v-slot="{ id }" label="Atividade" class="span-2"><input :id="id" v-model="f.name" class="input" placeholder="Ex.: Evento no sábado"></UiField>
          <UiField v-slot="{ id }" label="Duração"><UiDuration :id="id" v-model="f.minutes" /></UiField>
          <UiField v-slot="{ id }" label="Data"><input :id="id" v-model="f.date" type="date" class="input"></UiField>
          <UiField v-slot="{ id }" label="Categoria">
            <input :id="id" v-model="f.category" class="input" list="cats-t" placeholder="Ex.: Família">
            <datalist id="cats-t"><option v-for="cat in ['Compromissos familiares', 'Deslocamentos pessoais', 'Tarefas domésticas', 'Obrigações sociais', 'Voluntariado', 'Lazer', ...DEFAULT_CATEGORIES]" :key="cat" :value="cat" /></datalist>
          </UiField>
          <UiField v-slot="{ id }" label="Gasto em dinheiro" optional>
            <UiNumber :id="id" v-model="f.amount" nullable :prefix="CURRENCIES[c.base.value].symbol" :min="0" />
          </UiField>
          <UiField v-slot="{ id }" label="Referência de renda" class="span-2">
            <select :id="id" v-model="f.incomeSourceId" class="select"><option v-for="o in c.incomeOptions.value" :key="o.value" :value="o.value">{{ o.label }}</option></select>
          </UiField>
          <UiField v-slot="{ id }" label="Observações" optional class="span-2"><textarea :id="id" v-model="f.notes" class="textarea" rows="2" /></UiField>
        </div>
        <p v-if="error" class="field-error" role="alert">{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="save"><UiIcon name="book" :size="18" /> Registrar no diário</button>
      </section>

      <section class="stack sticky" aria-live="polite">
        <div class="panel">
          <template v-if="hours > 0">
            <span class="small muted">{{ f.desired ? 'Você vai dedicar' : 'Esse compromisso consome' }}</span>
            <p class="hero-number">{{ formatHours(hours) }}</p>
            <span class="small muted">do seu tempo livre</span>
            <hr class="divider" style="margin: var(--s-4) 0">
            <dl class="kv">
              <div><dt>Valor econômico do tempo ({{ val.effectiveMethod === 'custom' ? 'personalizado' : 'hora de trabalho' }})</dt><dd>{{ c.money(val.value) }}</dd></div>
              <div v-if="val.effectiveMethod === 'custom'"><dt>Pelo valor da hora de trabalho</dt><dd>{{ c.money(workVal.value) }}</dd></div>
              <div><dt>% do tempo livre da semana</dt><dd>{{ pctWeek != null ? formatPercent(pctWeek) : '—' }}</dd></div>
              <div><dt>Equivale a</dt><dd>{{ workdays != null ? `${formatNumber(workdays, 2)} jornada(s) de trabalho` : '—' }}</dd></div>
              <div v-if="extraCost && extraCost.computable"><dt>Gasto em dinheiro, em trabalho</dt><dd>{{ formatHours(extraCost.workHours) }}</dd></div>
              <div v-if="extraCost && extraCost.computable"><dt>Tempo de vida total</dt><dd>{{ formatHours(hours + extraCost.workHours) }}</dd></div>
            </dl>
            <p v-if="!f.desired && pctWeek != null && pctWeek >= 25" class="small" style="margin-top: var(--s-3)">Isso ocupa {{ formatPercent(pctWeek, 0) }} de todo o seu tempo livre da semana. Vale a pena?</p>
          </template>
          <UiEmpty v-else icon="sun" title="Informe a duração" />
        </div>

        <div class="panel">
          <h3 style="font-size: var(--fs-md)">Este mês, no diário</h3>
          <dl class="kv" style="margin-top: var(--s-2)">
            <div><dt>Tempo em obrigações</dt><dd>{{ formatHours(month.obligation) }}</dd></div>
            <div><dt>Tempo em atividades desejadas</dt><dd>{{ formatHours(month.desired) }}</dd></div>
            <div><dt>Tempo livre estimado no mês</dt><dd>{{ formatHours(monthlyFree) }}</dd></div>
            <div><dt>Comprometido por obrigações</dt><dd>{{ monthlyFree > 0 ? formatPercent((month.obligation / monthlyFree) * 100) : '—' }}</dd></div>
            <div><dt>Valor econômico do tempo registrado</dt><dd>{{ c.money(month.value) }}</dd></div>
          </dl>
        </div>

        <details class="assumptions">
          <summary>Premissas</summary>
          <ul>
            <li>Tempo livre semanal = 168 h − sono − trabalho − deslocamento − obrigações recorrentes = {{ formatHours(c.budget.value.free) }}. Ajuste em <NuxtLink to="/vida">Vida</NuxtLink>.</li>
            <li>Jornada de referência: {{ formatHours(ref0.hoursPerWorkDay) }} ({{ ref0.label }}).</li>
            <li>Valor econômico = horas × valor da hora escolhido. Não é dinheiro gasto.</li>
          </ul>
        </details>
      </section>
    </div>

    <section v-if="recent.length" class="panel">
      <div class="panel-head"><h2>Atividades registradas</h2><NuxtLink to="/diario" class="small">Ver diário</NuxtLink></div>
      <div class="list">
        <NuxtLink v-for="x in recent" :key="x.entry.id" :to="{ path: '/diario', query: { editar: x.entry.id } }" class="list-item" style="text-decoration: none">
          <span class="list-main">
            <span class="list-title">{{ x.entry.name }}</span>
            <span class="list-meta">{{ formatDate(x.entry.date) }} · <span v-if="x.entry.desired === false" class="badge badge-warn">obrigação</span><span v-else-if="x.entry.desired" class="badge badge-good">desejada</span></span>
          </span>
          <span class="list-side"><strong>{{ formatHours(x.cost.durationHours) }}</strong><span class="xs subtle">{{ c.money(x.cost.opportunityValue) }}</span></span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
