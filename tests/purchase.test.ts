import { describe, expect, it } from 'vitest'
import { annualizedCost, impliedMonthlyRate, installmentPlan, moneyToTime, pmt } from '../core/purchase'

const ref = { hourlyNet: 30, hoursPerWorkDay: 10, netAnnual: 79200, netMonthly: 6600, annualHours: 2640 }

describe('dinheiro → tempo', () => {
  it('converte preço em horas, jornadas e dias corridos', () => {
    const t = moneyToTime(7000, ref, 400000, 30)
    expect(t.workHours).toBeCloseTo(233.33, 2)
    expect(t.workDays).toBeCloseTo(23.33, 2)
    expect(t.calendarDays).toBeCloseTo(7000 / (79200 / 365.2425), 6)
    expect(t.pctMonthlyIncome).toBeCloseTo(106.06, 2)
    expect(t.pctRemainingLife).toBeCloseTo((233.333 / 400000) * 100, 4)
    expect(t.pctRemainingWork).toBeCloseTo((233.333 / (2640 * 30)) * 100, 4)
  })
  it('não calcula sem renda', () => {
    expect(moneyToTime(100, { ...ref, hourlyNet: 0 }).computable).toBe(false)
  })
})

describe('parcelamento', () => {
  it('Tabela Price', () => {
    expect(pmt(1000, 0, 10)).toBe(100)
    expect(pmt(1000, 2, 12)).toBeCloseTo(94.56, 2)
  })
  it('separa valor total do compromisso mensal', () => {
    const p = installmentPlan(7000, 10, null, 0)
    expect(p.installmentAmount).toBe(700)
    expect(p.interestCost).toBe(0)
    const q = installmentPlan(1000, 12, 94.56)
    expect(q.totalPaid).toBeCloseTo(1134.72, 2)
    expect(q.monthlyRatePct).toBeCloseTo(2, 2)
  })
  it('taxa implícita zero quando não há juros', () => {
    expect(impliedMonthlyRate(1000, 100, 10)).toBe(0)
  })
})

describe('recorrência', () => {
  it('anualiza', () => {
    expect(annualizedCost(50, 'monthly')).toBe(600)
    expect(annualizedCost(10, 'weekly')).toBeCloseTo(521.775, 3)
    expect(annualizedCost(10, 'none')).toBe(0)
  })
})
