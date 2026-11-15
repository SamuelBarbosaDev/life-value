<script setup lang="ts">
import { ENTRY_TYPES, entryTypeLabel, filterEntries, formatDate, formatHours, groupTotals, humanizeHours, newEntry, type Entry, type EntryType, type Granularity } from '#core'

useHead({ title: 'Diário · Custo da Vida' })
const c = useCalc()
const { state } = c
const route = useRoute()
const router = useRouter()
const { show } = useToast()

// ---- Edição ----
const editing = ref<Entry | null>(null)
const isExisting = computed(() => !!editing.value && state.value.entries.some((e) => e.id === editing.value!.id))
function openNew() {
  editing.value = newEntry(c.base.value)
}
function openEdit(e: Entry) {
  editing.value = JSON.parse(JSON.stringify(e))
}
function close() {
  editing.value = null
  if (route.query.novo || route.query.editar) router.replace({ query: {} })
}
function save(e: Entry) {
  const i = state.value.entries.findIndex((x) => x.id === e.id)
  if (i >= 0) state.value.entries.splice(i, 1, e)
  else state.value.entries.push(e)
  show(i >= 0 ? 'Registro atualizado.' : 'Registro adicionado.')
  close()
}
function remove() {
  const e = editing.value
  if (!e) return
  const snapshot = JSON.parse(JSON.stringify(state.value.entries.find((x) => x.id === e.id)))
  state.value.entries = state.value.entries.filter((x) => x.id !== e.id)
  close()
  show(`"${e.name}" excluído.`, 'info', { label: 'Desfazer', run: () => state.value.entries.push(snapshot) })
}
onMounted(() => {
  if (route.query.novo) openNew()
  const id = route.query.editar
  if (typeof id === 'string') {
    const e = state.value.entries.find((x) => x.id === id)
    if (e) openEdit(e)
  }
})

// ---- Filtros ----
const q = ref('')
const type = ref<EntryType | ''>('')
const category = ref('')
const from = ref('')
const to = ref('')
const desired = ref<'any' | 'desired' | 'obligation'>('any')
const categories = computed(() => [...new Set(state.value.entries.map((e) => e.category).filter(Boolean))].sort())
const hasFilters = computed(() => !!(q.value || type.value || category.value || from.value || to.value || desired.value !== 'any'))
function clearFilters() {
  q.value = ''
  type.value = ''
  category.value = ''
  from.value = ''
  to.value = ''
  desired.value = 'any'
}
const filtered = computed(() => {
  const ids = new Set(
    filterEntries(state.value.entries, { q: q.value, types: type.value ? [type.value] : undefined, category: category.value || undefined, from: from.value || undefined, to: to.value || undefined, desired: desired.value }).map((e) => e.id),
  )
  return c.entriesWithCost.value.filter((x) => ids.has(x.entry.id))
})
const totals = computed(() => ({
  count: filtered.value.length,
  money: filtered.value.reduce((s, x) => s + x.cost.totalPaid, 0),
  work: filtered.value.reduce((s, x) => s + x.cost.workHours, 0),
  duration: filtered.value.reduce((s, x) => s + x.cost.durationHours, 0),
  life: filtered.value.reduce((s, x) => s + x.cost.lifeHours, 0),
}))

// ---- Histórico ----
const gran = ref<Granularity>('month')
const history = computed(() => groupTotals(filtered.value, gran.value).slice(0, 24))
function periodLabel(key: string) {
  if (gran.value === 'day') return formatDate(key)
  if (gran.value === 'week') return `Semana ${key.slice(6)} de ${key.slice(0, 4)}`
  if (gran.value === 'month') return formatDate(`${key}-01`, { month: 'long', year: 'numeric' })
  return key
}
const visibleCount = ref(40)
const visible = computed(() => filtered.value.slice(0, visibleCount.value))
const tab = ref<'list' | 'history'>('list')
</script>

