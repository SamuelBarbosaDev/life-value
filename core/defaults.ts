import { SCHEMA_VERSION } from './constants'
import { defaultCurrencySettings } from './currency'
import type { AppState, CommuteScenario, CurrencyCode, Entry, IncomeSource, Obligation, Profile, RetirementPlan } from './types'

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const nowISO = () => new Date().toISOString()
export function todayISO(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/**
 * Expectativa de vida AO NASCER, por país — hipótese estatística aproximada,
 * não uma previsão individual. Quem já chegou à idade adulta tem, em média,
 * expectativa um pouco maior que a "ao nascer".
 */
export const LIFE_EXPECTANCY: Record<string, { label: string; male: number; total: number; source: string }> = {
  BR: { label: 'Brasil', male: 73.1, total: 76.4, source: 'IBGE, Tábua de Mortalidade 2023' },
  PT: { label: 'Portugal', male: 78.4, total: 81.2, source: 'INE Portugal, 2021–2023' },
  US: { label: 'Estados Unidos', male: 75.8, total: 78.4, source: 'CDC/NCHS, 2023' },
  ES: { label: 'Espanha', male: 81.1, total: 83.8, source: 'INE Espanha, 2023' },
  OTHER: { label: 'Outro país', male: 71, total: 73, source: 'Média mundial aproximada (ONU/OMS)' },
}

export function suggestedLifeExpectancy(country: string): number {
  return (LIFE_EXPECTANCY[country] ?? LIFE_EXPECTANCY.OTHER!).male
}

export function defaultProfile(): Profile {
  return {
    name: '',
    birthDate: null,
    age: 30,
    country: 'BR',
    currency: 'BRL',
    lifeExpectancy: suggestedLifeExpectancy('BR'),
    timeUnit: 'years',
    retirementAge: 65,
    freeTimeMethod: 'work',
    freeHourValue: null,
    referenceIncomeId: 'all',
  }
}

export function newIncome(currency: CurrencyCode = 'BRL', partial: Partial<IncomeSource> = {}): IncomeSource {
  return {
    id: uid(),
    name: '',
    kind: 'employment',
    currency,
    period: 'month',
    amount: 0,
    netAmount: null,
    deductionRate: null,
    monthlyExpenses: 0,
    paymentsPerYear: 12,
    workDays: [1, 2, 3, 4, 5],
    startTime: '08:00',
    endTime: '17:00',
    breakMinutes: 60,
    hoursPerDayOverride: null,
    vacationDaysPerYear: 0,
    holidaysPerYear: 0,
    projectsPerMonth: 1,
    hoursPerProject: 10,
    active: true,
    notes: '',
    ...partial,
  }
}

export function newEntry(currency: CurrencyCode = 'BRL', partial: Partial<Entry> = {}): Entry {
  const t = nowISO()
  return {
    id: uid(),
    name: '',
    description: '',
    category: '',
    type: 'purchase',
    amount: null,
    currency,
    durationMinutes: null,
    date: todayISO(),
    incomeSourceId: '',
    paymentMethod: null,
    installments: null,
    installmentAmount: null,
    interestRateMonthly: null,
    recurrence: 'none',
    desired: null,
    notes: '',
    createdAt: t,
    updatedAt: t,
    ...partial,
  }
}

export function newCommuteScenario(currency: CurrencyCode = 'BRL', partial: Partial<CommuteScenario> = {}): CommuteScenario {
  return {
    id: uid(),
    name: 'Presencial',
    mode: 'car',
    minutesToWork: 40,
    minutesFromWork: 40,
    daysPerWeek: 5,
    currency,
    fuelMethod: 'distance',
    fuelMonthly: 0,
    distanceKmRoundTrip: 30,
    kmPerLiter: 10,
    fuelPricePerLiter: 6,
    publicTransportPerDay: 0,
    parkingPerDay: 0,
    tollsPerDay: 0,
    otherMonthly: 0,
    ...partial,
  }
}

export function newObligation(partial: Partial<Obligation> = {}): Obligation {
  return { id: uid(), name: '', hoursPerWeek: 1, ...partial }
}

export function defaultRetirement(currency: CurrencyCode = 'BRL'): RetirementPlan {
  return {
    currency,
    desiredMonthlyIncome: 0,
    currentAssets: 0,
    contributionMode: 'amount',
    monthlyContribution: 0,
    contributionPercent: 10,
    annualReturn: 10,
    annualInflation: 4.5,
    taxOnReturns: 15,
    annualFees: 0.5,
    multiplier: 300,
  }
}

export const DEFAULT_CATEGORIES = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Tecnologia',
  'Saúde',
  'Educação',
  'Lazer',
  'Viagem',
  'Roupas',
  'Assinaturas',
  'Presentes',
  'Família',
  'Casa',
  'Serviços',
  'Trabalho',
  'Outros',
]

