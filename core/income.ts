import { MONTHS_PER_YEAR, WEEKS_PER_YEAR } from './constants'
import type { CurrencyCode, IncomeSource, RatedCurrency, Weekday } from './types'
import { convert } from './currency'

/** Converte "HH:MM" em minutos desde 00:00. Retorna NaN se inválido. */
export function parseTime(value: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value?.trim() ?? '')
  if (!m) return Number.NaN
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return Number.NaN
  return h * 60 + min
}

/**
 * Horas entre início e término, descontando intervalos.
 * Se o término for menor que o início, considera jornada que atravessa a meia-noite.
 */
export function shiftHours(start: string, end: string, breakMinutes = 0): number {
  const s = parseTime(start)
  const e = parseTime(end)
  if (Number.isNaN(s) || Number.isNaN(e)) return 0
  let span = e - s
  if (span <= 0) span += 24 * 60
  return Math.max(0, (span - Math.max(0, breakMinutes)) / 60)
}

/** Horas efetivamente trabalhadas em um dia de trabalho. */
export function hoursPerWorkDay(src: Pick<IncomeSource, 'hoursPerDayOverride' | 'startTime' | 'endTime' | 'breakMinutes'>): number {
  if (src.hoursPerDayOverride != null && src.hoursPerDayOverride > 0) return Math.min(24, src.hoursPerDayOverride)
  return shiftHours(src.startTime, src.endTime, src.breakMinutes)
}

export interface IncomeMetrics {
  /** Dias de trabalho por ano (já descontadas férias e feriados). */
  annualWorkDays: number
  hoursPerDay: number
  annualHours: number
  /** Média semanal ao longo do ano (inclui o efeito de férias/feriados). */
  avgWeeklyHours: number
  /** Horas em uma semana típica de trabalho (sem férias). */
  typicalWeeklyHours: number
  grossAnnual: number
  expensesAnnual: number
  /** Bruto − despesas da atividade (lucro operacional, para empreendimentos). */
  operatingAnnual: number
  netAnnual: number
  /** true quando há informação de líquido (valor líquido ou % de descontos). */
  netKnown: boolean
  hourly: { gross: number; net: number }
  perDay: { gross: number; net: number }
  perWeek: { gross: number; net: number }
  perMonth: { gross: number; net: number }
  perYear: { gross: number; net: number }
  assumptions: string[]
}

const safeDiv = (a: number, b: number) => (b > 0 && Number.isFinite(a) ? a / b : 0)

/**
 * Calcula todas as métricas de uma fonte de renda, na moeda da própria fonte.
 * As fórmulas estão documentadas em docs/FORMULAS.md.
 */
export function incomeMetrics(src: IncomeSource): IncomeMetrics {
  const assumptions: string[] = []
  const daysPerWeek = new Set(src.workDays).size
  let hoursPerDay = hoursPerWorkDay(src)

  let annualWorkDays: number
  let annualHours: number

  if (src.period === 'project') {
    annualHours = Math.max(0, src.hoursPerProject) * Math.max(0, src.projectsPerMonth) * MONTHS_PER_YEAR
    if (!(hoursPerDay > 0)) {
      hoursPerDay = 8
      assumptions.push('Sem horário definido: considerado dia de trabalho de 8 h para converter horas em dias.')
    }
    annualWorkDays = safeDiv(annualHours, hoursPerDay)
  } else {
    annualWorkDays = Math.max(0, daysPerWeek * WEEKS_PER_YEAR - Math.max(0, src.vacationDaysPerYear) - Math.max(0, src.holidaysPerYear))
    annualHours = annualWorkDays * hoursPerDay
  }

  let grossAnnual: number
  switch (src.period) {
    case 'month':
      grossAnnual = src.amount * (src.paymentsPerYear > 0 ? src.paymentsPerYear : MONTHS_PER_YEAR)
      break
    case 'week':
      grossAnnual = src.amount * WEEKS_PER_YEAR
      assumptions.push('Renda semanal: considerada paga em todas as semanas do ano (52,18).')
      break
    case 'day':
      grossAnnual = src.amount * annualWorkDays
      assumptions.push('Renda diária: somente dias efetivamente trabalhados são remunerados.')
      break
    case 'hour':
      grossAnnual = src.amount * annualHours
      break
    case 'project':
      grossAnnual = src.amount * Math.max(0, src.projectsPerMonth) * MONTHS_PER_YEAR
      break
  }

  const expensesAnnual = Math.max(0, src.monthlyExpenses) * MONTHS_PER_YEAR
  const operatingAnnual = grossAnnual - expensesAnnual

  let baseNet: number
  let netKnown = true
  if (src.netAmount != null && src.amount > 0) {
    baseNet = grossAnnual * (src.netAmount / src.amount)
  } else if (src.deductionRate != null) {
    baseNet = grossAnnual * (1 - Math.min(100, Math.max(0, src.deductionRate)) / 100)
  } else {
    baseNet = grossAnnual
    netKnown = false
    assumptions.push('Sem valor líquido nem % de descontos: o líquido é uma estimativa igual ao bruto menos as despesas da atividade.')
  }
  const netAnnual = baseNet - expensesAnnual

  if (src.kind === 'business' && expensesAnnual === 0) {
    assumptions.push('Empreendimento sem custos informados: faturamento não é lucro. Informe as despesas mensais para um valor realista.')
  }
  if (annualHours <= 0) assumptions.push('Nenhuma hora de trabalho configurada: não é possível calcular o valor da hora.')

  const typicalWeeklyHours = src.period === 'project' ? annualHours / WEEKS_PER_YEAR : daysPerWeek * hoursPerDay

  return {
    annualWorkDays,
    hoursPerDay,
    annualHours,
    avgWeeklyHours: annualHours / WEEKS_PER_YEAR,
    typicalWeeklyHours,
    grossAnnual,
    expensesAnnual,
    operatingAnnual,
    netAnnual,
    netKnown,
    hourly: { gross: safeDiv(grossAnnual, annualHours), net: safeDiv(netAnnual, annualHours) },
    perDay: { gross: safeDiv(grossAnnual, annualWorkDays), net: safeDiv(netAnnual, annualWorkDays) },
    perWeek: { gross: grossAnnual / WEEKS_PER_YEAR, net: netAnnual / WEEKS_PER_YEAR },
    perMonth: { gross: grossAnnual / MONTHS_PER_YEAR, net: netAnnual / MONTHS_PER_YEAR },
    perYear: { gross: grossAnnual, net: netAnnual },
    assumptions,
  }
}

