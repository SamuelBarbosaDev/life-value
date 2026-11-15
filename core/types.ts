/**
 * Modelos de dados do "Custo da Vida".
 * Todos os modelos são objetos JSON simples (sem classes) para facilitar
 * persistência local, exportação/importação e futura migração para um backend.
 */

export type CurrencyCode = 'BRL' | 'USD' | 'EUR' | 'BTC' | 'SATS'
/** Moedas com cotação própria; SATS deriva de BTC (1 BTC = 100.000.000 sats). */
export type RatedCurrency = Exclude<CurrencyCode, 'SATS'>

export type TimeUnit = 'decades' | 'years' | 'months' | 'days' | 'hours'
/** 0 = domingo … 6 = sábado (mesma convenção de Date.getDay()). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type ISODate = string // AAAA-MM-DD
export type ISODateTime = string

export interface Profile {
  name: string
  /** Opcional. Quando presente, a idade é calculada a partir dela. */
  birthDate: ISODate | null
  /** Usada quando não há data de nascimento. */
  age: number
  country: string
  currency: CurrencyCode
  /** Expectativa de vida em anos (hipótese estatística ajustável). */
  lifeExpectancy: number
  timeUnit: TimeUnit
  retirementAge: number
  /** Como valorizar uma hora de tempo livre. */
  freeTimeMethod: 'work' | 'custom'
  /** Valor personalizado da hora livre, na moeda do perfil. */
  freeHourValue: number | null
  /** Fonte de renda usada como padrão nas conversões ("all" = consolidado). */
  referenceIncomeId: string
}

export type IncomeKind = 'employment' | 'freelance' | 'business' | 'other'
export type IncomePeriod = 'month' | 'week' | 'day' | 'hour' | 'project'

export interface IncomeSource {
  id: string
  name: string
  kind: IncomeKind
  currency: CurrencyCode
  period: IncomePeriod
  /** Valor bruto (ou faturamento, no caso de empreendimento) por período. */
  amount: number
  /** Valor líquido por período, se conhecido. Tem prioridade sobre deductionRate. */
  netAmount: number | null
  /** Percentual de descontos/impostos sobre o bruto (0–100), se conhecido. */
  deductionRate: number | null
  /** Custos mensais da atividade (material, ferramentas, aluguel, etc.). */
  monthlyExpenses: number
  /** Pagamentos por ano quando period = 'month'. CLT ≈ 13,33 (13º + 1/3 de férias). */
  paymentsPerYear: number
  workDays: Weekday[]
  startTime: string // HH:MM
  endTime: string // HH:MM
  breakMinutes: number
  /** Horas efetivamente trabalhadas por dia, se diferente do horário. */
  hoursPerDayOverride: number | null
  /** Dias de trabalho (dias úteis) sem trabalho por ano: férias. */
  vacationDaysPerYear: number
  /** Feriados que caem em dias de trabalho, por ano. */
  holidaysPerYear: number
  /** Apenas para period = 'project'. */
  projectsPerMonth: number
  hoursPerProject: number
  active: boolean
  notes: string
}

export type EntryType =
  | 'purchase'
  | 'service'
  | 'activity'
  | 'obligation'
  | 'commute'
  | 'experience'
  | 'recurring'
  | 'other'

export type Recurrence = 'none' | 'weekly' | 'monthly' | 'yearly'
export type PaymentMethod = 'cash' | 'pix' | 'debit' | 'credit' | 'installments' | 'other'

/**
 * Registro único do diário. Compras, serviços, atividades de tempo livre
 * e qualquer outro acontecimento usam o mesmo modelo — assim nada é contado
 * duas vezes no painel.
 */
export interface Entry {
  id: string
  name: string
  description: string
  category: string
  type: EntryType
  /** Valor financeiro (à vista / por ocorrência). */
  amount: number | null
  currency: CurrencyCode
  /** Duração em minutos do tempo efetivamente vivido na atividade. */
  durationMinutes: number | null
  date: ISODate
  /** Fonte de renda de referência para o cálculo ("all" = consolidado, "" = padrão do perfil). */
  incomeSourceId: string
  paymentMethod: PaymentMethod | null
  installments: number | null
  installmentAmount: number | null
  /** Juros ao mês (%) quando parcelado e o valor da parcela não foi informado. */
  interestRateMonthly: number | null
  recurrence: Recurrence
  /** true = desejada, false = obrigação, null = não se aplica. */
  desired: boolean | null
  notes: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

export type CommuteMode = 'car' | 'motorcycle' | 'bus' | 'subway' | 'bike' | 'walk' | 'remote' | 'mixed' | 'other'

export interface CommuteScenario {
  id: string
  name: string
  mode: CommuteMode
  minutesToWork: number
  minutesFromWork: number
  daysPerWeek: number
  currency: CurrencyCode
  fuelMethod: 'monthly' | 'distance'
  fuelMonthly: number
  distanceKmRoundTrip: number
  kmPerLiter: number
  fuelPricePerLiter: number
  publicTransportPerDay: number
  parkingPerDay: number
  tollsPerDay: number
  otherMonthly: number
}

export interface CommuteState {
  scenarios: CommuteScenario[]
  /** Cenário considerado no seu dia a dia (usado na distribuição do tempo). */
  activeId: string | null
}

export interface Obligation {
  id: string
  name: string
  hoursPerWeek: number
}

export interface LifeSettings {
  sleepHoursPerDay: number
  obligations: Obligation[]
}

export interface RetirementPlan {
  currency: CurrencyCode
  desiredMonthlyIncome: number
  currentAssets: number
  contributionMode: 'amount' | 'percent'
  monthlyContribution: number
  /** Percentual da renda líquida mensal consolidada. */
  contributionPercent: number
  /** Rentabilidade nominal anual esperada (%). */
  annualReturn: number
  /** Inflação anual esperada (%). */
  annualInflation: number
  /** Imposto sobre rendimentos (%), aplicado de forma simplificada sobre o retorno. */
  taxOnReturns: number
  /** Taxas anuais (administração, custódia) em pontos percentuais. */
  annualFees: number
  multiplier: number
}

export interface CurrencySettings {
  /** Quantas unidades de cada moeda valem 1 USD. */
  perUSD: Record<RatedCurrency, number>
  updatedAt: ISODateTime | null
  source: 'default' | 'manual' | 'coingecko'
}

export interface AppMeta {
  createdAt: ISODateTime
  updatedAt: ISODateTime
  lastBackupAt: ISODateTime | null
  onboarded: boolean
  /** true enquanto os dados forem os dados de exemplo. */
  demo: boolean
}

export interface AppState {
  schemaVersion: number
  profile: Profile
  incomes: IncomeSource[]
  entries: Entry[]
  commute: CommuteState
  life: LifeSettings
  retirement: RetirementPlan
  currency: CurrencySettings
  meta: AppMeta
}
