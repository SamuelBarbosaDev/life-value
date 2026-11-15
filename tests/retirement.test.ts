import { describe, expect, it } from 'vitest'
import { futureValue, impliedWithdrawalRate, monthsAssetsLast, monthsToTarget, presentValueOfWithdrawals, realAnnualRate, realMonthlyRate, requiredMonthlyContribution, retirementPlan, targetByMultiplier } from '../core/retirement'

describe('aposentadoria', () => {
  it('regra dos 300', () => {
    expect(targetByMultiplier(6600, 300)).toBe(1_980_000)
    expect(impliedWithdrawalRate(300)).toBeCloseTo(4, 9)
  })
  it('taxa real pela equação de Fisher', () => {
    expect(realAnnualRate(10, 4.5)).toBeCloseTo(1.1 / 1.045 - 1, 9)
    expect(realAnnualRate(10, 4.5, 15, 0.5)).toBeCloseTo((1 + 0.085 - 0.005) / 1.045 - 1, 9)
    expect(realMonthlyRate(0, 0)).toBe(0)
  })
  it('meses até a meta e aporte necessário são inversos', () => {
    const i = realMonthlyRate(10, 4)
    const n = monthsToTarget(50_000, 2_000, i, 1_000_000)
    expect(futureValue(50_000, 2_000, i, n)).toBeCloseTo(1_000_000, 0)
    const c = requiredMonthlyContribution(50_000, 1_000_000, i, 240)
    expect(futureValue(50_000, c, i, 240)).toBeCloseTo(1_000_000, 0)
  })
  it('casos de borda', () => {
    expect(monthsToTarget(10, 0, 0, 100)).toBe(Infinity)
    expect(monthsToTarget(100, 0, 0.01, 100)).toBe(0)
    expect(monthsToTarget(0, 100, 0, 1000)).toBe(10)
    expect(requiredMonthlyContribution(0, 1200, 0, 12)).toBe(100)
  })
  it('duração do patrimônio', () => {
    expect(monthsAssetsLast(1_000_000, 4_000, 0.005)).toBe(Infinity) // rende 5.000/mês
    expect(monthsAssetsLast(120_000, 1_000, 0)).toBe(120)
    const pv = presentValueOfWithdrawals(1_000, 0.004, 300)
    expect(monthsAssetsLast(pv, 1_000, 0.004)).toBeCloseTo(300, 6)
  })
  it('plano completo é coerente', () => {
    const r = retirementPlan({ age: 30, retirementAge: 60, desiredMonthlyIncome: 6600, currentAssets: 50_000, monthlyContribution: 1500, annualReturn: 10, annualInflation: 4.5, taxOnReturns: 15, annualFees: 0.5, multiplier: 300, lifeExpectancy: 80 })
    expect(r.target).toBe(1_980_000)
    expect(r.monthsToRetirement).toBe(360)
    expect(r.projection[0]!.real).toBe(50_000)
    expect(r.projection[0]!.age).toBe(30)
    expect(r.scenarios.map((s) => s.years)).toEqual([25, 30, 35, 40, 50])
    expect(r.scenarios[0]!.needed).toBeLessThan(r.scenarios[4]!.needed)
    expect(r.targetNominalAtRetirement).toBeGreaterThan(r.target)
  })
})
