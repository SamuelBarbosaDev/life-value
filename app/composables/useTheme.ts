import { ref } from 'vue'

export type ThemePref = 'system' | 'light' | 'dark'
const KEY = 'custo-da-vida:theme'
const theme = ref<ThemePref>('system')

function apply(t: ThemePref) {
  const el = document.documentElement
  if (t === 'system') el.removeAttribute('data-theme')
  else el.setAttribute('data-theme', t)
}

/** Preferência de tema por dispositivo (não faz parte do backup). */
export function useTheme() {
  function init() {
    try {
      const v = localStorage.getItem(KEY) as ThemePref | null
      if (v === 'light' || v === 'dark' || v === 'system') theme.value = v
    } catch {
      /* armazenamento indisponível: segue o sistema */
    }
    apply(theme.value)
  }
  function set(t: ThemePref) {
    theme.value = t
    apply(t)
    try {
      localStorage.setItem(KEY, t)
    } catch {
      /* ignora */
    }
  }
  return { theme, init, set }
}
