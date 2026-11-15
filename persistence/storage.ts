import { createStore, del, get, set, type UseStore } from 'idb-keyval'
import type { AppState } from '../core/types'

/**
 * Repositório local. Usa IndexedDB (via idb-keyval) e cai para localStorage
 * se o IndexedDB não estiver disponível (ex.: alguns modos privados).
 * A interface é assíncrona para que, no futuro, possa ser trocada por uma API remota.
 */
export interface StateRepository {
  load(): Promise<unknown | null>
  save(state: AppState): Promise<void>
  clear(): Promise<void>
  readonly kind: 'indexeddb' | 'localstorage' | 'memory'
}

const KEY = 'state'
const LS_KEY = 'custo-da-vida:state'

function idbRepository(store: UseStore): StateRepository {
  return {
    kind: 'indexeddb',
    load: () => get(KEY, store).then((v) => v ?? null),
    // Clonamos para remover proxies reativos antes do structured clone do IndexedDB.
    save: (state) => set(KEY, JSON.parse(JSON.stringify(state)), store),
    clear: () => del(KEY, store),
  }
}

function lsRepository(): StateRepository {
  return {
    kind: 'localstorage',
    load: async () => {
      const raw = localStorage.getItem(LS_KEY)
      return raw ? JSON.parse(raw) : null
    },
    save: async (state) => localStorage.setItem(LS_KEY, JSON.stringify(state)),
    clear: async () => localStorage.removeItem(LS_KEY),
  }
}

function memoryRepository(): StateRepository {
  let data: unknown = null
  return {
    kind: 'memory',
    load: async () => data,
    save: async (s) => {
      data = JSON.parse(JSON.stringify(s))
    },
    clear: async () => {
      data = null
    },
  }
}

export async function createRepository(): Promise<StateRepository> {
  if (typeof indexedDB !== 'undefined') {
    try {
      const store = createStore('custo-da-vida', 'app')
      await get('__probe__', store)
      return idbRepository(store)
    } catch {
      /* segue para o fallback */
    }
  }
  try {
    localStorage.setItem('__probe__', '1')
    localStorage.removeItem('__probe__')
    return lsRepository()
  } catch {
    return memoryRepository()
  }
}
