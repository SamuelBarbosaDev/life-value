<script setup lang="ts">
import {
  CURRENCIES,
  CURRENCY_CODES,
  LIFE_EXPECTANCY,
  TIME_UNITS,
  formatDate,
  formatNumber,
  nowISO,
  rateInBase,
  ratesFromCoinGecko,
  setRateFromBase,
  suggestedLifeExpectancy,
  todayISO,
  type AppState,
  type RatedCurrency,
} from '#core'

useHead({ title: 'Ajustes · Custo da Vida' })
const { state, storageKind, downloadBackup, readBackupFile, replaceState, deleteAll, restoreDefaults, loadDemo } = useApp()
const c = useCalc()
const { show } = useToast()
const { theme, set: setTheme } = useTheme()
const p = computed(() => state.value.profile)

// ---- Perfil ----
const useBirth = computed({
  get: () => p.value.birthDate != null,
  set: (v: boolean) => (state.value.profile.birthDate = v ? (p.value.birthDate ?? `${new Date().getFullYear() - Math.round(p.value.age)}-01-01`) : null),
})
const suggested = computed(() => suggestedLifeExpectancy(p.value.country))

// ---- Moedas ----
const others = computed(() => (['USD', 'EUR', 'BTC', 'BRL'] as RatedCurrency[]).filter((x) => x !== p.value.currency && !(p.value.currency === 'SATS' && x === 'BTC')))
function rateOf(code: RatedCurrency) {
  return rateInBase(code, p.value.currency, state.value.currency.perUSD)
}
function setRate(code: RatedCurrency, v: number | null) {
  if (v == null || !(v > 0)) return
  state.value.currency = { perUSD: setRateFromBase(code, p.value.currency, v, state.value.currency.perUSD), updatedAt: nowISO(), source: 'manual' }
}
const fetching = ref(false)
async function fetchRates() {
  fetching.value = true
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 8000)
    const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,brl,eur', { signal: ctrl.signal })
    clearTimeout(t)
    const rates = ratesFromCoinGecko(await res.json())
    if (!rates) throw new Error('resposta inesperada')
    state.value.currency = { perUSD: rates, updatedAt: nowISO(), source: 'coingecko' }
    show('Cotações atualizadas.')
  } catch {
    show('Não foi possível buscar as cotações agora. As taxas atuais continuam valendo.', 'bad')
  } finally {
    fetching.value = false
  }
}
const sourceLabel = computed(() => ({ default: 'valores ilustrativos iniciais — atualize', manual: 'informadas manualmente', coingecko: 'CoinGecko' })[state.value.currency.source])

// ---- Dados ----
const pending = ref<{ state: AppState; warnings: string[]; name: string } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const r = await readBackupFile(file)
  if (!r.ok) {
    show(`Backup inválido: ${r.errors.join('; ')}`, 'bad', undefined, 7000)
    return
  }
  pending.value = { state: r.state, warnings: r.warnings, name: file.name }
}
function confirmImport() {
  if (!pending.value) return
  replaceState({ ...pending.value.state, meta: { ...pending.value.state.meta, onboarded: true } })
  pending.value = null
  show('Dados importados.')
}
function exportNow() {
  downloadBackup()
  show('Backup exportado.')
}
const confirmDelete = ref(false)
const deleteText = ref('')
async function doDelete() {
  await deleteAll()
  confirmDelete.value = false
  deleteText.value = ''
  show('Todos os dados locais foram excluídos.', 'info')
  await navigateTo('/boas-vindas')
}
function doRestore() {
  if (!confirm('Restaurar as configurações padrão? Perfil (exceto nome, idade, país e moeda), premissas de vida, aposentadoria e cotações voltam ao padrão. Renda, diário e cenários são mantidos.')) return
  restoreDefaults()
  show('Configurações padrão restauradas.')
}
function doDemo() {
  if (!confirm('Substituir seus dados pelos dados de exemplo? Exporte um backup antes se quiser guardá-los.')) return
  loadDemo()
  show('Dados de exemplo carregados.', 'info')
  navigateTo('/')
}
const storageLabel = computed(() => ({ indexeddb: 'IndexedDB do navegador', localstorage: 'localStorage do navegador', memory: 'memória (não persistente — exporte um backup!)' })[storageKind.value ?? 'memory'])
const daysSinceBackup = computed(() => {
  const b = state.value.meta.lastBackupAt
  if (!b) return null
  return Math.floor((Date.now() - new Date(b).getTime()) / 86_400_000)
})
const maxDate = todayISO()
</script>

