<script setup lang="ts">
import { CURRENCIES, CURRENCY_CODES, formatHours, formatNumber, humanizeHours, newCommuteScenario, type CommuteMode, type CommuteScenario } from '#core'

useHead({ title: 'Custo do deslocamento · Custo da Vida' })
const c = useCalc()
const { state } = c
const { show } = useToast()

const scenarios = computed(() => state.value.commute.scenarios)
const selectedId = ref<string | null>(state.value.commute.activeId ?? scenarios.value[0]?.id ?? null)
const current = computed(() => scenarios.value.find((s) => s.id === selectedId.value) ?? null)

const PRESETS: { name: string; partial: Partial<CommuteScenario> }[] = [
  { name: 'Presencial', partial: {} },
  { name: 'Híbrido', partial: { daysPerWeek: 3 } },
  { name: 'Remoto', partial: { mode: 'remote', minutesToWork: 0, minutesFromWork: 0, daysPerWeek: 0, distanceKmRoundTrip: 0 } },
]
function addScenario(preset = PRESETS[0]!) {
  const s = newCommuteScenario(c.base.value, { name: preset.name, ...preset.partial })
  state.value.commute.scenarios.push(s)
  if (!state.value.commute.activeId) state.value.commute.activeId = s.id
  selectedId.value = s.id
}
function removeScenario(id: string) {
  const s = scenarios.value.find((x) => x.id === id)
  if (!s || !confirm(`Excluir o cenário "${s.name}"?`)) return
  state.value.commute.scenarios = scenarios.value.filter((x) => x.id !== id)
  if (state.value.commute.activeId === id) state.value.commute.activeId = state.value.commute.scenarios[0]?.id ?? null
  selectedId.value = state.value.commute.scenarios[0]?.id ?? null
  show('Cenário excluído.', 'info')
}

const MODES: { value: CommuteMode; label: string }[] = [
  { value: 'car', label: 'Carro' },
  { value: 'motorcycle', label: 'Moto' },
  { value: 'bus', label: 'Ônibus' },
  { value: 'subway', label: 'Metrô/trem' },
  { value: 'bike', label: 'Bicicleta' },
  { value: 'walk', label: 'A pé' },
  { value: 'mixed', label: 'Misto' },
  { value: 'remote', label: 'Remoto' },
  { value: 'other', label: 'Outro' },
]
const usesFuel = computed(() => current.value && ['car', 'motorcycle', 'mixed', 'other'].includes(current.value.mode))
const usesTransit = computed(() => current.value && ['bus', 'subway', 'mixed', 'other'].includes(current.value.mode))

const ref0 = computed(() => c.defaultRef.value)
const hourValue = computed(() => c.freeRate(ref0.value).rate)
const metrics = computed(() => (current.value ? c.commuteFor(current.value, ref0.value, hourValue.value) : null))
const table = computed(() => scenarios.value.map((s) => ({ s, m: c.commuteFor(s, ref0.value, hourValue.value) })))
const sym = computed(() => (current.value ? CURRENCIES[current.value.currency].symbol : ''))
</script>

