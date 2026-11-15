import { ref } from 'vue'

export interface Toast {
  id: number
  message: string
  tone: 'info' | 'good' | 'bad'
  action?: { label: string; run: () => void }
}

const toasts = ref<Toast[]>([])
let seq = 0

export function useToast() {
  function show(message: string, tone: Toast['tone'] = 'good', action?: Toast['action'], ms = 3800) {
    const id = ++seq
    toasts.value = [...toasts.value.slice(-2), { id, message, tone, action }]
    setTimeout(() => dismiss(id), action ? ms + 2500 : ms)
  }
  function dismiss(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }
  return { toasts, show, dismiss }
}
