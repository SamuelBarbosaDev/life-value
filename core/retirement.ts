import { MONTHS_PER_YEAR } from './constants'

/**
 * Taxa REAL mensal equivalente.
 * retorno líquido nominal = r · (1 − imposto) − taxas
 * retorno real anual      = (1 + líquido) / (1 + inflação) − 1   (equação de Fisher)
 * taxa mensal             = (1 + real)^(1/12) − 1
 * Todos os parâmetros em %.
 */
export function realMonthlyRate(annualReturnPct: number, inflationPct: number, taxPct = 0, feesPct = 0): number {
  const r = annualReturnPct / 100
  const net = r * (1 - Math.min(100, Math.max(0, taxPct)) / 100) - feesPct / 100
  const real = (1 + net) / (1 + inflationPct / 100) - 1
  if (real <= -1) return -1
  return Math.pow(1 + real, 1 / MONTHS_PER_YEAR) - 1
}

export function realAnnualRate(annualReturnPct: number, inflationPct: number, taxPct = 0, feesPct = 0): number {
  return Math.pow(1 + realMonthlyRate(annualReturnPct, inflationPct, taxPct, feesPct), MONTHS_PER_YEAR) - 1
}

/** Meta simplificada: renda mensal desejada × multiplicador. */
export function targetByMultiplier(monthlyIncome: number, multiplier: number): number {
  return Math.max(0, monthlyIncome) * Math.max(0, multiplier)
}

/** Taxa de retirada anual implícita no multiplicador: 12 / M (300× ⇒ 4% a.a.). */
export function impliedWithdrawalRate(multiplier: number): number {
  return multiplier > 0 ? (MONTHS_PER_YEAR / multiplier) * 100 : 0
}

/** Valor futuro com aportes mensais no fim de cada mês. */
export function futureValue(p0: number, monthly: number, i: number, months: number): number {
  if (Math.abs(i) < 1e-12) return p0 + monthly * months
  const g = Math.pow(1 + i, months)
  return p0 * g + monthly * ((g - 1) / i)
}

/**
 * Meses para atingir a meta T.
 * n = ln((T·i + C) / (P0·i + C)) / ln(1 + i); com i = 0, n = (T − P0) / C.
 * Retorna Infinity se a meta for inalcançável com os parâmetros.
 */
export function monthsToTarget(p0: number, monthly: number, i: number, target: number): number {
  if (p0 >= target) return 0
  if (Math.abs(i) < 1e-12) return monthly > 0 ? (target - p0) / monthly : Infinity
  const num = target * i + monthly
  const den = p0 * i + monthly
  if (den <= 0 || num / den <= 0) return Infinity
  const n = Math.log(num / den) / Math.log(1 + i)
  return Number.isFinite(n) && n >= 0 ? n : Infinity
}

/**
 * Aporte mensal necessário para atingir T em n meses.
 * C = (T − P0·(1+i)^n) · i / ((1+i)^n − 1); com i = 0, C = (T − P0) / n.
 */
export function requiredMonthlyContribution(p0: number, target: number, i: number, months: number): number {
  if (!(months > 0)) return Infinity
  if (Math.abs(i) < 1e-12) return Math.max(0, (target - p0) / months)
  const g = Math.pow(1 + i, months)
  return Math.max(0, ((target - p0 * g) * i) / (g - 1))
}

/**
 * Patrimônio necessário para retirar W por mês durante n meses (valor presente de anuidade).
 * PV = W · (1 − (1+i)^−n) / i
 */
export function presentValueOfWithdrawals(monthly: number, i: number, months: number): number {
  if (Math.abs(i) < 1e-12) return monthly * months
  return (monthly * (1 - Math.pow(1 + i, -months))) / i
}

/**
 * Por quantos meses um patrimônio P sustenta retiradas mensais W.
 * Se P·i ≥ W o patrimônio é perpétuo (Infinity).
 * n = −ln(1 − P·i / W) / ln(1 + i)
 */
export function monthsAssetsLast(p: number, monthly: number, i: number): number {
  if (!(monthly > 0)) return Infinity
  if (p <= 0) return 0
  if (Math.abs(i) < 1e-12) return p / monthly
  if (i > 0 && p * i >= monthly) return Infinity
  const x = 1 - (p * i) / monthly
  if (x <= 0) return Infinity
  return -Math.log(x) / Math.log(1 + i)
}