/** Referência usada em todas as conversões dinheiro → tempo. Valores na moeda-base. */
export interface IncomeReference {
  id: string
  label: string
  hourlyNet: number
  hourlyGross: number
  hoursPerWorkDay: number
  netAnnual: number
  netMonthly: number
  annualHours: number
  annualWorkDays: number
  avgWeeklyHours: number
  netKnown: boolean
  /** Fração dos dias de trabalho da semana efetivamente trabalhados no ano (férias/feriados). */
  workedFraction: number
  workDaysPerWeek: number
}

export interface ConsolidatedIncome extends IncomeReference {
  grossAnnual: number
  bySource: { source: IncomeSource; metrics: IncomeMetrics; netAnnualBase: number; grossAnnualBase: number }[]
}

function workedFraction(src: IncomeSource, m: IncomeMetrics): number {
  const days = new Set(src.workDays).size
  if (src.period === 'project' || days === 0) return 1
  return Math.min(1, safeDiv(m.annualWorkDays, days * WEEKS_PER_YEAR))
}

export function referenceFromSource(
  src: IncomeSource,
  base: CurrencyCode,
  perUSD: Record<RatedCurrency, number>,
): IncomeReference {
  const m = incomeMetrics(src)
  const c = (v: number) => convert(v, src.currency, base, perUSD)
  return {
    id: src.id,
    label: src.name,
    hourlyNet: c(m.hourly.net),
    hourlyGross: c(m.hourly.gross),
    hoursPerWorkDay: m.hoursPerDay,
    netAnnual: c(m.netAnnual),
    netMonthly: c(m.perMonth.net),
    annualHours: m.annualHours,
    annualWorkDays: m.annualWorkDays,
    avgWeeklyHours: m.avgWeeklyHours,
    netKnown: m.netKnown,
    workedFraction: workedFraction(src, m),
    workDaysPerWeek: src.period === 'project' ? safeDiv(m.annualWorkDays, WEEKS_PER_YEAR) : new Set(src.workDays).size,
  }
}

/**
 * Consolida todas as fontes ativas na moeda-base.
 * Valor da hora consolidado = Σ líquido anual / Σ horas anuais (média ponderada pelas horas).
 */
export function consolidateIncome(
  sources: IncomeSource[],
  base: CurrencyCode,
  perUSD: Record<RatedCurrency, number>,
): ConsolidatedIncome {
  const active = sources.filter((s) => s.active)
  const bySource = active.map((source) => {
    const metrics = incomeMetrics(source)
    return {
      source,
      metrics,
      netAnnualBase: convert(metrics.netAnnual, source.currency, base, perUSD),
      grossAnnualBase: convert(metrics.grossAnnual, source.currency, base, perUSD),
    }
  })
  const netAnnual = bySource.reduce((s, x) => s + x.netAnnualBase, 0)
  const grossAnnual = bySource.reduce((s, x) => s + x.grossAnnualBase, 0)
  const annualHours = bySource.reduce((s, x) => s + x.metrics.annualHours, 0)

  // Dias de trabalho: união dos dias da semana (duas atividades no mesmo dia contam um dia).
  const union = new Set<Weekday>()
  let projectDays = 0
  for (const x of bySource) {
    if (x.source.period === 'project') projectDays += x.metrics.annualWorkDays
    else x.source.workDays.forEach((d) => union.add(d))
  }
  const weightedFraction = annualHours > 0
    ? bySource.reduce((s, x) => s + workedFraction(x.source, x.metrics) * x.metrics.annualHours, 0) / annualHours
    : 1
  const annualWorkDays = Math.min(366, union.size * WEEKS_PER_YEAR * weightedFraction + projectDays)

  return {
    id: 'all',
    label: 'Todas as fontes',
    hourlyNet: safeDiv(netAnnual, annualHours),
    hourlyGross: safeDiv(grossAnnual, annualHours),
    hoursPerWorkDay: safeDiv(annualHours, annualWorkDays),
    netAnnual,
    grossAnnual,
    netMonthly: netAnnual / MONTHS_PER_YEAR,
    annualHours,
    annualWorkDays,
    avgWeeklyHours: annualHours / WEEKS_PER_YEAR,
    netKnown: bySource.length > 0 && bySource.every((x) => x.metrics.netKnown),
    workedFraction: weightedFraction,
    workDaysPerWeek: safeDiv(annualWorkDays, WEEKS_PER_YEAR),
    bySource,
  }
}

/** Escolhe a referência: uma fonte específica ou o consolidado. */
export function pickReference(
  id: string | null | undefined,
  sources: IncomeSource[],
  base: CurrencyCode,
  perUSD: Record<RatedCurrency, number>,
): IncomeReference {
  const src = id && id !== 'all' ? sources.find((s) => s.id === id) : undefined
  if (src) return referenceFromSource(src, base, perUSD)
  return consolidateIncome(sources, base, perUSD)
}
