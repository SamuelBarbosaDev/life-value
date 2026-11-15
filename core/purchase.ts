import { DAYS_PER_YEAR, MONTHS_PER_YEAR, WEEKS_PER_YEAR } from './constants'
import type { IncomeReference } from './income'
import type { Recurrence } from './types'

export interface TimeCost {
  /** Horas de trabalho necessárias para pagar o valor (com a hora líquida). */
  workHours: number
  /** Dias de trabalho (jornadas) equivalentes. */
  workDays: number
  /** Dias corridos de renda líquida equivalentes (renda anual / 365,2425). */
  calendarDays: number
  /** Percentual da renda líquida mensal. */
  pctMonthlyIncome: number
  /** Percentual das horas de vida restantes estimadas (horas de trabalho / horas restantes). */
  pctRemainingLife: number | null
  /** Percentual das horas de trabalho restantes até a aposentadoria. */
  pctRemainingWork: number | null
  /** false quando não há renda configurada (não há como converter). */
  computable: boolean
}

/**
 * Converte um valor em dinheiro (na moeda-base) em tempo de vida.
 * horas = valor / valor líquido da hora
 */
export function moneyToTime(
  amount: number,
  ref: Pick<IncomeReference, 'hourlyNet' | 'hoursPerWorkDay' | 'netAnnual' | 'netMonthly' | 'annualHours'>,
  remainingLifeHours?: number,
  yearsToRetirement?: number,
): TimeCost {
  const computable = ref.hourlyNet > 0 && Number.isFinite(amount)
  if (!computable) {
    return { workHours: 0, workDays: 0, calendarDays: 0, pctMonthlyIncome: 0, pctRemainingLife: null, pctRemainingWork: null, computable: false }
  }
  const workHours = amount / ref.hourlyNet
  const remainingWorkHours = yearsToRetirement != null && yearsToRetirement > 0 ? ref.annualHours * yearsToRetirement : 0
  return {
    workHours,
    workDays: ref.hoursPerWorkDay > 0 ? workHours / ref.hoursPerWorkDay : 0,
    calendarDays: ref.netAnnual > 0 ? amount / (ref.netAnnual / DAYS_PER_YEAR) : 0,
    pctMonthlyIncome: ref.netMonthly > 0 ? (amount / ref.netMonthly) * 100 : 0,
    pctRemainingLife: remainingLifeHours && remainingLifeHours > 0 ? (workHours / remainingLifeHours) * 100 : null,
    pctRemainingWork: remainingWorkHours > 0 ? (workHours / remainingWorkHours) * 100 : null,
    computable,
  }
}

/** Quantas ocorrências por ano tem uma recorrência. */
export function occurrencesPerYear(r: Recurrence): number {
  switch (r) {
    case 'weekly':
      return WEEKS_PER_YEAR
    case 'monthly':
      return MONTHS_PER_YEAR
    case 'yearly':
      return 1
    default:
      return 0
  }
}

/** Custo anual de uma despesa recorrente. Para despesa única retorna 0. */
export function annualizedCost(amount: number, r: Recurrence): number {
  return amount * occurrencesPerYear(r)
}

/**
 * Parcela de um financiamento pela Tabela Price.
 * PMT = P · i / (1 − (1 + i)^−n); com i = 0, PMT = P / n.
 */
export function pmt(principal: number, monthlyRatePct: number, n: number): number {
  if (!(n > 0)) return 0
  const i = monthlyRatePct / 100
  if (Math.abs(i) < 1e-12) return principal / n
  return (principal * i) / (1 - Math.pow(1 + i, -n))
}

export interface InstallmentPlan {
  installments: number
  installmentAmount: number
  totalPaid: number
  /** Total pago − preço à vista. */
  interestCost: number
  /** Juros efetivos ao mês, quando calculáveis. */
  monthlyRatePct: number | null
}

/**
 * Plano de parcelamento. Se o valor da parcela for informado, ele prevalece;
 * caso contrário calcula pela Tabela Price com a taxa informada (0% = sem juros).
 */
export function installmentPlan(
  cashPrice: number,
  installments: number,
  installmentAmount?: number | null,
  monthlyRatePct?: number | null,
): InstallmentPlan {
  const n = Math.max(1, Math.round(installments || 1))
  const amount = installmentAmount != null && installmentAmount > 0
    ? installmentAmount
    : pmt(cashPrice, monthlyRatePct ?? 0, n)
  const totalPaid = amount * n
  const rate = installmentAmount != null && installmentAmount > 0
    ? impliedMonthlyRate(cashPrice, installmentAmount, n)
    : monthlyRatePct ?? 0
  return { installments: n, installmentAmount: amount, totalPaid, interestCost: totalPaid - cashPrice, monthlyRatePct: rate }
}

/** Taxa mensal implícita de uma série de parcelas (bisseção). */
export function impliedMonthlyRate(principal: number, installment: number, n: number): number | null {
  if (!(principal > 0 && installment > 0 && n > 0)) return null
  if (installment * n <= principal + 1e-9) return 0
  let lo = 0
  let hi = 1 // 100% a.m. — mais do que suficiente
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2
    if (pmt(principal, mid * 100, n) > installment) hi = mid
    else lo = mid
  }
  return ((lo + hi) / 2) * 100
}
