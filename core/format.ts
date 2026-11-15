import { CURRENCIES } from './currency'
import type { CurrencyCode, TimeUnit } from './types'

const LOCALE = 'pt-BR'

export function formatNumber(value: number, maxDecimals = 1, minDecimals = 0): string {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: maxDecimals, minimumFractionDigits: minDecimals }).format(value)
}

export function formatMoney(value: number, currency: CurrencyCode, opts: { compact?: boolean } = {}): string {
  if (!Number.isFinite(value)) return '—'
  if (currency === 'SATS') return `${formatNumber(Math.round(value), 0)} sats`
  if (currency === 'BTC') {
    const abs = Math.abs(value)
    const decimals = abs >= 1 ? 4 : abs >= 0.01 ? 6 : 8
    return `₿ ${formatNumber(value, decimals, Math.min(decimals, 2))}`
  }
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    notation: opts.compact && Math.abs(value) >= 100_000 ? 'compact' : 'standard',
    maximumFractionDigits: opts.compact && Math.abs(value) >= 100_000 ? 1 : 2,
  }).format(value)
}

export function formatPercent(value: number | null | undefined, decimals = 1): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const d = Math.abs(value) < 0.1 && value !== 0 ? 3 : Math.abs(value) < 1 && value !== 0 ? 2 : decimals
  return `${formatNumber(value, d)}%`
}

/** "3 h 25 min", "45 min", "12.430 h". */
export function formatHours(hours: number): string {
  if (!Number.isFinite(hours)) return '—'
  const neg = hours < 0
  const h = Math.abs(hours)
  if (h >= 100) return `${neg ? '−' : ''}${formatNumber(h, 0)} h`
  const totalMin = Math.round(h * 60)
  const hh = Math.floor(totalMin / 60)
  const mm = totalMin % 60
  const s = hh === 0 ? `${mm} min` : mm === 0 ? `${hh} h` : `${hh} h ${mm} min`
  return (neg ? '−' : '') + s
}

const UNIT_LABELS: Record<TimeUnit, [string, string]> = {
  hours: ['hora', 'horas'],
  days: ['dia', 'dias'],
  months: ['mês', 'meses'],
  years: ['ano', 'anos'],
  decades: ['década', 'décadas'],
}

export const TIME_UNITS: { value: TimeUnit; label: string }[] = [
  { value: 'decades', label: 'Décadas' },
  { value: 'years', label: 'Anos' },
  { value: 'months', label: 'Meses' },
  { value: 'days', label: 'Dias' },
  { value: 'hours', label: 'Horas' },
]

export function unitLabel(unit: TimeUnit, value: number): string {
  const [one, many] = UNIT_LABELS[unit]
  return Math.abs(value) === 1 ? one : many
}

export function formatInUnit(value: number, unit: TimeUnit): string {
  const decimals = unit === 'hours' || unit === 'days' ? 0 : unit === 'months' ? 0 : 1
  return `${formatNumber(value, decimals)} ${unitLabel(unit, Number(value.toFixed(decimals)))}`
}

/**
 * Descrição humana de uma quantidade de horas de vida, escolhendo a melhor unidade.
 * Ex.: 0,5 → "30 min"; 30 → "30 h"; 400 → "16,7 dias".
 */
export function humanizeHours(hours: number): string {
  if (!Number.isFinite(hours)) return '—'
  const h = Math.abs(hours)
  if (h < 48) return formatHours(hours)
  if (h < 24 * 60) return `${formatNumber(hours / 24, 1)} dias`
  if (h < 8765.82 * 2) return `${formatNumber(hours / 730.485, 1)} meses`
  return `${formatNumber(hours / 8765.82, 1)} anos`
}

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }): string {
  if (!iso) return '—'
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(LOCALE, opts).format(d)
}

export function formatMonths(months: number): string {
  if (!Number.isFinite(months)) return 'nunca (com essas premissas)'
  if (months <= 0) return 'já alcançado'
  const y = Math.floor(months / 12)
  const m = Math.round(months - y * 12)
  if (y === 0) return `${m} ${m === 1 ? 'mês' : 'meses'}`
  if (m === 0 || m === 12) return `${m === 12 ? y + 1 : y} anos`
  return `${y} ${y === 1 ? 'ano' : 'anos'} e ${m} ${m === 1 ? 'mês' : 'meses'}`
}

export function currencySymbol(c: CurrencyCode) {
  return CURRENCIES[c].symbol
}

/**
 * Lê números digitados em pt-BR (1.234,56) ou internacional (1234.56).
 * Retorna null para vazio e NaN para inválido.
 */
export function parseLocaleNumber(raw: string): number | null {
  let s = raw.replace(/\s|R\$|US\$|€|₿/g, '')
  if (!s) return null
  const hasDot = s.includes('.')
  const hasComma = s.includes(',')
  if (hasDot && hasComma) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (hasComma) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (hasDot && /^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '')
  }
  if (!/^-?\d*\.?\d*$/.test(s) || s === '-' || s === '.') return Number.NaN
  return Number(s)
}