<template>
  <div class="page">
    <UiPageHeader eyebrow="Ajustes" title="Perfil, premissas e dados" />

    <section class="panel stack" aria-labelledby="pf">
      <h2 id="pf">Perfil</h2>
      <div class="form-grid">
        <UiField v-slot="{ id }" label="Nome" class="span-2"><input :id="id" v-model.trim="state.profile.name" class="input" maxlength="60"></UiField>
        <UiField label="Idade" class="span-2">
          <UiSegmented v-model="useBirth" label="Forma de informar a idade" :options="[{ value: false, label: 'Idade' }, { value: true, label: 'Data de nascimento' }]" full />
        </UiField>
        <UiField v-if="useBirth" v-slot="{ id }" label="Data de nascimento" :hint="`Idade atual: ${formatNumber(c.age.value, 1)} anos`">
          <input :id="id" v-model="state.profile.birthDate" type="date" class="input" :max="maxDate">
        </UiField>
        <UiField v-else v-slot="{ id }" label="Idade atual"><UiNumber :id="id" v-model="state.profile.age" suffix="anos" integer :min="0" :max="120" /></UiField>
        <UiField v-slot="{ id }" label="País">
          <select :id="id" v-model="state.profile.country" class="select"><option v-for="(x, k) in LIFE_EXPECTANCY" :key="k" :value="k">{{ x.label }}</option></select>
        </UiField>
        <UiField v-slot="{ id }" label="Moeda principal" hint="Valores cadastrados em outras moedas são convertidos para exibição.">
          <select :id="id" v-model="state.profile.currency" class="select"><option v-for="cc in CURRENCY_CODES" :key="cc" :value="cc">{{ CURRENCIES[cc].label }} ({{ cc }})</option></select>
        </UiField>
        <UiField v-slot="{ id }" label="Expectativa de vida" :hint="`Hipótese estatística. Sugestão para homens: ${formatNumber(suggested, 1)} anos.`">
          <UiNumber :id="id" v-model="state.profile.lifeExpectancy" suffix="anos" :decimals="1" :min="1" :max="130" />
        </UiField>
        <UiField v-slot="{ id }" label="Idade para se aposentar"><UiNumber :id="id" v-model="state.profile.retirementAge" suffix="anos" :decimals="0" :min="0" :max="130" /></UiField>
        <UiField label="Unidade de tempo principal" class="span-2"><UiSegmented v-model="state.profile.timeUnit" label="Unidade de tempo" :options="TIME_UNITS" full /></UiField>
      </div>
    </section>

    <section class="panel stack" aria-labelledby="th">
      <h2 id="th">Aparência</h2>
      <UiSegmented :model-value="theme" label="Tema" :options="[{ value: 'system', label: 'Automático' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Escuro' }]" @update:model-value="setTheme" />
    </section>

    <section class="panel stack" aria-labelledby="cur">
      <div class="panel-head" style="margin-bottom: 0">
        <h2 id="cur">Moedas e cotações</h2>
        <span class="xs subtle">{{ sourceLabel }}{{ state.currency.updatedAt ? ` · ${formatDate(state.currency.updatedAt, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '' }}</span>
      </div>
      <UiNotice v-if="state.currency.source === 'default'" tone="warn">As cotações iniciais são apenas ilustrativas. Informe as taxas atuais ou busque automaticamente.</UiNotice>
      <div class="form-grid">
        <UiField v-for="code in others" :key="code" v-slot="{ id }" :label="`1 ${code} =`">
          <UiNumber :id="id" :model-value="rateOf(code)" :suffix="p.currency" :min="0" :decimals="code === 'BTC' ? 2 : p.currency === 'BTC' ? 8 : 4" @update:model-value="(v) => setRate(code, v)" />
        </UiField>
      </div>
      <p class="xs subtle">1 BTC = 100.000.000 sats.</p>
      <div class="row">
        <button type="button" class="btn btn-secondary" :disabled="fetching" @click="fetchRates"><UiIcon name="refresh" :size="18" /> {{ fetching ? 'Buscando…' : 'Buscar cotação atual' }}</button>
      </div>
      <p class="xs subtle">Opcional: consulta o preço público do Bitcoin na CoinGecko (api.coingecko.com) e deriva USD, EUR e BRL. Nenhum dado seu é enviado. Sem conexão, tudo continua funcionando com as taxas acima.</p>
    </section>

    <section class="panel stack" aria-labelledby="dt">
      <h2 id="dt">Seus dados</h2>
      <dl class="kv">
        <div><dt>Armazenamento</dt><dd>{{ storageLabel }}</dd></div>
        <div><dt>Último backup</dt><dd>{{ state.meta.lastBackupAt ? formatDate(state.meta.lastBackupAt) : 'nunca' }}</dd></div>
        <div><dt>Conteúdo</dt><dd>{{ state.incomes.length }} renda(s) · {{ state.entries.length }} registro(s) · {{ state.commute.scenarios.length }} cenário(s)</dd></div>
      </dl>
      <UiNotice v-if="daysSinceBackup == null || daysSinceBackup > 30" tone="warn">
        {{ daysSinceBackup == null ? 'Você ainda não exportou um backup.' : `Seu último backup tem ${daysSinceBackup} dias.` }} Os dados vivem só neste navegador: limpar os dados do site ou trocar de aparelho apaga tudo.
      </UiNotice>
      <div class="row">
        <button type="button" class="btn btn-primary" @click="exportNow"><UiIcon name="download" :size="18" /> Exportar backup (JSON)</button>
        <button type="button" class="btn btn-secondary" @click="fileInput?.click()"><UiIcon name="upload" :size="18" /> Importar backup</button>
        <input ref="fileInput" type="file" accept="application/json,.json" class="sr-only" tabindex="-1" @change="onFile">
      </div>
      <hr class="divider">
      <div class="row">
        <button type="button" class="btn btn-ghost" @click="doRestore">Restaurar configurações padrão</button>
        <button type="button" class="btn btn-ghost" @click="doDemo">Carregar dados de exemplo</button>
        <button type="button" class="btn btn-danger-ghost" @click="confirmDelete = true"><UiIcon name="trash" :size="18" /> Excluir todos os dados</button>
      </div>
    </section>

    <section class="panel stack" aria-labelledby="ab">
      <h2 id="ab">Sobre</h2>
      <p class="small muted">Custo da Vida é uma ferramenta de reflexão: converte dinheiro em tempo para tornar visível o custo de cada escolha. Os cálculos são estimativas com premissas explícitas — não constituem recomendação financeira.</p>
      <p class="small muted">Privacidade: não há servidor, contas, cookies de rastreamento ou analytics. Tudo fica no seu navegador.</p>
    </section>

    <UiModal :open="!!pending" title="Importar backup" @close="pending = null">
      <div v-if="pending" class="stack">
        <p>Arquivo <strong>{{ pending.name }}</strong> válido, com {{ pending.state.incomes.length }} renda(s), {{ pending.state.entries.length }} registro(s) e {{ pending.state.commute.scenarios.length }} cenário(s).</p>
        <UiNotice tone="warn"><strong>Isso substituirá todos os dados atuais</strong> ({{ state.incomes.length }} renda(s), {{ state.entries.length }} registro(s)). Exporte um backup antes se quiser mantê-los.</UiNotice>
        <ul v-if="pending.warnings.length" class="small muted" style="margin: 0; padding-left: 18px"><li v-for="w in pending.warnings" :key="w">{{ w }}</li></ul>
      </div>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="pending = null">Cancelar</button>
        <button type="button" class="btn btn-secondary" @click="exportNow">Exportar atuais antes</button>
        <button type="button" class="btn btn-primary" @click="confirmImport">Substituir e importar</button>
      </template>
    </UiModal>

    <UiModal :open="confirmDelete" title="Excluir todos os dados" @close="confirmDelete = false">
      <div class="stack">
        <p>Isso apaga perfil, rendas, diário, cenários e planos deste navegador. <strong>Não pode ser desfeito.</strong></p>
        <UiField v-slot="{ id }" label='Digite "EXCLUIR" para confirmar'><input :id="id" v-model="deleteText" class="input" autocomplete="off"></UiField>
      </div>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="confirmDelete = false">Cancelar</button>
        <button type="button" class="btn btn-danger" :disabled="deleteText.trim().toUpperCase() !== 'EXCLUIR'" @click="doDelete">Excluir tudo</button>
      </template>
    </UiModal>
  </div>
</template>
