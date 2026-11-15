<script setup lang="ts">
import {
  CURRENCIES,
  CURRENCY_CODES,
  LIFE_EXPECTANCY,
  TIME_UNITS,
  completedYears,
  formatHours,
  formatMoney,
  formatNumber,
  incomeMetrics,
  newIncome,
  suggestedLifeExpectancy,
  todayISO,
  type CurrencyCode,
  type IncomeSource,
} from '#core'

useHead({ title: 'Boas-vindas · Custo da Vida' })
const { state, loadDemo, readBackupFile, replaceState } = useApp()
const { show } = useToast()

const step = ref(0)
const TOTAL = 4

// Rascunho local; só grava no estado ao concluir.
const p = reactive({ ...state.value.profile })
const useBirth = ref(!!p.birthDate)
const income = reactive<IncomeSource>(state.value.incomes[0] ? { ...state.value.incomes[0] } : newIncome(p.currency, { name: 'Trabalho principal' }))
const netKnown = ref(income.netAmount != null)
const errors = reactive<Record<string, string | null>>({})

const suggested = computed(() => suggestedLifeExpectancy(p.country))
const suggestedSource = computed(() => (LIFE_EXPECTANCY[p.country] ?? LIFE_EXPECTANCY.OTHER!).source)
watch(() => p.country, (c, old) => {
  if (p.lifeExpectancy === suggestedLifeExpectancy(old)) p.lifeExpectancy = suggestedLifeExpectancy(c)
  if (c === 'BR' && p.currency !== 'BRL' && old !== 'BR') p.currency = 'BRL'
})
watch(() => p.currency, (c) => (income.currency = c))

const age = computed(() => (useBirth.value && p.birthDate ? completedYears(p.birthDate) : p.age))
const metrics = computed(() => incomeMetrics({ ...income, netAmount: netKnown.value ? income.netAmount : null }))

function validate(s: number) {
  Object.keys(errors).forEach((k) => (errors[k] = null))
  if (s === 1) {
    if (useBirth.value) {
      if (!p.birthDate || completedYears(p.birthDate) == null) errors.birth = 'Informe uma data de nascimento válida.'
    } else if (!(p.age >= 0 && p.age <= 120)) errors.age = 'Informe uma idade entre 0 e 120.'
  }
  if (s === 2) {
    if (!(p.lifeExpectancy > 0 && p.lifeExpectancy <= 130)) errors.life = 'Informe uma expectativa entre 1 e 130 anos.'
    else if ((age.value ?? 0) >= p.lifeExpectancy) errors.life = 'A expectativa deve ser maior que a sua idade atual.'
  }
  if (s === 3) {
    if (!(income.amount > 0)) errors.amount = 'Informe quanto você recebe (ou pule esta etapa).'
    if (income.workDays.length === 0) errors.days = 'Selecione ao menos um dia.'
    if (metrics.value.hoursPerDay <= 0) errors.hours = 'O horário precisa resultar em horas de trabalho.'
    if (netKnown.value && income.netAmount != null && income.netAmount > income.amount) errors.net = 'O líquido não pode ser maior que o bruto.'
  }
  return Object.values(errors).every((v) => !v)
}

function next() {
  if (!validate(step.value)) return
  step.value = Math.min(TOTAL, step.value + 1)
  nextTick(() => document.getElementById('conteudo')?.focus())
}
function back() {
  step.value = Math.max(0, step.value - 1)
}

function finish(skipIncome = false) {
  const profile = { ...p, birthDate: useBirth.value ? p.birthDate : null }
  if (useBirth.value && p.birthDate) profile.age = completedYears(p.birthDate) ?? p.age
  const incomes = skipIncome
    ? state.value.incomes
    : [{ ...income, netAmount: netKnown.value ? income.netAmount : null, name: income.name || 'Trabalho principal' }, ...state.value.incomes.filter((i) => i.id !== income.id)]
  state.value = {
    ...state.value,
    profile,
    incomes,
    retirement: { ...state.value.retirement, currency: p.currency, desiredMonthlyIncome: state.value.retirement.desiredMonthlyIncome || (skipIncome ? 0 : Math.round(metrics.value.perMonth.net)) },
    meta: { ...state.value.meta, onboarded: true, demo: false },
  }
  navigateTo('/')
}

