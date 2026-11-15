import { z } from 'zod'
import { SCHEMA_VERSION } from '../core/constants'
import { defaultState } from '../core/defaults'
import type { AppState } from '../core/types'

/**
 * Esquema de validação usado na importação de backups e na leitura do armazenamento local.
 * Campos ausentes recebem valores padrão (compatibilidade com versões futuras/antigas);
 * tipos incorretos fazem a importação falhar com mensagem clara.
 */
const currency = z.enum(['BRL', 'USD', 'EUR', 'BTC', 'SATS'])
const num = z.number().finite()
const nnum = num.nullable()
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data inválida (use AAAA-MM-DD)')
const time = z.string().regex(/^\d{1,2}:\d{2}$/, 'horário inválido (use HH:MM)')
const weekday = z.number().int().min(0).max(6)

const d = defaultState()

const profile = z.object({
  name: z.string().max(120).default(''),
  birthDate: isoDate.nullable().default(null),
  age: num.min(0).max(130).default(d.profile.age),
  country: z.string().max(10).default(d.profile.country),
  currency: currency.default('BRL'),
  lifeExpectancy: num.min(1).max(130).default(d.profile.lifeExpectancy),
  timeUnit: z.enum(['decades', 'years', 'months', 'days', 'hours']).default('years'),
  retirementAge: num.min(0).max(130).default(d.profile.retirementAge),
  freeTimeMethod: z.enum(['work', 'custom']).default('work'),
  freeHourValue: nnum.default(null),
  referenceIncomeId: z.string().default('all'),
})

const income = z.object({
  id: z.string().min(1),
  name: z.string().max(120),
  kind: z.enum(['employment', 'freelance', 'business', 'other']).default('employment'),
  currency: currency.default('BRL'),
  period: z.enum(['month', 'week', 'day', 'hour', 'project']).default('month'),
  amount: num.min(0),
  netAmount: nnum.default(null),
  deductionRate: num.min(0).max(100).nullable().default(null),
  monthlyExpenses: num.min(0).default(0),
  paymentsPerYear: num.min(0).max(60).default(12),
  workDays: z.array(weekday).default([1, 2, 3, 4, 5]),
  startTime: time.default('08:00'),
  endTime: time.default('17:00'),
  breakMinutes: num.min(0).max(1440).default(0),
  hoursPerDayOverride: num.min(0).max(24).nullable().default(null),
  vacationDaysPerYear: num.min(0).max(366).default(0),
  holidaysPerYear: num.min(0).max(366).default(0),
  projectsPerMonth: num.min(0).default(1),
  hoursPerProject: num.min(0).default(0),
  active: z.boolean().default(true),
  notes: z.string().default(''),
})

const entry = z.object({
  id: z.string().min(1),
  name: z.string().max(200),
  description: z.string().default(''),
  category: z.string().default(''),
  type: z.enum(['purchase', 'service', 'activity', 'obligation', 'commute', 'experience', 'recurring', 'other']).default('other'),
  amount: nnum.default(null),
  currency: currency.default('BRL'),
  durationMinutes: num.min(0).nullable().default(null),
  date: isoDate,
  incomeSourceId: z.string().default(''),
  paymentMethod: z.enum(['cash', 'pix', 'debit', 'credit', 'installments', 'other']).nullable().default(null),
  installments: num.min(0).nullable().default(null),
  installmentAmount: nnum.default(null),
  interestRateMonthly: nnum.default(null),
  recurrence: z.enum(['none', 'weekly', 'monthly', 'yearly']).default('none'),
  desired: z.boolean().nullable().default(null),
  notes: z.string().default(''),
  createdAt: z.string().default(() => new Date().toISOString()),
  updatedAt: z.string().default(() => new Date().toISOString()),
})

const scenario = z.object({
  id: z.string().min(1),
  name: z.string(),
  mode: z.enum(['car', 'motorcycle', 'bus', 'subway', 'bike', 'walk', 'remote', 'mixed', 'other']).default('other'),
  minutesToWork: num.min(0).default(0),
  minutesFromWork: num.min(0).default(0),
  daysPerWeek: num.min(0).max(7).default(5),
  currency: currency.default('BRL'),
  fuelMethod: z.enum(['monthly', 'distance']).default('monthly'),
  fuelMonthly: num.min(0).default(0),
  distanceKmRoundTrip: num.min(0).default(0),
  kmPerLiter: num.min(0).default(0),
  fuelPricePerLiter: num.min(0).default(0),
  publicTransportPerDay: num.min(0).default(0),
  parkingPerDay: num.min(0).default(0),
  tollsPerDay: num.min(0).default(0),
  otherMonthly: num.min(0).default(0),
})

