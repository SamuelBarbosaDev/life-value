export interface Segment {
  label: string
  value: number
  color: string
  /** Texto já formatado para exibir no lugar do valor bruto. */
  display?: string
}

export interface BarDatum {
  key: string
  label: string
  value: number
  /** Linha extra exibida na dica (ex.: horas de trabalho equivalentes). */
  detail?: string
}

export interface LinePoint {
  x: number
  y: number
  label: string
}
