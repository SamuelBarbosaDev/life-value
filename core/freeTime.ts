export type FreeTimeMethod = 'work' | 'custom'

export interface FreeTimeValue {
  hours: number
  /** Valor de referência de uma hora segundo o método escolhido. */
  rate: number
  /** Valor econômico equivalente (custo de oportunidade, não dinheiro gasto). */
  value: number
  method: FreeTimeMethod
  /** Método efetivamente usado (cai para 'work' se o valor personalizado não existir). */
  effectiveMethod: FreeTimeMethod
}

/** Valor de referência da hora livre. */
export function freeHourRate(method: FreeTimeMethod, hourlyNet: number, customValue: number | null): { rate: number; effective: FreeTimeMethod } {
  if (method === 'custom' && customValue != null && customValue >= 0) return { rate: customValue, effective: 'custom' }
  return { rate: Math.max(0, hourlyNet), effective: 'work' }
}

/** valor = horas × valor da hora (trabalho líquida ou personalizada). */
export function valueOfTime(hours: number, method: FreeTimeMethod, hourlyNet: number, customValue: number | null): FreeTimeValue {
  const { rate, effective } = freeHourRate(method, hourlyNet, customValue)
  const h = Math.max(0, hours)
  return { hours: h, rate, value: h * rate, method, effectiveMethod: effective }
}

/** Percentual do tempo livre semanal consumido. */
export function pctOfWeeklyFree(hours: number, weeklyFreeHours: number): number | null {
  if (!(weeklyFreeHours > 0)) return null
  return (hours / weeklyFreeHours) * 100
}

/** Quantas jornadas de trabalho a atividade representa. */
export function workdayEquivalent(hours: number, hoursPerWorkDay: number): number | null {
  if (!(hoursPerWorkDay > 0)) return null
  return hours / hoursPerWorkDay
}