const retirement = z.object({
  currency: currency.default('BRL'),
  desiredMonthlyIncome: num.min(0).default(0),
  currentAssets: num.min(0).default(0),
  contributionMode: z.enum(['amount', 'percent']).default('amount'),
  monthlyContribution: num.min(0).default(0),
  contributionPercent: num.min(0).max(100).default(10),
  annualReturn: num.min(-100).max(1000).default(d.retirement.annualReturn),
  annualInflation: num.min(-50).max(1000).default(d.retirement.annualInflation),
  taxOnReturns: num.min(0).max(100).default(d.retirement.taxOnReturns),
  annualFees: num.min(0).max(100).default(d.retirement.annualFees),
  multiplier: num.min(1).max(10000).default(300),
})

const positive = num.positive()

export const appStateSchema = z.object({
  schemaVersion: z.number().int().min(1).max(SCHEMA_VERSION, 'backup criado por uma versão mais nova do aplicativo'),
  profile,
  incomes: z.array(income).default([]),
  entries: z.array(entry).default([]),
  commute: z.object({ scenarios: z.array(scenario).default([]), activeId: z.string().nullable().default(null) }).default({ scenarios: [], activeId: null }),
  life: z.object({
    sleepHoursPerDay: num.min(0).max(24).default(8),
    obligations: z.array(z.object({ id: z.string().min(1), name: z.string(), hoursPerWeek: num.min(0).max(168) })).default([]),
  }).default({ sleepHoursPerDay: 8, obligations: [] }),
  retirement: retirement.default(d.retirement),
  currency: z.object({
    perUSD: z.object({ USD: positive, BRL: positive, EUR: positive, BTC: positive }),
    updatedAt: z.string().nullable().default(null),
    source: z.enum(['default', 'manual', 'coingecko']).default('manual'),
  }).default(d.currency),
  meta: z.object({
    createdAt: z.string().default(() => new Date().toISOString()),
    updatedAt: z.string().default(() => new Date().toISOString()),
    lastBackupAt: z.string().nullable().default(null),
    onboarded: z.boolean().default(true),
    demo: z.boolean().default(false),
  }).default({ createdAt: d.meta.createdAt, updatedAt: d.meta.updatedAt, lastBackupAt: null, onboarded: true, demo: false }),
})

/** Formato do arquivo exportado. */
export const BACKUP_APP_ID = 'custo-da-vida'

export interface BackupFile {
  app: typeof BACKUP_APP_ID
  exportedAt: string
  data: AppState
}

export type ParseResult = { ok: true; state: AppState; warnings: string[] } | { ok: false; errors: string[] }

/** Migrações entre versões do esquema (vazio enquanto só existe a v1). */
function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  return raw
}

export function parseState(raw: unknown): ParseResult {
  if (!raw || typeof raw !== 'object') return { ok: false, errors: ['O conteúdo não é um objeto JSON.'] }
  const result = appStateSchema.safeParse(migrate(raw as Record<string, unknown>))
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.slice(0, 8).map((i) => `${i.path.join('.') || '(raiz)'}: ${i.message}`),
    }
  }
  const state = result.data as AppState
  const warnings: string[] = []
  const ids = new Set(state.incomes.map((i) => i.id))
  for (const e of state.entries) {
    if (e.incomeSourceId && e.incomeSourceId !== 'all' && !ids.has(e.incomeSourceId)) {
      e.incomeSourceId = ''
      warnings.push(`Registro "${e.name}" apontava para uma fonte de renda inexistente; passou a usar a referência padrão.`)
    }
  }
  if (state.profile.referenceIncomeId !== 'all' && !ids.has(state.profile.referenceIncomeId)) state.profile.referenceIncomeId = 'all'
  if (state.commute.activeId && !state.commute.scenarios.some((s) => s.id === state.commute.activeId)) state.commute.activeId = state.commute.scenarios[0]?.id ?? null
  return { ok: true, state, warnings }
}

/** Lê o texto de um arquivo de backup (aceita o envelope { app, data } ou o estado puro). */
export function parseBackupText(text: string): ParseResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['Arquivo não é um JSON válido.'] }
  }
  const obj = json as Partial<BackupFile> | null
  if (obj && typeof obj === 'object' && 'app' in obj) {
    if (obj.app !== BACKUP_APP_ID) return { ok: false, errors: ['Este arquivo não é um backup do Custo da Vida.'] }
    return parseState(obj.data)
  }
  return parseState(json)
}

export function buildBackup(state: AppState, exportedAt = new Date().toISOString()): BackupFile {
  return { app: BACKUP_APP_ID, exportedAt, data: state }
}