export interface RetirementInput {
  age: number
  retirementAge: number
  desiredMonthlyIncome: number
  currentAssets: number
  monthlyContribution: number
  annualReturn: number
  annualInflation: number
  taxOnReturns: number
  annualFees: number
  multiplier: number
  /** Expectativa de vida, para avaliar se o patrimônio dura até lá. */
  lifeExpectancy: number
}

export interface ProjectionPoint {
  age: number
  /** Patrimônio em valores de hoje (real). */
  real: number
  /** Patrimônio em valores nominais da época. */
  nominal: number
  phase: 'accumulation' | 'withdrawal'
}

export interface RetirementResult {
  monthlyRealRate: number
  annualRealRate: number
  target: number
  /** Meta em valores nominais na data da aposentadoria (corrigida pela inflação). */
  targetNominalAtRetirement: number
  remaining: number
  monthsToRetirement: number
  requiredContribution: number
  monthsToGoal: number
  ageAtGoal: number | null
  projectedAtRetirement: number
  /** Duração do patrimônio-meta com as retiradas desejadas. */
  monthsTargetLasts: number
  /** Duração do patrimônio projetado na idade de aposentadoria. */
  monthsProjectedLasts: number
  withdrawalRate: number
  /** Patrimônio necessário para durar até a expectativa de vida. */
  neededToExpectancy: number
  scenarios: { years: number; needed: number; multiplierEquivalent: number }[]
  projection: ProjectionPoint[]
}

export function retirementPlan(input: RetirementInput, scenarioYears: number[] = [25, 30, 35, 40, 50]): RetirementResult {
  const i = realMonthlyRate(input.annualReturn, input.annualInflation, input.taxOnReturns, input.annualFees)
  const inflM = Math.pow(1 + input.annualInflation / 100, 1 / MONTHS_PER_YEAR) - 1
  const target = targetByMultiplier(input.desiredMonthlyIncome, input.multiplier)
  const monthsToRetirement = Math.max(0, (input.retirementAge - input.age) * MONTHS_PER_YEAR)
  const monthsToGoal = monthsToTarget(input.currentAssets, input.monthlyContribution, i, target)
  const projectedAtRetirement = futureValue(input.currentAssets, input.monthlyContribution, i, monthsToRetirement)
  const W = input.desiredMonthlyIncome
  const yearsAfter = Math.max(0, input.lifeExpectancy - Math.max(input.age, input.retirementAge))

  // Série anual: acumulação até a aposentadoria, depois retiradas (tudo em valores de hoje).
  const projection: ProjectionPoint[] = []
  const endAge = Math.max(input.retirementAge, input.lifeExpectancy, input.age) + 5
  let p = input.currentAssets
  for (let m = 0, age = input.age; age <= endAge + 1e-9; m++) {
    if (m % MONTHS_PER_YEAR === 0) {
      projection.push({
        age: Math.round(age * 10) / 10,
        real: p,
        nominal: p * Math.pow(1 + inflM, m),
        phase: m < monthsToRetirement ? 'accumulation' : 'withdrawal',
      })
    }
    if (m < monthsToRetirement) p = p * (1 + i) + input.monthlyContribution
    else p = Math.max(0, p * (1 + i) - W)
    age = input.age + (m + 1) / MONTHS_PER_YEAR
    if (projection.length > 120) break
  }

  return {
    monthlyRealRate: i,
    annualRealRate: Math.pow(1 + i, MONTHS_PER_YEAR) - 1,
    target,
    targetNominalAtRetirement: target * Math.pow(1 + inflM, monthsToRetirement),
    remaining: Math.max(0, target - input.currentAssets),
    monthsToRetirement,
    requiredContribution: monthsToRetirement > 0 ? requiredMonthlyContribution(input.currentAssets, target, i, monthsToRetirement) : Infinity,
    monthsToGoal,
    ageAtGoal: Number.isFinite(monthsToGoal) ? input.age + monthsToGoal / MONTHS_PER_YEAR : null,
    projectedAtRetirement,
    monthsTargetLasts: monthsAssetsLast(target, W, i),
    monthsProjectedLasts: monthsAssetsLast(projectedAtRetirement, W, i),
    withdrawalRate: impliedWithdrawalRate(input.multiplier),
    neededToExpectancy: presentValueOfWithdrawals(W, i, yearsAfter * MONTHS_PER_YEAR),
    scenarios: scenarioYears.map((years) => {
      const needed = presentValueOfWithdrawals(W, i, years * MONTHS_PER_YEAR)
      return { years, needed, multiplierEquivalent: W > 0 ? needed / W : 0 }
    }),
    projection,
  }
}
