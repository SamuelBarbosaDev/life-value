<script setup lang="ts">
import { formatHours } from '#core'

useHead({ title: 'Calcular · Custo da Vida' })
const c = useCalc()
const tools = computed(() => [
  {
    to: '/calcular/renda',
    icon: 'wallet',
    title: 'Valor da sua hora',
    text: 'Quanto vale uma hora de cada fonte de renda — bruta e líquida.',
    value: c.hasIncome.value ? `${c.money(c.consolidated.value.hourlyNet)}/h` : 'Comece aqui',
  },
  { to: '/calcular/compra', icon: 'bag', title: 'Custo de uma compra', text: 'Quantas horas de trabalho e quanto da sua vida custa um bem ou serviço.', value: null },
  { to: '/calcular/tempo-livre', icon: 'sun', title: 'Custo do tempo livre', text: 'O valor econômico das horas fora do trabalho e o custo de oportunidade de cada compromisso.', value: `${formatHours(c.budget.value.free)} livres/semana` },
  {
    to: '/calcular/deslocamento',
    icon: 'car',
    title: 'Custo do deslocamento',
    text: 'Tempo e dinheiro gastos indo e voltando do trabalho — e quanto isso reduz o valor real da sua hora.',
    value: c.activeCommuteMetrics.value ? `${formatHours(c.activeCommuteMetrics.value.hoursPerMonth)}/mês` : null,
  },
])
</script>

<template>
  <div class="page">
    <UiPageHeader eyebrow="Calculadoras" title="Converta dinheiro em tempo" description="Todas as contas usam suas informações reais e deixam as premissas visíveis." />
    <ul class="tools">
      <li v-for="t in tools" :key="t.to">
        <NuxtLink :to="t.to" class="tool">
          <span class="tool-icon"><UiIcon :name="t.icon" :size="22" /></span>
          <span class="tool-main">
            <span class="tool-title">{{ t.title }}</span>
            <span class="tool-text">{{ t.text }}</span>
            <span v-if="t.value" class="badge badge-brand num" style="align-self: flex-start; margin-top: 6px">{{ t.value }}</span>
          </span>
          <UiIcon name="chevron" :size="18" class="subtle" />
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.tools { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-3); grid-template-columns: 1fr; }
@media (min-width: 760px) { .tools { grid-template-columns: 1fr 1fr; } }
.tool { display: flex; align-items: center; gap: var(--s-4); padding: var(--s-5); background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); text-decoration: none; color: inherit; height: 100%; transition: border-color 0.15s var(--ease), box-shadow 0.15s var(--ease); }
.tool:hover { border-color: var(--brand); box-shadow: var(--shadow); }
.tool-icon { width: 44px; height: 44px; border-radius: 12px; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; flex: none; align-self: flex-start; }
.tool-main { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.tool-title { font-weight: 650; }
.tool-text { font-size: var(--fs-sm); color: var(--text-2); }
</style>
