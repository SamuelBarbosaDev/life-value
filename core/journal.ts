import type { IncomeReference } from './income'
import { annualizedCost, installmentPlan } from './purchase'
import type { CurrencyCode, Entry, EntryType } from './types'

export const ENTRY_TYPES: { value: EntryType; label: string }[] = [
  { value: 'purchase', label: 'Compra' },
  { value: 'service', label: 'Serviço' },
  { value: 'activity', label: 'Atividade' },
  { value: 'obligation', label: 'Obrigação' },
  { value: 'commute', label: 'Deslocamento' },
  { value: 'experience', label: 'Experiência' },
  { value: 'recurring', label: 'Despesa recorrente' },
  { value: 'other', label: 'Outro' },
]

export const entryTypeLabel = (t: EntryType) => ENTRY_TYPES.find((x) => x.value === t)?.label ?? t

export interface EntryCostContext {
  refFor: (incomeSourceId: string) => IncomeReference
  toBase: (amount: number, from: CurrencyCode) => number
  /** Valor da hora usado para o tempo vivido na atividade (custo de oportunidade). */
  timeHourValue: (ref: IncomeReference) => number
}

export interface EntryCost {
  /** Valor à vista na moeda-base. */
  amount: number
  /** Total efetivamente desembolsado (com juros do parcelamento), na moeda-base. */
  totalPaid: number
  interestCost: number
  installmentAmount: number | null
  /** Custo anual quando recorrente (moeda-base). */
  annualized: number
  /** Horas de trabalho necessárias para pagar o total desembolsado. */
  workHours: number
  /** Horas vividas na atividade. */
  durationHours: number
  /** Tempo de vida total: trabalhar para pagar + tempo vivido na atividade. */
  lifeHours: number
  /** Custo de oportunidade do tempo vivido (não é dinheiro gasto). */
  opportunityValue: number
  computable: boolean
}

export function entryCost(e: Entry, ctx: EntryCostContext): EntryCost {
  const ref = ctx.refFor(e.incomeSourceId)
  const amount = e.amount != null && e.amount > 0 ? ctx.toBase(e.amount, e.currency) : 0
  let totalPaid = amount
  let interestCost = 0
  let installmentAmount: number | null = null
  if (amount > 0 && e.paymentMethod === 'installments' && e.installments && e.installments > 1) {
    const inst = e.installmentAmount != null && e.installmentAmount > 0 ? ctx.toBase(e.installmentAmount, e.currency) : null
    const plan = installmentPlan(amount, e.installments, inst, e.interestRateMonthly)
    totalPaid = plan.totalPaid
    interestCost = plan.interestCost
    installmentAmount = plan.installmentAmount
  }
  const durationHours = e.durationMinutes != null && e.durationMinutes > 0 ? e.durationMinutes / 60 : 0
  const computable = ref.hourlyNet > 0
  const workHours = computable ? totalPaid / ref.hourlyNet : 0
  return {
    amount,
    totalPaid,
    interestCost,
    installmentAmount,
    annualized: annualizedCost(amount, e.recurrence),
    workHours,
    durationHours,
    lifeHours: workHours + durationHours,
    opportunityValue: durationHours * ctx.timeHourValue(ref),
    computable,
  }
}

export interface EntryFilter {
  q?: string
  types?: EntryType[]
  category?: string
  from?: string
  to?: string
  desired?: 'any' | 'desired' | 'obligation'
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function filterEntries(entries: Entry[], f: EntryFilter): Entry[] {
  const q = f.q ? norm(f.q.trim()) : ''
  return entries.filter((e) => {
    if (f.types && f.types.length && !f.types.includes(e.type)) return false
    if (f.category && e.category !== f.category) return false
    if (f.from && e.date < f.from) return false
    if (f.to && e.date > f.to) return false
    if (f.desired === 'desired' && e.desired !== true) return false
    if (f.desired === 'obligation' && e.desired !== false) return false
    if (q && !norm(`${e.name} ${e.description} ${e.category} ${e.notes}`).includes(q)) return false
    return true
  })
}

export type Granularity = 'day' | 'week' | 'month' | 'year'

/** Semana ISO-8601 (segunda a domingo) no formato AAAA-Www. */
export function isoWeekKey(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y!, m! - 1, d!))
  const day = dt.getUTCDay() || 7
  dt.setUTCDate(dt.getUTCDate() + 4 - day)
  const yearStart = Date.UTC(dt.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((dt.getTime() - yearStart) / 86_400_000 + 1) / 7)
  return `${dt.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export function periodKey(date: string, g: Granularity): string {
  switch (g) {
    case 'day':
      return date
    case 'week':
      return isoWeekKey(date)
    case 'month':
      return date.slice(0, 7)
    case 'year':
      return date.slice(0, 4)
  }
}

export interface PeriodTotal {
  key: string
  count: number
  amount: number
  totalPaid: number
  workHours: number
  durationHours: number
  lifeHours: number
}

/** Totais por período, ordenados do mais recente para o mais antigo. */
export function groupTotals(items: { entry: Entry; cost: EntryCost }[], g: Granularity): PeriodTotal[] {
  const map = new Map<string, PeriodTotal>()
  for (const { entry, cost } of items) {
    const key = periodKey(entry.date, g)
    const t = map.get(key) ?? { key, count: 0, amount: 0, totalPaid: 0, workHours: 0, durationHours: 0, lifeHours: 0 }
    t.count++
    t.amount += cost.amount
    t.totalPaid += cost.totalPaid
    t.workHours += cost.workHours
    t.durationHours += cost.durationHours
    t.lifeHours += cost.lifeHours
    map.set(key, t)
  }
  return [...map.values()].sort((a, b) => (a.key < b.key ? 1 : -1))
}

/** Totais por categoria (para "onde vai o seu tempo de vida"). */
export function totalsByCategory(items: { entry: Entry; cost: EntryCost }[]) {
  const map = new Map<string, { category: string; amount: number; lifeHours: number; count: number }>()
  for (const { entry, cost } of items) {
    const k = entry.category || 'Sem categoria'
    const t = map.get(k) ?? { category: k, amount: 0, lifeHours: 0, count: 0 }
    t.amount += cost.totalPaid
    t.lifeHours += cost.lifeHours
    t.count++
    map.set(k, t)
  }
  return [...map.values()].sort((a, b) => b.lifeHours - a.lifeHours)
}
