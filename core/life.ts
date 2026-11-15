import { DAYS_PER_YEAR, HOURS_PER_WEEK, HOURS_PER_YEAR, MONTHS_PER_YEAR, WEEKS_PER_MONTH, WEEKS_PER_YEAR } from './constants'
import type { TimeUnit } from './types'

/** Idade exata (fracionária) em anos a partir da data de nascimento. */
export function ageFromBirthDate(birthDate: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate ?? '')
  if (!m) return null
  const birth = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  if (Number.isNaN(birth) || birth > now) return null
  return (now - birth) / 86_400_000 / DAYS_PER_YEAR
}

/** Idade em anos completos (como normalmente dizemos). */
export function completedYears(birthDate: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate ?? '')
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2]) - 1
  const d = Number(m[3])
  let age = today.getFullYear() - y
  if (today.getMonth() < mo || (today.getMonth() === mo && today.getDate() < d)) age--
  return age >= 0 ? age : null
}

export interface LifeStats {
  age: number
  expectancy: number
  livedYears: number
  remainingYears: number
  remainingMonths: number
  remainingWeeks: number
  remainingDays: number
  remainingHours: number
  livedHours: number
  decadesLived: number
  decadesRemaining: number
  pctLived: number
  /** true se a idade já passou da expectativa informada. */
  beyondExpectancy: boolean
}

export function lifeStats(age: number, expectancy: number): LifeStats {
  const a = Math.max(0, age)
  const e = Math.max(0, expectancy)
  const remainingYears = Math.max(0, e - a)
  return {
    age: a,
    expectancy: e,
    livedYears: a,
    remainingYears,
    remainingMonths: remainingYears * MONTHS_PER_YEAR,
    remainingWeeks: remainingYears * WEEKS_PER_YEAR,
    remainingDays: remainingYears * DAYS_PER_YEAR,
    remainingHours: remainingYears * HOURS_PER_YEAR,
    livedHours: a * HOURS_PER_YEAR,
    decadesLived: a / 10,
    decadesRemaining: remainingYears / 10,
    pctLived: e > 0 ? Math.min(100, (a / e) * 100) : 0,
    beyondExpectancy: a >= e,
  }
}

/** Converte horas para a unidade escolhida. */
export function hoursTo(hours: number, unit: TimeUnit): number {
  switch (unit) {
    case 'hours':
      return hours
    case 'days':
      return hours / 24
    case 'months':
      return hours / (HOURS_PER_YEAR / MONTHS_PER_YEAR)
    case 'years':
      return hours / HOURS_PER_YEAR
    case 'decades':
      return hours / (HOURS_PER_YEAR * 10)
  }
}

export interface WeeklyBudgetInput {
  sleepHoursPerDay: number
  workHoursPerWeek: number
  commuteHoursPerWeek: number
  obligationsHoursPerWeek: number
}

export interface WeeklyBudget {
  sleep: number
  work: number
  commute: number
  obligations: number
  free: number
  /** Horas que excedem as 168 h da semana (configuração impossível). */
  overflow: number
}

/**
 * Distribuição de uma semana média (168 h).
 * livre = 168 − sono − trabalho − deslocamento − obrigações (mínimo 0).
 */
export function weeklyBudget(input: WeeklyBudgetInput): WeeklyBudget {
  const sleep = Math.max(0, input.sleepHoursPerDay) * 7
  const work = Math.max(0, input.workHoursPerWeek)
  const commute = Math.max(0, input.commuteHoursPerWeek)
  const obligations = Math.max(0, input.obligationsHoursPerWeek)
  const used = sleep + work + commute + obligations
  return {
    sleep,
    work,
    commute,
    obligations,
    free: Math.max(0, HOURS_PER_WEEK - used),
    overflow: Math.max(0, used - HOURS_PER_WEEK),
  }
}

export interface FreeTimeSeries {
  perDay: number
  perWeek: number
  perMonth: number
  perYear: number
  perDecade: number
}

export function freeTimeSeries(weeklyFree: number): FreeTimeSeries {
  return {
    perDay: weeklyFree / 7,
    perWeek: weeklyFree,
    perMonth: weeklyFree * WEEKS_PER_MONTH,
    perYear: weeklyFree * WEEKS_PER_YEAR,
    perDecade: weeklyFree * WEEKS_PER_YEAR * 10,
  }
}

export interface LifetimeProjection {
  yearsWorking: number
  yearsRetired: number
  totals: { sleep: number; work: number; commute: number; obligations: number; free: number }
  totalHours: number
}

/**
 * Projeção para a vida restante: até a aposentadoria vale a semana de trabalho;
 * depois dela, trabalho e deslocamento viram tempo livre (sono e obrigações continuam).
 */
export function lifetimeProjection(
  age: number,
  expectancy: number,
  retirementAge: number,
  working: WeeklyBudget,
): LifetimeProjection {
  const remaining = Math.max(0, expectancy - age)
  const yearsWorking = Math.min(remaining, Math.max(0, retirementAge - age))
  const yearsRetired = remaining - yearsWorking
  const retired = weeklyBudget({
    sleepHoursPerDay: working.sleep / 7,
    workHoursPerWeek: 0,
    commuteHoursPerWeek: 0,
    obligationsHoursPerWeek: working.obligations,
  })
  const wW = yearsWorking * WEEKS_PER_YEAR
  const wR = yearsRetired * WEEKS_PER_YEAR
  const totals = {
    sleep: working.sleep * wW + retired.sleep * wR,
    work: working.work * wW,
    commute: working.commute * wW,
    obligations: working.obligations * wW + retired.obligations * wR,
    free: working.free * wW + retired.free * wR,
  }
  return { yearsWorking, yearsRetired, totals, totalHours: remaining * HOURS_PER_YEAR }
}