<template>
  <div class="page">
    <UiPageHeader back="/calcular" eyebrow="Calculadora" title="O custo de ir e voltar" description="O deslocamento custa duas vezes: o dinheiro que você gasta e o tempo que você não recupera. Mostramos os dois separadamente — sem contar nada em dobro." />

    <section class="panel stack">
      <div class="panel-head" style="margin-bottom: 0">
        <h2>Cenários</h2>
        <div class="row">
          <button v-for="p in PRESETS" :key="p.name" type="button" class="btn btn-secondary btn-sm" @click="addScenario(p)"><UiIcon name="plus" :size="16" /> {{ p.name }}</button>
        </div>
      </div>
      <div v-if="scenarios.length" class="segmented full" role="tablist" aria-label="Cenários">
        <button v-for="s in scenarios" :key="s.id" type="button" role="tab" :aria-selected="s.id === selectedId" :aria-pressed="s.id === selectedId" @click="selectedId = s.id">
          {{ s.name || 'Sem nome' }}<span v-if="s.id === state.commute.activeId" aria-label="(dia a dia)"> ●</span>
        </button>
      </div>
      <UiEmpty v-else icon="car" title="Nenhum cenário" text="Crie um cenário presencial, híbrido ou remoto para comparar tempo e dinheiro." />
    </section>

    <div v-if="current && metrics" class="layout-split">
      <section class="panel stack" aria-labelledby="cfg-title">
        <div class="row-between">
          <h2 id="cfg-title">Configurar “{{ current.name }}”</h2>
          <button type="button" class="btn btn-danger-ghost btn-sm" @click="removeScenario(current.id)"><UiIcon name="trash" :size="16" /> Excluir</button>
        </div>
        <label class="check">
          <input type="radio" name="active" :checked="state.commute.activeId === current.id" @change="state.commute.activeId = current.id">
          Este é o meu deslocamento atual (usado na distribuição do tempo e no painel)
        </label>
        <div class="form-grid">
          <UiField v-slot="{ id }" label="Nome do cenário"><input :id="id" v-model="current.name" class="input"></UiField>
          <UiField v-slot="{ id }" label="Meio de transporte">
            <select :id="id" v-model="current.mode" class="select"><option v-for="m in MODES" :key="m.value" :value="m.value">{{ m.label }}</option></select>
          </UiField>
          <UiField v-slot="{ id }" label="Tempo de ida"><UiNumber :id="id" v-model="current.minutesToWork" suffix="min" integer :min="0" :max="600" /></UiField>
          <UiField v-slot="{ id }" label="Tempo de volta"><UiNumber :id="id" v-model="current.minutesFromWork" suffix="min" integer :min="0" :max="600" /></UiField>
          <UiField v-slot="{ id }" label="Dias de deslocamento por semana"><UiNumber :id="id" v-model="current.daysPerWeek" suffix="dias" :min="0" :max="7" :decimals="1" /></UiField>
          <UiField v-slot="{ id }" label="Moeda dos custos">
            <select :id="id" v-model="current.currency" class="select"><option v-for="cc in CURRENCY_CODES" :key="cc" :value="cc">{{ cc }}</option></select>
          </UiField>
        </div>

        <fieldset v-if="usesFuel" class="group">
          <legend>Combustível</legend>
          <UiSegmented v-model="current.fuelMethod" label="Como calcular o combustível" :options="[{ value: 'distance', label: 'Pela distância' }, { value: 'monthly', label: 'Gasto mensal' }]" full />
          <div v-if="current.fuelMethod === 'distance'" class="grid-3">
            <UiField v-slot="{ id }" label="Ida + volta"><UiNumber :id="id" v-model="current.distanceKmRoundTrip" suffix="km" :min="0" :decimals="1" /></UiField>
            <UiField v-slot="{ id }" label="Consumo"><UiNumber :id="id" v-model="current.kmPerLiter" suffix="km/l" :min="0" :decimals="1" /></UiField>
            <UiField v-slot="{ id }" label="Preço do litro"><UiNumber :id="id" v-model="current.fuelPricePerLiter" :prefix="sym" :min="0" /></UiField>
          </div>
          <UiField v-else v-slot="{ id }" label="Gasto mensal com combustível (só do trajeto)"><UiNumber :id="id" v-model="current.fuelMonthly" :prefix="sym" :min="0" /></UiField>
        </fieldset>

        <fieldset class="group">
          <legend>Outros custos</legend>
          <div class="form-grid">
            <UiField v-if="usesTransit" v-slot="{ id }" label="Transporte público por dia" hint="Ida + volta, já descontado o vale-transporte recebido."><UiNumber :id="id" v-model="current.publicTransportPerDay" :prefix="sym" :min="0" /></UiField>
            <UiField v-slot="{ id }" label="Estacionamento por dia"><UiNumber :id="id" v-model="current.parkingPerDay" :prefix="sym" :min="0" /></UiField>
            <UiField v-slot="{ id }" label="Pedágios por dia"><UiNumber :id="id" v-model="current.tollsPerDay" :prefix="sym" :min="0" /></UiField>
            <UiField v-slot="{ id }" label="Outros custos mensais" hint="Manutenção extra, aplicativo, lanche no caminho…"><UiNumber :id="id" v-model="current.otherMonthly" :prefix="sym" :min="0" /></UiField>
          </div>
        </fieldset>
      </section>

      <section class="stack sticky" aria-live="polite">
        <div class="panel">
          <span class="eyebrow">Tempo</span>
          <p class="big-number" style="margin-top: 4px">{{ formatHours(metrics.hoursPerMonth) }}<span class="per">/mês</span></p>
          <dl class="kv" style="margin-top: var(--s-3)">
            <div><dt>Por dia de deslocamento</dt><dd>{{ formatHours(metrics.hoursPerDay) }}</dd></div>
            <div><dt>Por semana</dt><dd>{{ formatHours(metrics.hoursPerWeek) }}</dd></div>
            <div><dt>Por ano</dt><dd>{{ formatHours(metrics.hoursPerYear) }} · {{ formatNumber(metrics.hoursPerYear / 24, 1) }} dias inteiros</dd></div>
            <div><dt>Até a aposentadoria ({{ formatNumber(c.yearsToRetirement.value, 0) }} anos)</dt><dd>{{ humanizeHours(metrics.hoursCareer) }}</dd></div>
          </dl>
        </div>
        <div class="panel">
          <span class="eyebrow">Dinheiro gasto (custo direto)</span>
          <p class="big-number" style="margin-top: 4px">{{ c.money(metrics.directMonthly) }}<span class="per">/mês</span></p>
          <dl class="kv" style="margin-top: var(--s-3)">
            <div><dt>Por dia de deslocamento</dt><dd>{{ c.money(metrics.directPerDay) }}<span v-if="metrics.fuelPerDay > 0" class="subtle"> ({{ c.money(metrics.fuelPerDay) }} combustível)</span></dd></div>
            <div><dt>Por ano</dt><dd>{{ c.money(metrics.directAnnual) }}</dd></div>
            <div v-if="ref0.hourlyNet > 0"><dt>Em horas de trabalho por mês</dt><dd>{{ formatHours(metrics.directMonthly / ref0.hourlyNet) }}</dd></div>
          </dl>
        </div>
        <div class="panel">
          <span class="eyebrow">Custo de oportunidade do tempo</span>
          <p class="big-number" style="margin-top: 4px">{{ c.money(metrics.opportunityMonthly) }}<span class="per">/mês</span></p>
          <p class="small muted" style="margin-top: 4px">{{ formatHours(metrics.hoursPerMonth) }} × {{ c.money(hourValue) }}/h ({{ state.profile.freeTimeMethod === 'custom' && state.profile.freeHourValue != null ? 'valor do tempo livre' : 'hora de trabalho líquida' }}). Não é dinheiro gasto — é o valor do tempo que o trajeto ocupa.</p>
          <dl class="kv" style="margin-top: var(--s-3)"><div><dt>Por ano</dt><dd>{{ c.money(metrics.opportunityAnnual) }}</dd></div></dl>
        </div>
        <div v-if="ref0.hourlyNet > 0" class="panel">
          <span class="eyebrow">Valor real da sua hora</span>
          <p class="big-number" style="margin-top: 4px">{{ c.money(metrics.effectiveHourly) }}<span class="per">/h</span></p>
          <p class="small muted" style="margin-top: 4px">Descontando o gasto com deslocamento e somando o tempo de trajeto às horas de trabalho, sua hora líquida cai de {{ c.money(ref0.hourlyNet) }} para {{ c.money(metrics.effectiveHourly) }} ({{ formatNumber((1 - metrics.effectiveHourly / ref0.hourlyNet) * 100, 0) }}% a menos).</p>
        </div>
      </section>
    </div>

    <section v-if="table.length > 1" class="panel">
      <div class="panel-head"><h2>Comparar cenários</h2><span class="xs subtle">por mês</span></div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Cenário</th><th class="r">Tempo</th><th class="r">Gasto direto</th><th class="r">Custo de oportunidade</th><th class="r">Hora real</th><th class="r">Tempo/ano</th></tr></thead>
          <tbody>
            <tr v-for="r in table" :key="r.s.id" :class="{ 'is-active': r.s.id === selectedId }">
              <td>{{ r.s.name }}</td>
              <td class="r">{{ formatHours(r.m.hoursPerMonth) }}</td>
              <td class="r">{{ c.money(r.m.directMonthly) }}</td>
              <td class="r">{{ c.money(r.m.opportunityMonthly) }}</td>
              <td class="r">{{ ref0.hourlyNet > 0 ? c.money(r.m.effectiveHourly) : '—' }}</td>
              <td class="r">{{ formatNumber(r.m.hoursPerYear / 24, 1) }} dias</td>
            </tr>
          </tbody>
        </table>
      </div>
      <details class="assumptions" style="margin-top: var(--s-4)">
        <summary>Premissas</summary>
        <ul>
          <li>Dias de deslocamento por ano = dias/semana × 52,18 × fração de dias efetivamente trabalhados ({{ formatNumber(ref0.workedFraction * 100, 0) }}%, por férias e feriados da renda de referência).</li>
          <li>Mês = ano ÷ 12 (média), nunca 4 semanas.</li>
          <li>Custo direto e custo de oportunidade são grandezas diferentes e não devem ser somadas como se fossem o mesmo dinheiro.</li>
          <li>Hora real = (renda líquida anual − gasto anual com deslocamento) ÷ (horas de trabalho + horas de deslocamento).</li>
        </ul>
      </details>
    </section>
  </div>
</template>

<style scoped>
.group { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-4); }
.group legend { font-weight: 700; margin-bottom: var(--s-3); padding: 0; }
.per { font-size: var(--fs-md); font-weight: 500; color: var(--text-2); margin-left: 4px; letter-spacing: 0; }
</style>