function skipIncomeStep() {
  step.value = 4
  skipped.value = true
}
const skipped = ref(false)

function startDemo() {
  loadDemo()
  show('Dados de exemplo carregados. Eles aparecem marcados como exemplo.', 'info')
  navigateTo('/')
}

const fileInput = ref<HTMLInputElement | null>(null)
async function onImport(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const r = await readBackupFile(file)
  if (!r.ok) {
    show(`Backup inválido: ${r.errors[0]}`, 'bad')
    return
  }
  replaceState({ ...r.state, meta: { ...r.state.meta, onboarded: true } })
  show('Backup importado com sucesso.')
  navigateTo('/')
}

const phoneHours = computed(() => (metrics.value.hourly.net > 0 ? 7000 / metrics.value.hourly.net : 0))
const money = (v: number, c: CurrencyCode = p.currency) => formatMoney(v, c)
const maxBirth = todayISO()
</script>

<template>
  <div class="onb">
    <header class="onb-top">
      <AppLogo />
      <span v-if="step > 0 && step < TOTAL" class="xs subtle num">Etapa {{ step }} de {{ TOTAL - 1 }}</span>
    </header>
    <div v-if="step > 0 && step < TOTAL" class="steps" aria-hidden="true"><span v-for="i in TOTAL - 1" :key="i" :class="{ on: i <= step }" /></div>

    <!-- 0. Boas-vindas -->
    <section v-if="step === 0" class="onb-body fade-in">
      <span class="eyebrow">Tempo</span>
      <h1 class="headline">Quanto da sua vida custa cada escolha?</h1>
      <p class="lead muted">Seu dinheiro tem um valor. Seu tempo também. Descubra quanto você está trocando por cada coisa — em horas de trabalho e em tempo de vida.</p>

      <div class="example panel">
        <span class="eyebrow" style="color: var(--text-3)">Exemplo de uma compra</span>
        <span class="hero-number">R$ 7.000,00</span>
        <p class="muted small">Ganhando R$ 6.600 líquidos por mês, de segunda a sexta, das 7h às 17h, um celular desse preço custa cerca de <strong class="num" style="color: var(--text)">230 horas</strong> da sua vida trabalhando — mais de um mês inteiro de expediente.</p>
      </div>

      <div class="stack-sm">
        <button type="button" class="btn btn-primary btn-block" @click="next">Começar — leva 2 minutos</button>
        <button type="button" class="btn btn-secondary btn-block" @click="startDemo">Explorar com dados de exemplo</button>
        <button type="button" class="btn btn-ghost btn-block" @click="fileInput?.click()"><UiIcon name="upload" :size="18" /> Importar um backup</button>
        <input ref="fileInput" type="file" accept="application/json,.json" class="sr-only" tabindex="-1" @change="onImport">
      </div>
      <UiNotice tone="info">
        <p><strong>Seus dados ficam só neste dispositivo.</strong> Nada é enviado para servidores: tudo é salvo no seu navegador e você pode exportar um backup quando quiser.</p>
      </UiNotice>
    </section>

    <!-- 1. Você -->
    <section v-else-if="step === 1" class="onb-body fade-in">
      <h1>Sobre você</h1>
      <p class="muted">Usamos isso para estimar quanto tempo de vida você tem pela frente.</p>
      <div class="stack">
        <UiField v-slot="{ id }" label="Como podemos te chamar?" optional>
          <input :id="id" v-model.trim="p.name" class="input" autocomplete="given-name" maxlength="60">
        </UiField>
        <UiSegmented v-model="useBirth" label="Forma de informar a idade" :options="[{ value: false, label: 'Informar idade' }, { value: true, label: 'Data de nascimento' }]" full />
        <UiField v-if="useBirth" v-slot="{ id, describedBy }" label="Data de nascimento" :error="errors.birth" hint="A idade é recalculada automaticamente a cada aniversário.">
          <input :id="id" v-model="p.birthDate" class="input" type="date" :max="maxBirth" :aria-describedby="describedBy">
        </UiField>
        <UiField v-else v-slot="{ id, describedBy, invalid }" label="Idade atual" :error="errors.age">
          <UiNumber :id="id" v-model="p.age" suffix="anos" integer :min="0" :max="120" :described-by="describedBy" :invalid="invalid" />
        </UiField>
        <div class="form-grid">
          <UiField v-slot="{ id }" label="País">
            <select :id="id" v-model="p.country" class="select">
              <option v-for="(c, k) in LIFE_EXPECTANCY" :key="k" :value="k">{{ c.label }}</option>
            </select>
          </UiField>
          <UiField v-slot="{ id }" label="Moeda principal">
            <select :id="id" v-model="p.currency" class="select">
              <option v-for="c in CURRENCY_CODES" :key="c" :value="c">{{ CURRENCIES[c].label }} ({{ c }})</option>
            </select>
          </UiField>
        </div>
      </div>
    </section>

    <!-- 2. Expectativa -->
    <section v-else-if="step === 2" class="onb-body fade-in">
      <h1>Seu horizonte de tempo</h1>
      <p class="muted">Quantos anos você espera viver? Ninguém sabe — é uma hipótese para planejar, e você pode mudá-la quando quiser.</p>
      <UiField v-slot="{ id, describedBy, invalid }" label="Expectativa de vida" :error="errors.life">
        <UiNumber :id="id" v-model="p.lifeExpectancy" suffix="anos" :decimals="1" :min="1" :max="130" :described-by="describedBy" :invalid="invalid" />
      </UiField>
      <UiNotice tone="info">
        <p>Sugestão: <strong class="num">{{ formatNumber(suggested, 1) }} anos</strong> — expectativa de vida ao nascer para homens ({{ suggestedSource }}). É uma média estatística, <strong>não uma previsão individual</strong>; quem já chegou à vida adulta costuma ter expectativa um pouco maior.</p>
        <button v-if="p.lifeExpectancy !== suggested" type="button" class="btn btn-sm btn-secondary" style="align-self: flex-start" @click="p.lifeExpectancy = suggested">Usar sugestão</button>
      </UiNotice>
      <UiField label="Unidade de tempo preferida">
        <UiSegmented v-model="p.timeUnit" label="Unidade de tempo preferida" :options="TIME_UNITS" full />
      </UiField>
      <div v-if="age != null && p.lifeExpectancy > age" class="panel-flat">
        <p class="small muted">Com {{ age }} anos e expectativa de {{ formatNumber(p.lifeExpectancy, 1) }}, restariam cerca de</p>
        <p class="big-number">{{ formatNumber(p.lifeExpectancy - age, 1) }} anos</p>
        <p class="small subtle num">≈ {{ formatNumber((p.lifeExpectancy - age) * 52.1775, 0) }} semanas · {{ formatNumber((p.lifeExpectancy - age) * 365.2425, 0) }} dias</p>
      </div>
    </section>

    <!-- 3. Renda -->
    <section v-else-if="step === 3" class="onb-body fade-in">
      <h1>Sua renda principal</h1>
      <p class="muted">Com ela calculamos quanto vale uma hora do seu trabalho. Você pode cadastrar outras fontes de renda depois.</p>
      <div class="stack">
        <UiField v-slot="{ id }" label="Atividade">
          <input :id="id" v-model.trim="income.name" class="input" placeholder="Ex.: Programador, Marcenaria" maxlength="60">
        </UiField>
        <UiField v-slot="{ id, describedBy, invalid }" label="Quanto você recebe por mês (bruto)" :error="errors.amount">
          <UiNumber :id="id" v-model="income.amount" :prefix="CURRENCIES[p.currency].symbol" :min="0" :described-by="describedBy" :invalid="invalid" />
        </UiField>
        <label class="check"><input v-model="netKnown" type="checkbox"> Sei quanto recebo líquido (após descontos)</label>
        <UiField v-if="netKnown" v-slot="{ id, describedBy, invalid }" label="Valor líquido por mês" :error="errors.net">
          <UiNumber :id="id" v-model="income.netAmount" nullable :prefix="CURRENCIES[p.currency].symbol" :min="0" :described-by="describedBy" :invalid="invalid" />
        </UiField>
        <UiField label="Dias trabalhados" :error="errors.days">
          <UiWeekdays v-model="income.workDays" />
        </UiField>
        <div class="grid-3">
          <UiField v-slot="{ id }" label="Início"><input :id="id" v-model="income.startTime" class="input" type="time"></UiField>
          <UiField v-slot="{ id }" label="Término"><input :id="id" v-model="income.endTime" class="input" type="time"></UiField>
          <UiField v-slot="{ id }" label="Intervalo"><UiNumber :id="id" v-model="income.breakMinutes" suffix="min" integer :min="0" :max="600" /></UiField>
        </div>
        <p v-if="errors.hours" class="field-error">{{ errors.hours }}</p>
        <p class="small muted num">{{ formatHours(metrics.hoursPerDay) }} por dia · {{ formatHours(metrics.typicalWeeklyHours) }} por semana</p>
      </div>
    </section>

    <!-- 4. Resultado -->
    <section v-else class="onb-body fade-in">
      <template v-if="!skipped && metrics.hourly.net > 0">
        <span class="eyebrow">Pronto{{ p.name ? `, ${p.name}` : '' }}</span>
        <h1>Uma hora do seu trabalho vale</h1>
        <p class="hero-number" style="color: var(--brand)">{{ money(metrics.hourly.net) }}</p>
        <p class="muted">{{ netKnown ? 'Valor líquido' : 'Estimativa sem descontos (informe o líquido em Calcular → Valor da hora)' }} · {{ formatHours(metrics.annualHours / 12) }} de trabalho por mês, em média (um mês tem ≈ 4,35 semanas, não 4).</p>
        <div class="panel-flat">
          <p class="small muted">Um celular de {{ money(7000, 'BRL') }} custaria</p>
          <p class="big-number">{{ p.currency === 'BRL' ? formatHours(phoneHours) : '—' }}</p>
          <p class="small subtle">da sua vida trabalhando.</p>
        </div>
      </template>
      <template v-else>
        <h1>Tudo pronto</h1>
        <p class="muted">Sem renda cadastrada ainda não conseguimos converter dinheiro em tempo. Cadastre em <strong>Calcular → Valor da hora</strong> quando quiser.</p>
      </template>
      <p class="reflect">“Estou trocando meu tempo de vida por coisas que realmente valem a pena?”</p>
      <button type="button" class="btn btn-primary btn-block" @click="finish(skipped)">Ir para o meu painel</button>
    </section>

    <footer v-if="step > 0 && step < TOTAL" class="onb-foot">
      <button type="button" class="btn btn-ghost" @click="back">Voltar</button>
      <div class="row">
        <button v-if="step === 3" type="button" class="btn btn-ghost" @click="skipIncomeStep">Pular</button>
        <button type="button" class="btn btn-primary" @click="next">{{ step === 3 ? 'Calcular' : 'Continuar' }}</button>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.onb { min-height: 100dvh; max-width: 560px; margin: 0 auto; padding: var(--s-4) var(--s-4) 0; display: flex; flex-direction: column; }
.onb-top { display: flex; align-items: center; justify-content: space-between; min-height: 48px; }
.steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: var(--s-2) 0 var(--s-4); }
.steps span { height: 4px; border-radius: 4px; background: var(--surface-3); transition: background 0.2s; }
.steps span.on { background: var(--brand); }
.onb-body { flex: 1; display: flex; flex-direction: column; gap: var(--s-5); padding: var(--s-4) 0 var(--s-8); }
.headline { font-size: clamp(2rem, 8vw, 2.75rem); letter-spacing: -0.03em; line-height: 1.08; }
.lead { font-size: var(--fs-lg); line-height: 1.5; }
.example { display: flex; flex-direction: column; gap: var(--s-2); }
.reflect { font-size: var(--fs-lg); font-weight: 600; font-style: italic; color: var(--text-2); border-left: 3px solid var(--brand); padding-left: var(--s-4); }
.onb-foot { position: sticky; bottom: 0; display: flex; justify-content: space-between; align-items: center; gap: var(--s-2); padding: var(--s-3) 0 calc(var(--s-3) + env(safe-area-inset-bottom)); background: var(--bg); border-top: 1px solid var(--border); }
</style>
