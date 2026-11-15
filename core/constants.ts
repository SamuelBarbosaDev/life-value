/**
 * Constantes de calendário. Nunca assumimos que um mês tem 4 semanas.
 * Usamos o ano gregoriano médio (365,2425 dias), que já incorpora os anos bissextos.
 */
export const DAYS_PER_YEAR = 365.2425
export const WEEKS_PER_YEAR = DAYS_PER_YEAR / 7 // ≈ 52,1775
export const MONTHS_PER_YEAR = 12
export const WEEKS_PER_MONTH = WEEKS_PER_YEAR / MONTHS_PER_YEAR // ≈ 4,348125
export const DAYS_PER_MONTH = DAYS_PER_YEAR / MONTHS_PER_YEAR // ≈ 30,436875
export const HOURS_PER_DAY = 24
export const HOURS_PER_WEEK = 168
export const HOURS_PER_YEAR = DAYS_PER_YEAR * HOURS_PER_DAY // ≈ 8765,82
export const HOURS_PER_MONTH = HOURS_PER_YEAR / MONTHS_PER_YEAR // ≈ 730,485

export const SCHEMA_VERSION = 1
