import { describe, expect, it } from 'vitest'
import { ageFromBirthDate, completedYears, freeTimeSeries, hoursTo, lifeStats, lifetimeProjection, weeklyBudget } from '../core/life'
import { HOURS_PER_YEAR, WEEKS_PER_YEAR } from '../core/constants'
import { commuteMetrics } from '../core/commute'
import { newCommuteScenario } from '../core/defaults'
import { pctOfWeeklyFree, valueOfTime, workdayEquivalent } from '../core/freeTime'

describe('idade e expectativa', () => {
  it('idade a partir da data de nascimento', () => {
    const today = new Date(2026, 10, 15)
    expect(completedYears('1990-11-16', today)).toBe(35)
    expect(completedYears('1990-11-15', today)).toBe(36)
    expect(ageFromBirthDate('1990-11-15', today)).toBeCloseTo(36, 2)
    expect(ageFromBirthDate('2999-01-01', today)).toBeNull()
  })
  it('tempo restante', () => {
    const s = lifeStats(30, 75)
    expect(s.remainingYears).toBe(45)
    expect(s.remainingMonths).toBe(540)
    expect(s.remainingHours).toBeCloseTo(45 * HOURS_PER_YEAR, 6)
    expect(s.decadesRemaining).toBe(4.5)
    expect(lifeStats(80, 75).remainingYears).toBe(0)
  })
  it('converte unidades', () => {
    expect(hoursTo(HOURS_PER_YEAR * 10, 'decades')).toBeCloseTo(1, 9)
    expect(hoursTo(48, 'days')).toBe(2)
  })
})

describe('distribuição do tempo', () => {
  it('tempo livre não é tudo que não é trabalho', () => {
    const b = weeklyBudget({ sleepHoursPerDay: 8, workHoursPerWeek: 45, commuteHoursPerWeek: 7.5, obligationsHoursPerWeek: 14 })
    expect(b.free).toBeCloseTo(168 - 56 - 45 - 7.5 - 14, 6)
    expect(b.overflow).toBe(0)
  })
  it('detecta configuração impossível', () => {
    const b = weeklyBudget({ sleepHoursPerDay: 10, workHoursPerWeek: 100, commuteHoursPerWeek: 10, obligationsHoursPerWeek: 0 })
    expect(b.free).toBe(0)
    expect(b.overflow).toBe(12)
  })
  it('séries de tempo livre', () => {
    const s = freeTimeSeries(35)
    expect(s.perDay).toBe(5)
    expect(s.perYear).toBeCloseTo(35 * WEEKS_PER_YEAR, 6)
  })
  it('após a aposentadoria trabalho e deslocamento viram tempo livre', () => {
    const w = weeklyBudget({ sleepHoursPerDay: 8, workHoursPerWeek: 40, commuteHoursPerWeek: 10, obligationsHoursPerWeek: 10 })
    const p = lifetimeProjection(30, 80, 65, w)
    expect(p.yearsWorking).toBe(35)
    expect(p.yearsRetired).toBe(15)
    const sum = Object.values(p.totals).reduce((a, b) => a + b, 0)
    expect(sum).toBeCloseTo(p.totalHours, 3)
    expect(p.totals.work).toBeCloseTo(40 * 35 * WEEKS_PER_YEAR, 6)
  })
})

describe('tempo livre', () => {
  it('métodos de valoração', () => {
    expect(valueOfTime(4, 'work', 30, null).value).toBe(120)
    expect(valueOfTime(4, 'custom', 30, 50).value).toBe(200)
    expect(valueOfTime(4, 'custom', 30, null).effectiveMethod).toBe('work')
    expect(pctOfWeeklyFree(4, 40)).toBe(10)
    expect(workdayEquivalent(5, 10)).toBe(0.5)
  })
})

describe('deslocamento', () => {
  it('separa custo direto e custo de oportunidade', () => {
    const s = newCommuteScenario('BRL', { minutesToWork: 30, minutesFromWork: 30, daysPerWeek: 5, fuelMethod: 'distance', distanceKmRoundTrip: 20, kmPerLiter: 10, fuelPricePerLiter: 6, parkingPerDay: 10 })
    const m = commuteMetrics(s, { workedFraction: 1, yearsUntilRetirement: 10, hourValue: 30, netAnnual: 79200, annualWorkHours: 2000, toBase: (x) => x })
    const days = 5 * WEEKS_PER_YEAR
    expect(m.hoursPerDay).toBe(1)
    expect(m.hoursPerYear).toBeCloseTo(days, 6)
    expect(m.directPerDay).toBeCloseTo(22, 6)
    expect(m.directAnnual).toBeCloseTo(22 * days, 6)
    expect(m.opportunityAnnual).toBeCloseTo(30 * days, 6)
    expect(m.hoursCareer).toBeCloseTo(days * 10, 6)
    expect(m.effectiveHourly).toBeCloseTo((79200 - 22 * days) / (2000 + days), 6)
  })
})
