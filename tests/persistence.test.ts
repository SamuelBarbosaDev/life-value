import { describe, expect, it } from 'vitest'
import { defaultState, demoState } from '../core/defaults'
import { buildBackup, parseBackupText, parseState } from '../persistence/schema'

describe('backup JSON', () => {
  it('ida e volta preserva os dados', () => {
    const s = demoState()
    const text = JSON.stringify(buildBackup(s))
    const r = parseBackupText(text)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.state).toEqual(s)
  })
  it('rejeita JSON inválido e arquivos de outro app', () => {
    expect(parseBackupText('{').ok).toBe(false)
    expect(parseBackupText(JSON.stringify({ app: 'outro', data: {} })).ok).toBe(false)
  })
  it('aponta campos inválidos', () => {
    const s = defaultState() as unknown as Record<string, any>
    s.incomes = [{ id: 'x', name: 'a', amount: 'muito' }]
    const r = parseState(s)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join(' ')).toContain('incomes.0.amount')
  })
  it('preenche padrões e corrige referências quebradas', () => {
    const s = defaultState() as unknown as Record<string, any>
    delete s.life
    s.entries = [{ id: 'e1', name: 'x', date: '2026-01-01', incomeSourceId: 'nao-existe' }]
    const r = parseState(s)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.state.life.sleepHoursPerDay).toBe(8)
      expect(r.state.entries[0]!.incomeSourceId).toBe('')
      expect(r.warnings).toHaveLength(1)
    }
  })
  it('recusa versão de esquema mais nova', () => {
    const s = { ...defaultState(), schemaVersion: 99 }
    expect(parseState(s).ok).toBe(false)
  })
})
