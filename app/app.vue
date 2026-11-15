<script setup lang="ts">
const { ready, loadError, state } = useApp()
const route = useRoute()
const showNav = computed(() => ready.value && state.value.meta.onboarded && route.path !== '/boas-vindas')
const { deleteAll } = useApp()
const { show } = useToast()
async function leaveDemo() {
  if (!confirm('Apagar os dados de exemplo e começar com os seus?')) return
  await deleteAll()
  show('Dados de exemplo removidos.')
  await navigateTo('/boas-vindas')
}
</script>

<template>
  <div class="app" :class="{ 'with-nav': showNav }">
    <a href="#conteudo" class="skip">Pular para o conteúdo</a>
    <AppNav v-if="showNav" />
    <main id="conteudo" tabindex="-1">
      <div v-if="state.meta.demo && showNav" class="demo-bar" role="status">
        <UiIcon name="info" :size="16" />
        <span><strong>Você está vendo dados de exemplo.</strong> Nenhum número aqui é seu.</span>
        <button type="button" class="btn btn-sm btn-secondary" @click="leaveDemo">Usar meus dados</button>
      </div>
      <div v-if="loadError" class="page" style="padding-bottom: 0"><UiNotice tone="bad">{{ loadError }}</UiNotice></div>
      <NuxtPage v-if="ready" />
      <div v-else class="boot" aria-busy="true"><AppLogo compact /></div>
    </main>
    <UiToasts />
  </div>
</template>

<style>
.app.with-nav main { min-height: 100dvh; }
@media (min-width: 960px) { .app.with-nav main { margin-left: var(--rail-w); } }
main:focus { outline: none; }
.skip { position: absolute; left: -9999px; top: 8px; z-index: 100; background: var(--surface); padding: 8px 12px; border-radius: 8px; }
.skip:focus { left: 8px; }
.boot { min-height: 100dvh; display: grid; place-items: center; }
.boot svg { width: 48px; height: 48px; }
@media (prefers-reduced-motion: no-preference) { .boot svg { animation: pulse 1.2s ease-in-out infinite; } @keyframes pulse { 50% { opacity: 0.5; } } }
.demo-bar { display: flex; align-items: center; gap: var(--s-2); flex-wrap: wrap; padding: var(--s-2) var(--s-4); background: var(--warn-soft); font-size: var(--fs-sm); border-bottom: 1px solid var(--border); }
.demo-bar span { flex: 1; min-width: 200px; }
</style>
