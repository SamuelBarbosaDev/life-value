import type { CurrencyCode, CurrencySettings, RatedCurrency } from './types'

export const SATS_PER_BTC = 100_000_000

export interface CurrencyMeta {
  code: CurrencyCode
  label: string
  symbol: string
  decimals: number
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  BRL: { code: 'BRL', label: 'Real brasileiro', symbol: 'R$', decimals: 2 },
  USD: { code: 'USD', label: 'Dólar americano', symbol: 'US$', decimals: 2 },
  EUR: { code: 'EUR', label: 'Euro', symbol: '€', decimals: 2 },
  BTC: { code: 'BTC', label: 'Bitcoin', symbol: '₿', decimals: 8 },
  SATS: { code: 'SATS', label: 'Satoshis', symbol: 'sats', decimals: 0 },
}

export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[]

/**
 * Cotações iniciais APENAS ILUSTRATIVAS. O usuário deve ajustá-las em
 * Ajustes → Moedas ou buscar a cotação atual (opcional, CoinGecko).
 */
export const DEFAULT_RATES: Record<RatedCurrency, number> = {
  USD: 1,
  BRL: 5.4,
  EUR: 0.9,
  BTC: 1 / 100_000,
}

/** Unidades da moeda por 1 USD, tratando SATS a partir de BTC. */
export function unitsPerUSD(code: CurrencyCode, perUSD: Record<RatedCurrency, number>): number {
  if (code === 'SATS') return perUSD.BTC * SATS_PER_BTC
  return perUSD[code]
}

/**
 * Converte um valor entre moedas: valor / (unidades de A por USD) × (unidades de B por USD).
 */
export function convert(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  perUSD: Record<RatedCurrency, number>,
): number {
  if (from === to || !Number.isFinite(amount)) return amount
  const a = unitsPerUSD(from, perUSD)
  const b = unitsPerUSD(to, perUSD)
  if (!(a > 0) || !(b > 0)) return Number.NaN
  return (amount / a) * b
}

/** Quanto vale 1 unidade de `code` na moeda `base` (para exibição "1 USD = 5,40 BRL"). */
export function rateInBase(code: CurrencyCode, base: CurrencyCode, perUSD: Record<RatedCurrency, number>): number {
  return convert(1, code, base, perUSD)
}

/** Atualiza a cotação de `code` a partir de "1 code = value base". */
export function setRateFromBase(
  code: RatedCurrency,
  base: CurrencyCode,
  value: number,
  perUSD: Record<RatedCurrency, number>,
): Record<RatedCurrency, number> {
  if (!(value > 0) || code === base) return { ...perUSD }
  const baseUnits = unitsPerUSD(base, perUSD)
  if (code === 'USD') {
    // 1 USD = value base ⇒ unidades de base por USD = value. Reescalamos todas as outras.
    const factor = value / baseUnits
    const next = { ...perUSD }
    for (const k of Object.keys(next) as RatedCurrency[]) {
      if (k !== 'USD') next[k] = next[k] * factor
    }
    // a base não-USD agora vale `value` por USD; as demais mantêm a proporção com a base
    return next
  }
  return { ...perUSD, [code]: baseUnits / value }
}

/**
 * Lê a resposta de /simple/price?ids=bitcoin&vs_currencies=usd,brl,eur da CoinGecko.
 * A partir do preço do BTC em cada moeda derivamos as taxas de câmbio fiduciárias.
 */
export function ratesFromCoinGecko(json: unknown): Record<RatedCurrency, number> | null {
  const btc = (json as { bitcoin?: Record<string, number> } | null)?.bitcoin
  if (!btc) return null
  const usd = Number(btc.usd)
  const brl = Number(btc.brl)
  const eur = Number(btc.eur)
  if (![usd, brl, eur].every((v) => Number.isFinite(v) && v > 0)) return null
  return { USD: 1, BRL: brl / usd, EUR: eur / usd, BTC: 1 / usd }
}

export function defaultCurrencySettings(): CurrencySettings {
  return { perUSD: { ...DEFAULT_RATES }, updatedAt: null, source: 'default' }
}