export function defaultState(): AppState {
  const t = nowISO()
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: defaultProfile(),
    incomes: [],
    entries: [],
    commute: { scenarios: [], activeId: null },
    life: {
      sleepHoursPerDay: 8,
      obligations: [],
    },
    retirement: defaultRetirement(),
    currency: defaultCurrencySettings(),
    meta: { createdAt: t, updatedAt: t, lastBackupAt: null, onboarded: false, demo: false },
  }
}

/**
 * Dados de EXEMPLO — usados apenas quando o usuário escolhe "explorar com exemplo".
 * A interface exibe um aviso permanente enquanto meta.demo = true.
 */
export function demoState(): AppState {
  const s = defaultState()
  s.profile = { ...s.profile, name: 'Exemplo', age: 32, lifeExpectancy: 76, retirementAge: 62 }
  const job = newIncome('BRL', {
    name: 'Programador (CLT)',
    kind: 'employment',
    amount: 8500,
    netAmount: 6600,
    paymentsPerYear: 13.33,
    workDays: [1, 2, 3, 4, 5],
    startTime: '07:00',
    endTime: '17:00',
    breakMinutes: 60,
    vacationDaysPerYear: 22,
    holidaysPerYear: 9,
  })
  const wood = newIncome('BRL', {
    name: 'Marcenaria',
    kind: 'business',
    amount: 3000,
    deductionRate: 6,
    monthlyExpenses: 1100,
    workDays: [6],
    startTime: '08:00',
    endTime: '14:00',
    breakMinutes: 0,
  })
  s.incomes = [job, wood]
  const d = (offset: number) => {
    const x = new Date()
    x.setDate(x.getDate() - offset)
    return todayISO(x)
  }
  s.entries = [
    newEntry('BRL', { name: 'Celular novo', type: 'purchase', category: 'Tecnologia', amount: 7000, date: d(3), paymentMethod: 'installments', installments: 10, interestRateMonthly: 0, desired: true }),
    newEntry('BRL', { name: 'Streaming', type: 'recurring', category: 'Assinaturas', amount: 55.9, recurrence: 'monthly', date: d(10), paymentMethod: 'credit', desired: true }),
    newEntry('BRL', { name: 'Churrasco com a família', type: 'experience', category: 'Família', amount: 180, durationMinutes: 300, date: d(6), desired: true }),
    newEntry('BRL', { name: 'Evento obrigatório no sábado', type: 'obligation', category: 'Trabalho', amount: 60, durationMinutes: 240, date: d(13), desired: false }),
    newEntry('BRL', { name: 'Jantar fora', type: 'service', category: 'Alimentação', amount: 240, durationMinutes: 120, date: d(35), desired: true }),
    newEntry('BRL', { name: 'Tênis de corrida', type: 'purchase', category: 'Roupas', amount: 650, date: d(48), paymentMethod: 'pix', desired: true }),
  ]
  const car = newCommuteScenario('BRL', { name: 'Presencial (carro)', parkingPerDay: 15 })
  const remote = newCommuteScenario('BRL', { name: 'Remoto', mode: 'remote', minutesToWork: 0, minutesFromWork: 0, daysPerWeek: 0, distanceKmRoundTrip: 0, parkingPerDay: 0 })
  const hybrid = newCommuteScenario('BRL', { name: 'Híbrido (3 dias)', daysPerWeek: 3, parkingPerDay: 15 })
  s.commute = { scenarios: [car, hybrid, remote], activeId: car.id }
  s.life.obligations = [newObligation({ name: 'Tarefas domésticas', hoursPerWeek: 7 }), newObligation({ name: 'Refeições e higiene', hoursPerWeek: 14 })]
  s.retirement = { ...s.retirement, desiredMonthlyIncome: 6600, currentAssets: 85000, monthlyContribution: 1200 }
  s.meta = { ...s.meta, onboarded: true, demo: true }
  return s
}
