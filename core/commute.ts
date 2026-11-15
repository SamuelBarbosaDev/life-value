import { MONTHS_PER_YEAR, WEEKS_PER_YEAR } from './constants'
import type { CommuteScenario } from './types'

export interface CommuteContext {
  /** Fração dos dias de trabalho realmente trabalhados (férias/feriados). 1 = todos. */
  workedFraction: number
  yearsUntilRetirement: number
  /** Valor da hora usado para o custo de oportunidade (moeda-base). */
  hourValue: number
  /** Renda líquida anual e horas de trabalho anuais da referência (moeda-base). */
  netAnnual: number
  annualWorkHours: number
  /** Converte um valor da moeda do cenário para a moeda-base. */
  toBase: (amount: number) => number
}

export interface CommuteMetrics {
  daysPerYear: number
  hoursPerDay: number
  hoursPerWeek: number
  hoursPerMonth: number
  hoursPerYear: number
  hoursCareer: number
  /** Custos diretos (dinheiro efetivamente gasto). */
  fuelPerDay: number
  directPerDay: number
  directMonthly: number
  directAnnual: number
  /** Custo de oportunidade do tempo (não é dinheiro gasto). */
  opportunityMonthly: number
  opportunityAnnual: number
  /**
   * Valor real da hora: (renda líquida − custo direto do deslocamento) /
   * (horas de trabalho + horas de deslocamento).
   */
  effectiveHourly: number
}

/**
 * Deslocamento. Custo direto e custo de oportunidade são calculados e exibidos
 * separadamente para não contar o mesmo custo duas vezes.
 */
export function commuteMetrics(s: CommuteScenario, ctx: CommuteContext): CommuteMetrics {
  const days = Math.min(7, Math.max(0, s.daysPerWeek))
  const daysPerYear = days * WEEKS_PER_YEAR * Math.min(1, Math.max(0, ctx.workedFraction))
  const hoursPerDay = (Math.max(0, s.minutesToWork) + Math.max(0, s.minutesFromWork)) / 60
  const hoursPerYear = hoursPerDay * daysPerYear

  const fuelPerDay = s.fuelMethod === 'distance' && s.kmPerLiter > 0
    ? (Math.max(0, s.distanceKmRoundTrip) / s.kmPerLiter) * Math.max(0, s.fuelPricePerLiter)
    : 0
  const perDayLocal = fuelPerDay + Math.max(0, s.publicTransportPerDay) + Math.max(0, s.parkingPerDay) + Math.max(0, s.tollsPerDay)
  const monthlyFixedLocal = (s.fuelMethod === 'monthly' ? Math.max(0, s.fuelMonthly) : 0) + Math.max(0, s.otherMonthly)
  const directAnnual = ctx.toBase(perDayLocal * daysPerYear + monthlyFixedLocal * MONTHS_PER_YEAR)
  const opportunityAnnual = hoursPerYear * Math.max(0, ctx.hourValue)
  const totalHours = ctx.annualWorkHours + hoursPerYear

  return {
    daysPerYear,
    hoursPerDay,
    hoursPerWeek: hoursPerYear / WEEKS_PER_YEAR,
    hoursPerMonth: hoursPerYear / MONTHS_PER_YEAR,
    hoursPerYear,
    hoursCareer: hoursPerYear * Math.max(0, ctx.yearsUntilRetirement),
    fuelPerDay: ctx.toBase(fuelPerDay),
    directPerDay: ctx.toBase(perDayLocal),
    directMonthly: directAnnual / MONTHS_PER_YEAR,
    directAnnual,
    opportunityMonthly: opportunityAnnual / MONTHS_PER_YEAR,
    opportunityAnnual,
    effectiveHourly: totalHours > 0 ? (ctx.netAnnual - directAnnual) / totalHours : 0,
  }
}
