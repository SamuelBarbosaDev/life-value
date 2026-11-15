import { ref, watch } from 'vue'
import { defaultState, demoState, nowISO } from '#core/defaults'
import type { AppState } from '#core/types'
import { buildBackup, parseBackupText, parseState, type ParseResult } from '#persistence/schema'
import { createRepository, type StateRepository } from '#persistence/storage'

/**
 * Estado global da aplicação + persistência automática.
 * A interface lê/escreve `state.value`; um watcher salva no IndexedDB com debounce.
 */
const state = ref<AppState>(defaultState())
const ready = ref(false)
const saveStatus = ref<'idle' | 'saving' | 'saved' | 'error'>('idle')
const storageKind = ref<StateRepository['kind'] | null>(null)
const loadError = ref<string | null>(null)

let repo: StateRepository | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let suppressNextSave = false
let initPromise: Promise<void> | null = null

async function persistNow() {
  if (!repo) return
  try {
    saveStatus.value = 'saving'
    await repo.save(state.value)
    saveStatus.value = 'saved'
  } catch (e) {
    console.error(e)
    saveStatus.value = 'error'
  }
}

function scheduleSave() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(persistNow, 350)
}

export function initApp(): Promise<void> {
  if (initPromise) return initPromise
  initPromise = (async () => {
    repo = await createRepository()
    storageKind.value = repo.kind
    try {
      const raw = await repo.load()
      if (raw) {
        const parsed = parseState(raw)
        if (parsed.ok) {
          suppressNextSave = true
          state.value = parsed.state
        } else {
          loadError.value = `Não foi possível ler os dados salvos (${parsed.errors[0]}). Um estado vazio foi carregado; importe um backup se tiver.`
        }
      }
    } catch (e) {
      loadError.value = 'Falha ao acessar o armazenamento local.'
      console.error(e)
    }
    watch(
      state,
      () => {
        if (suppressNextSave) {
          suppressNextSave = false
          return
        }
        state.value.meta.updatedAt = nowISO()
        scheduleSave()
      },
      { deep: true, flush: 'post' },
    )
    // Garante o salvamento ao sair/ocultar a página.
    if (typeof document !== 'undefined') {
      const flush = () => {
        if (timer) {
          clearTimeout(timer)
          timer = null
          void persistNow()
        }
      }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flush()
      })
      window.addEventListener('pagehide', flush)
    }
    ready.value = true
  })()
  return initPromise
}

function replaceState(next: AppState) {
  state.value = next
}

function downloadBackup() {
  state.value.meta.lastBackupAt = nowISO()
  const backup = buildBackup(JSON.parse(JSON.stringify(state.value)))
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `custo-da-vida-backup-${backup.exportedAt.slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function readBackupFile(file: File): Promise<ParseResult> {
  if (file.size > 20 * 1024 * 1024) return { ok: false, errors: ['Arquivo muito grande (limite de 20 MB).'] }
  return parseBackupText(await file.text())
}

async function deleteAll() {
  if (repo) await repo.clear()
  state.value = defaultState()
}

function loadDemo() {
  state.value = demoState()
}

/** Reinicia preferências (perfil, moedas, premissas) mantendo renda, diário e cenários. */
function restoreDefaults() {
  const d = defaultState()
  const s = state.value
  state.value = {
    ...s,
    profile: { ...d.profile, name: s.profile.name, birthDate: s.profile.birthDate, age: s.profile.age, country: s.profile.country, currency: s.profile.currency },
    life: { ...d.life, obligations: s.life.obligations },
    retirement: { ...d.retirement, currency: s.retirement.currency, desiredMonthlyIncome: s.retirement.desiredMonthlyIncome, currentAssets: s.retirement.currentAssets, monthlyContribution: s.retirement.monthlyContribution },
    currency: d.currency,
  }
}

export function useApp() {
  return {
    state,
    ready,
    saveStatus,
    storageKind,
    loadError,
    replaceState,
    downloadBackup,
    readBackupFile,
    deleteAll,
    loadDemo,
    restoreDefaults,
    persistNow,
  }
}
