import { describe, expect, it } from 'vitest'
import { convert, DEFAULT_RATES, rateInBase, ratesFromCoinGecko, setRateFromBase } from '../core/currency'
import { newEntry } from '../core/defaults'
import { entryCost, filterEntries, groupTotals, isoWeekKey } from '../core/journal'
import type { IncomeReference } from '../core/income'
import { formatHours, formatMonths } from '../core/format'

const ref: IncomeReference = { id: 'all', label: 'x', hourlyNet: 40, hourlyGross: 50, hoursPerWorkDay: 8, netAnnual: 80000, netMonthly: 6666.67, annualHours: 2000, annualWorkDays: 250, avgWeeklyHours: 38, netKnown: true, workedFraction: 1, workDaysPerWeek: 5 }
const ctx = { refFor: () => ref, toBase: (a: number) => a, timeHourValue: (r: IncomeReference) => r.hourlyNet }

describe('moedas', () => {
  it('converte e trata sats', () => {
    expect(convert(1, 'USD', 'BRL', DEFAULT_RATES)).toBeCloseTo(5.4, 9)
    expect(convert(1, 'BTC', 'SATS', DEFAULT_RATES)).toBeCloseTo(100_000_000, 3)
    expect(convert(5.4, 'BRL', 'USD', DEFAULT_RATES)).toBeCloseTo(1, 9)
  })
  it('edita taxa a partir da moeda-base', () => {
    const r = setRateFromBase('EUR', 'BRL', 6, DEFAULT_RATES)
    expect(rateInBase('EUR', 'BRL', r)).toBeCloseTo(6, 9)
    const u = setRateFromBase('USD', 'BRL', 5, DEFAULT_RATES)
    expect(rateInBase('USD', 'BRL', u)).toBeCloseTo(5, 9)
    expect(rateInBase('EUR', 'BRL', u)).toBeCloseTo(rateInBase('EUR', 'BRL', DEFAULT_RATES), 9)
  })
  it('lê CoinGecko', () => {
    const r = ratesFromCoinGecko({ bitcoin: { usd: 100000, brl: 550000, eur: 92000 } })!
    expect(r.BRL).toBeCloseTo(5.5, 9)
    expect(r.BTC).toBeCloseTo(0.00001, 12)
    expect(ratesFromCoinGecko({})).toBeNull()
  })
})

describe('diário', () => {
  it('tempo de vida = trabalhar para pagar + tempo vivido', () => {
    const c = entryCost(newEntry('BRL', { amount: 400, durationMinutes: 180 }), ctx)
    expect(c.workHours).toBe(10)
    expect(c.durationHours).toBe(3)
    expect(c.lifeHours).toBe(13)
    expect(c.opportunityValue).toBe(120)
  })
  it('parcelado usa o total pago', () => {
    const c = entryCost(newEntry('BRL', { amount: 1000, paymentMethod: 'installments', installments: 10, installmentAmount: 120 }), ctx)
    expect(c.totalPaid).toBe(1200)
    expect(c.interestCost).toBe(200)
    expect(c.workHours).toBe(30)
  })
  it('filtra e pesquisa sem acentos', () => {
    const list = [newEntry('BRL', { name: 'Câmera', type: 'purchase', date: '2026-01-10' }), newEntry('BRL', { name: 'Reunião', type: 'obligation', desired: false, date: '2026-02-01' })]
    expect(filterEntries(list, { q: 'camera' })).toHaveLength(1)
    expect(filterEntries(list, { types: ['obligation'] })[0]!.name).toBe('Reunião')
    expect(filterEntries(list, { from: '2026-01-15' })).toHaveLength(1)
    expect(filterEntries(list, { desired: 'obligation' })).toHaveLength(1)
  })
  it('agrupa por período', () => {
    const items = [
      newEntry('BRL', { amount: 40, date: '2026-03-01' }),
      newEntry('BRL', { amount: 80, date: '2026-03-20' }),
      newEntry('BRL', { amount: 40, date: '2025-12-31' }),
    ].map((entry) => ({ entry, cost: entryCost(entry, ctx) }))
    const m = groupTotals(items, 'month')
    expect(m[0]).toMatchObject({ key: '2026-03', count: 2, amount: 120, workHours: 3 })
    expect(groupTotals(items, 'year').map((x) => x.key)).toEqual(['2026', '2025'])
  })
  it('semana ISO', () => {
    expect(isoWeekKey('2026-01-01')).toBe('2026-W01')
    expect(isoWeekKey('2027-01-01')).toBe('2026-W53')
  })
})

describe('formatação', () => {
  it('horas e meses', () => {
    expect(formatHours(1.5)).toBe('1 h 30 min')
    expect(formatHours(0.25)).toBe('15 min')
    expect(formatMonths(14)).toBe('1 ano e 2 meses')
    expect(formatMonths(Infinity)).toContain('nunca')
  })
})

import { parseLocaleNumber } from '../core/format'
describe('entrada numérica', () => {
  it('aceita formatos pt-BR e internacional', () => {
    expect(parseLocaleNumber('7.000,50')).toBe(7000.5)
    expect(parseLocaleNumber('7000,5')).toBe(7000.5)
    expect(parseLocaleNumber('7000.5')).toBe(7000.5)
    expect(parseLocaleNumber('1.000.000')).toBe(1000000)
    expect(parseLocaleNumber('1,000.25')).toBe(1000.25)
    expect(parseLocaleNumber('R$ 6.600')).toBe(6600)
    expect(parseLocaleNumber('')).toBeNull()
    expect(parseLocaleNumber('abc')).toBeNaN()
  })
})