<template>
  <div class="page">
    <UiPageHeader eyebrow="Diário" title="Diário do custo de vida" description="Registre compras, compromissos, experiências e decisões. Cada registro mostra quanto custou em dinheiro e em tempo de vida.">
      <template #actions><button type="button" class="btn btn-primary" @click="openNew"><UiIcon name="plus" :size="18" /> Novo registro</button></template>
    </UiPageHeader>

    <template v-if="state.entries.length">
      <section class="panel stack" aria-label="Filtros">
        <div class="input-group search">
          <span class="input-addon"><UiIcon name="search" :size="18" /></span>
          <input v-model="q" class="input" type="search" placeholder="Pesquisar por nome, categoria ou observação" aria-label="Pesquisar registros">
        </div>
        <div class="filters">
          <select v-model="type" class="select" aria-label="Filtrar por tipo"><option value="">Todos os tipos</option><option v-for="t in ENTRY_TYPES" :key="t.value" :value="t.value">{{ t.label }}</option></select>
          <select v-model="category" class="select" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option><option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option></select>
          <select v-model="desired" class="select" aria-label="Filtrar por escolha"><option value="any">Desejadas e obrigações</option><option value="desired">Só desejadas</option><option value="obligation">Só obrigações</option></select>
          <input v-model="from" type="date" class="input" aria-label="Data inicial">
          <input v-model="to" type="date" class="input" aria-label="Data final">
        </div>
        <div class="row-between">
          <span class="small muted num" aria-live="polite">{{ totals.count }} registro(s)</span>
          <button v-if="hasFilters" type="button" class="btn btn-ghost btn-sm" @click="clearFilters">Limpar filtros</button>
        </div>
        <div class="stats stats-4">
          <UiStat label="Dinheiro" :value="c.money(totals.money)" />
          <UiStat label="Trabalho para pagar" :value="humanizeHours(totals.work)" />
          <UiStat label="Tempo vivido" :value="humanizeHours(totals.duration)" />
          <UiStat label="Tempo de vida total" :value="humanizeHours(totals.life)" />
        </div>
      </section>

      <UiSegmented v-model="tab" label="Visualização" :options="[{ value: 'list', label: 'Registros' }, { value: 'history', label: 'Histórico' }]" />

      <section v-if="tab === 'list'" class="panel" aria-label="Registros">
        <div v-if="visible.length" class="list">
          <button v-for="x in visible" :key="x.entry.id" type="button" class="list-item" @click="openEdit(x.entry)">
            <span class="list-main">
              <span class="list-title">{{ x.entry.name }}</span>
              <span class="list-meta">
                {{ formatDate(x.entry.date) }} · {{ entryTypeLabel(x.entry.type) }}<template v-if="x.entry.category"> · {{ x.entry.category }}</template>
                <span v-if="x.entry.desired === false" class="badge badge-warn" style="margin-left: 4px">obrigação</span>
                <span v-if="x.entry.recurrence !== 'none'" class="badge" style="margin-left: 4px">recorrente</span>
              </span>
            </span>
            <span class="list-side">
              <strong>{{ x.cost.totalPaid > 0 ? c.money(x.cost.totalPaid) : formatHours(x.cost.durationHours) }}</strong>
              <span class="xs subtle">{{ x.cost.lifeHours > 0 ? `${formatHours(x.cost.lifeHours)} de vida` : 'sem renda p/ converter' }}</span>
            </span>
          </button>
          <button v-if="filtered.length > visibleCount" type="button" class="btn btn-secondary" style="margin-top: var(--s-3)" @click="visibleCount += 40">Mostrar mais</button>
        </div>
        <UiEmpty v-else icon="search" title="Nada encontrado" text="Nenhum registro corresponde aos filtros."><button type="button" class="btn btn-secondary btn-sm" @click="clearFilters">Limpar filtros</button></UiEmpty>
      </section>

      <section v-else class="panel stack" aria-label="Histórico">
        <UiSegmented v-model="gran" label="Agrupar por" :options="[{ value: 'day', label: 'Dia' }, { value: 'week', label: 'Semana' }, { value: 'month', label: 'Mês' }, { value: 'year', label: 'Ano' }]" full />
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Período</th><th class="r">Registros</th><th class="r">Dinheiro</th><th class="r">Trabalho</th><th class="r">Vivido</th><th class="r">Vida total</th></tr></thead>
            <tbody>
              <tr v-for="h in history" :key="h.key">
                <td>{{ periodLabel(h.key) }}</td>
                <td class="r">{{ h.count }}</td>
                <td class="r">{{ c.money(h.totalPaid) }}</td>
                <td class="r">{{ formatHours(h.workHours) }}</td>
                <td class="r">{{ formatHours(h.durationHours) }}</td>
                <td class="r"><strong>{{ formatHours(h.lifeHours) }}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="xs subtle">Despesas recorrentes contam no período em que foram registradas. "Vida total" = horas de trabalho para pagar + tempo vivido na atividade.</p>
      </section>
    </template>

    <section v-else class="panel">
      <UiEmpty icon="book" title="Seu diário está vazio" text="Registre a próxima compra, aquele compromisso de sábado ou um jantar fora — e veja quanto da sua vida cada um custou.">
        <button type="button" class="btn btn-primary" @click="openNew"><UiIcon name="plus" :size="18" /> Primeiro registro</button>
      </UiEmpty>
    </section>

    <UiModal :open="!!editing" :title="isExisting ? 'Editar registro' : 'Novo registro'" wide @close="close">
      <EntryForm v-if="editing" :key="editing.id" :model-value="editing" :can-remove="isExisting" :categories="categories" @save="save" @cancel="close" @remove="remove" />
    </UiModal>
  </div>
</template>

<style scoped>
.filters { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--s-2); }
.filters > * { min-width: 0; width: 100%; }
.filters .select:first-child { grid-column: span 2; }
@media (min-width: 760px) { .filters { grid-template-columns: repeat(5, minmax(0, 1fr)); } .filters .select:first-child { grid-column: auto; } }
.search .input-addon { background: var(--surface); }
</style>
