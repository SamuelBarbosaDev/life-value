import { describe, expect, it } from 'vitest'
import { WEEKS_PER_YEAR } from '../core/constants'
import { newIncome } from '../core/defaults'
import { consolidateIncome, incomeMetrics, parseTime, shiftHours } from '../core/income'
import { DEFAULT_RATES } from '../core/currency'

describe('horários', () => {
  it('converte HH:MM', () => {
    expect(parseTime('07:30')).toBe(450)
    expect(parseTime('24:00')).toBeNaN()
    expect(parseTime('abc')).toBeNaN()
  })
  it('desconta intervalos e trata virada da meia-noite', () => {
    expect(shiftHours('07:00', '17:00', 60)).toBe(9)
    expect(shiftHours('22:00', '06:00', 0)).toBe(8)
    expect(shiftHours('08:00', '08:30', 60)).toBe(0)
  })
})

describe('valor da hora', () => {
  it('exemplo do prompt: R$ 6.600/mês, seg–sex 7h–17h sem intervalo', () => {
    const src = newIncome('BRL', { amount: 6600, netAmount: 6600, startTime: '07:00', endTime: '17:00', breakMinutes: 0 })
    const m = incomeMetrics(src)
    const annualHours = 5 * WEEKS_PER_YEAR * 10
    expect(m.annualHours).toBeCloseTo(annualHours, 6)
    expect(m.hourly.net).toBeCloseTo((6600 * 12) / annualHours, 6) // ≈ 30,36
    expect(m.hourly.net).toBeCloseTo(30.36, 2)
    // um celular de R$ 7.000 custa ≈ 230,6 h
    expect(7000 / m.hourly.net).toBeCloseTo(230.6, 1)
  })

  it('não assume 4 semanas por mês', () => {
    const src = newIncome('BRL', { amount: 4000, netAmount: 4000, startTime: '08:00', endTime: '16:00', breakMinutes: 0 })
    const m = incomeMetrics(src)
    expect(m.annualHours / 12).toBeCloseTo(173.9, 1) // e não 160
  })

  it('considera 13º, 1/3 de férias, férias e feriados', () => {
    const base = newIncome('BRL', { amount: 5000, netAmount: 4000, startTime: '08:00', endTime: '17:00', breakMinutes: 60 })
    const clt = { ...base, paymentsPerYear: 13.33, vacationDaysPerYear: 22, holidaysPerYear: 10 }
    const a = incomeMetrics(base)
    const b = incomeMetrics(clt)
    expect(b.annualWorkDays).toBeCloseTo(5 * WEEKS_PER_YEAR - 32, 6)
    expect(b.hourly.net).toBeGreaterThan(a.hourly.net)
    expect(b.netAnnual).toBeCloseTo(4000 * 13.33, 6)
  })

  it('diferencia faturamento, lucro e líquido em empreendimentos', () => {
    const src = newIncome('BRL', { kind: 'business', amount: 10000, deductionRate: 6, monthlyExpenses: 4000, workDays: [6], startTime: '08:00', endTime: '14:00', breakMinutes: 0 })
    const m = incomeMetrics(src)
    expect(m.grossAnnual).toBe(120000)
    expect(m.operatingAnnual).toBe(72000)
    expect(m.netAnnual).toBeCloseTo(120000 * 0.94 - 48000, 6)
    expect(m.netKnown).toBe(true)
  })

  it('sinaliza premissa quando o líquido é desconhecido', () => {
    const m = incomeMetrics(newIncome('BRL', { amount: 3000 }))
    expect(m.netKnown).toBe(false)
    expect(m.netAnnual).toBe(m.grossAnnual)
    expect(m.assumptions.length).toBeGreaterThan(0)
  })

  it('renda por projeto usa horas por projeto, não o horário', () => {
    const m = incomeMetrics(newIncome('BRL', { period: 'project', amount: 2000, netAmount: 2000, projectsPerMonth: 2, hoursPerProject: 25 }))
    expect(m.annualHours).toBe(600)
    expect(m.hourly.net).toBeCloseTo(80, 6)
  })

  it('renda por hora e por dia', () => {
    const h = incomeMetrics(newIncome('BRL', { period: 'hour', amount: 100, netAmount: 100, startTime: '09:00', endTime: '13:00', breakMinutes: 0 }))
    expect(h.hourly.net).toBeCloseTo(100, 6)
    const d = incomeMetrics(newIncome('BRL', { period: 'day', amount: 400, netAmount: 400, startTime: '09:00', endTime: '17:00', breakMinutes: 0 }))
    expect(d.hourly.net).toBeCloseTo(50, 6)
  })

  it('consolida fontes com média ponderada pelas horas', () => {
    const a = newIncome('BRL', { amount: 100, netAmount: 100, period: 'hour', workDays: [1, 2, 3, 4, 5], startTime: '08:00', endTime: '16:00', breakMinutes: 0 })
    const b = newIncome('BRL', { amount: 50, netAmount: 50, period: 'hour', workDays: [6], startTime: '08:00', endTime: '16:00', breakMinutes: 0 })
    const c = consolidateIncome([a, b], 'BRL', DEFAULT_RATES)
    expect(c.hourlyNet).toBeCloseTo((100 * 5 + 50) / 6, 6)
    expect(c.workDaysPerWeek).toBeCloseTo(6, 6)
    expect(c.hoursPerWorkDay).toBeCloseTo(8, 6)
  })

  it('ignora fontes inativas e converte moedas', () => {
    const a = newIncome('USD', { amount: 1000, netAmount: 1000, period: 'month' })
    const b = newIncome('BRL', { amount: 9999, netAmount: 9999, active: false })
    const c = consolidateIncome([a, b], 'BRL', DEFAULT_RATES)
    expect(c.netMonthly).toBeCloseTo(1000 * DEFAULT_RATES.BRL, 6)
  })
})
