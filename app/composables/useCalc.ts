import { computed, effectScope } from 'vue'
import {
  ageFromBirthDate,
  commuteMetrics,
  consolidateIncome,
  convert,
  entryCost,
  formatMoney,
  freeHourRate,
  lifeStats,
  lifetimeProjection,
  moneyToTime,
  pickReference,
  weeklyBudget,
  type CommuteScenario,
  type CurrencyCode,
  type Entry,
  type IncomeReference,
} from '#core'
import { useApp } from './useApp'

/**
 * Valores derivados do estado (tudo recalculado reativamente a partir das funções puras de core/).
 * Nenhuma regra de negócio vive aqui — apenas a composição das funções.
 */
function build() {
  const { state } = useApp()

  const base = computed<CurrencyCode>(() => state.value.profile.currency)
  const rates = computed(() => state.value.currency.perUSD)
  const toBase = (amount: number, from: CurrencyCode) => convert(amount, from, base.value, rates.value)
  const fromBase = (amount: number, to: CurrencyCode) => convert(amount, base.value, to, rates.value)
  const money = (v: number, c: CurrencyCode = base.value) => formatMoney(v, c)
  const moneyCompact = (v: number, c: CurrencyCode = base.value) => formatMoney(v, c, { compact: true })

  const age = computed(() => {
    const p = state.value.profile
    return p.birthDate ? (ageFromBirthDate(p.birthDate) ?? p.age) : p.age
  })
  const life = computed(() => lifeStats(age.value, state.value.profile.lifeExpectancy))
  const yearsToRetirement = computed(() => Math.max(0, state.value.profile.retirementAge - age.value))

  const hasIncome = computed(() => state.value.incomes.some((i) => i.active && i.amount > 0))
  const consolidated = computed(() => consolidateIncome(state.value.incomes, base.value, rates.value))

  /** Referência por id; '' usa o padrão do perfil. */
  function reference(id?: string | null): IncomeReference {
    const target = id || state.value.profile.referenceIncomeId || 'all'
    if (target === 'all') return consolidated.value
    return pickReference(target, state.value.incomes, base.value, rates.value)
  }
  const defaultRef = computed(() => reference(''))

  /** Valor da hora para o tempo livre (método do perfil). */
  function freeRate(ref: IncomeReference = defaultRef.value) {
    const p = state.value.profile
    const custom = p.freeHourValue
    return freeHourRate(p.freeTimeMethod, ref.hourlyNet, custom)
  }

  function commuteFor(s: CommuteScenario, ref: IncomeReference = defaultRef.value, hourValue?: number) {
    return commuteMetrics(s, {
      workedFraction: ref.workedFraction,
      yearsUntilRetirement: yearsToRetirement.value,
      hourValue: hourValue ?? freeRate(ref).rate,
      netAnnual: ref.netAnnual,
      annualWorkHours: ref.annualHours,
      toBase: (v) => toBase(v, s.currency),
    })
  }

  const activeCommute = computed(() => {
    const c = state.value.commute
    return c.scenarios.find((s) => s.id === c.activeId) ?? null
  })
  const activeCommuteMetrics = computed(() => (activeCommute.value ? commuteFor(activeCommute.value) : null))

  const obligationsWeekly = computed(() => state.value.life.obligations.reduce((s, o) => s + Math.max(0, o.hoursPerWeek), 0))

  const budget = computed(() =>
    weeklyBudget({
      sleepHoursPerDay: state.value.life.sleepHoursPerDay,
      workHoursPerWeek: consolidated.value.avgWeeklyHours,
      commuteHoursPerWeek: activeCommuteMetrics.value?.hoursPerWeek ?? 0,
      obligationsHoursPerWeek: obligationsWeekly.value,
    }),
  )
  const projection = computed(() => lifetimeProjection(age.value, state.value.profile.lifeExpectancy, state.value.profile.retirementAge, budget.value))

  function costOf(amountBase: number, ref: IncomeReference = defaultRef.value) {
    return moneyToTime(amountBase, ref, life.value.remainingHours, yearsToRetirement.value)
  }

  const entryCtx = {
    refFor: (id: string) => reference(id),
    toBase,
    timeHourValue: (ref: IncomeReference) => freeRate(ref).rate,
  }
  function costOfEntry(e: Entry) {
    return entryCost(e, entryCtx)
  }
  const entriesWithCost = computed(() =>
    [...state.value.entries]
      .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1))
      .map((entry) => ({ entry, cost: costOfEntry(entry) })),
  )

  const incomeOptions = computed(() => [
    { value: '', label: 'Padrão do perfil' },
    { value: 'all', label: 'Todas as fontes (consolidado)' },
    ...state.value.incomes.filter((i) => i.active).map((i) => ({ value: i.id, label: i.name || 'Sem nome' })),
  ])

  return {
    state,
    base,
    rates,
    toBase,
    fromBase,
    money,
    moneyCompact,
    age,
    life,
    yearsToRetirement,
    hasIncome,
    consolidated,
    reference,
    defaultRef,
    freeRate,
    commuteFor,
    activeCommute,
    activeCommuteMetrics,
    obligationsWeekly,
    budget,
    projection,
    costOf,
    costOfEntry,
    entriesWithCost,
    incomeOptions,
  }
}

let instance: ReturnType<typeof build> | null = null

/** Instância única compartilhada (os computeds são criados uma só vez, fora de componentes). */
export function useCalc() {
  if (!instance) instance = effectScope(true).run(build)!
  return instance
}
