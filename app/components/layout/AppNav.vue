<script setup lang="ts">
const route = useRoute()
const ITEMS = [
  { to: '/', label: 'Início', icon: 'home', match: (p: string) => p === '/' },
  { to: '/calcular', label: 'Calcular', icon: 'calc', match: (p: string) => p.startsWith('/calcular') },
  { to: '/diario', label: 'Diário', icon: 'book', match: (p: string) => p.startsWith('/diario') },
  { to: '/vida', label: 'Vida', icon: 'hourglass', match: (p: string) => p.startsWith('/vida') },
  { to: '/ajustes', label: 'Ajustes', icon: 'settings', match: (p: string) => p.startsWith('/ajustes') },
]
const SUB: Record<string, { to: string; label: string }[]> = {
  '/calcular': [
    { to: '/calcular/renda', label: 'Valor da hora' },
    { to: '/calcular/compra', label: 'Custo de uma compra' },
    { to: '/calcular/tempo-livre', label: 'Tempo livre' },
    { to: '/calcular/deslocamento', label: 'Deslocamento' },
  ],
  '/vida': [
    { to: '/vida', label: 'Tempo de vida' },
    { to: '/vida/aposentadoria', label: 'Aposentadoria' },
  ],
}
const { saveStatus } = useApp()
</script>

<template>
  <nav class="nav" aria-label="Navegação principal">
    <NuxtLink to="/" class="brand" aria-label="Custo da Vida — início"><AppLogo /></NuxtLink>
    <ul class="items">
      <li v-for="it in ITEMS" :key="it.to">
        <NuxtLink :to="it.to" class="item" :class="{ active: it.match(route.path) }" :aria-current="it.match(route.path) ? 'page' : undefined">
          <UiIcon :name="it.icon" :size="22" />
          <span>{{ it.label }}</span>
        </NuxtLink>
        <ul v-if="SUB[it.to]" class="sub">
          <li v-for="s in SUB[it.to]" :key="s.to">
            <NuxtLink :to="s.to" class="sub-item" :class="{ active: route.path === s.to }">{{ s.label }}</NuxtLink>
          </li>
        </ul>
      </li>
    </ul>
    <p class="save xs subtle" aria-live="polite">
      <template v-if="saveStatus === 'saving'">Salvando…</template>
      <template v-else-if="saveStatus === 'saved'"><UiIcon name="check" :size="12" /> Salvo neste dispositivo</template>
      <template v-else-if="saveStatus === 'error'"><span style="color: var(--bad)">Erro ao salvar</span></template>
      <template v-else>Dados apenas neste dispositivo</template>
    </p>
  </nav>
</template>

<style scoped>
.nav {
  position: fixed; z-index: 50; left: 0; right: 0; bottom: 0;
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: saturate(1.4) blur(12px); -webkit-backdrop-filter: saturate(1.4) blur(12px);
  border-top: 1px solid var(--border);
  padding-bottom: env(safe-area-inset-bottom);
}
.brand, .sub, .save { display: none; }
.items { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, 1fr); height: var(--nav-h); }
.item { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: var(--text-3); text-decoration: none; font-size: 11px; font-weight: 600; }
.item.active { color: var(--brand); }
.item:hover { color: var(--text); }
.item.active:hover { color: var(--brand); }

@media (min-width: 960px) {
  .nav { top: 0; right: auto; width: var(--rail-w); border-top: 0; border-right: 1px solid var(--border); padding: var(--s-5) var(--s-3); display: flex; flex-direction: column; gap: var(--s-6); background: var(--surface); backdrop-filter: none; }
  .brand { display: block; padding: 0 var(--s-3); text-decoration: none; }
  .items { display: flex; flex-direction: column; height: auto; gap: 2px; }
  .item { height: auto; flex-direction: row; justify-content: flex-start; gap: var(--s-3); padding: 0 var(--s-3); min-height: 42px; border-radius: var(--radius-sm); font-size: var(--fs-sm); color: var(--text-2); }
  .item.active { background: var(--brand-soft); color: var(--brand); }
  .item :deep(svg) { width: 20px; height: 20px; }
  .sub { display: flex; flex-direction: column; list-style: none; margin: 2px 0 6px; padding: 0 0 0 44px; gap: 1px; }
  .sub-item { display: block; padding: 6px var(--s-2); border-radius: 6px; font-size: var(--fs-sm); color: var(--text-3); text-decoration: none; }
  .sub-item:hover { color: var(--text); }
  .sub-item.active { color: var(--brand); font-weight: 600; }
  .save { display: flex; align-items: center; gap: 4px; margin-top: auto; padding: 0 var(--s-3); }
}
</style>
