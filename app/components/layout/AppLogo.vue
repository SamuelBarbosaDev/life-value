<script setup lang="ts">
defineProps<{ compact?: boolean }>()
</script>

<template>
  <span class="logo">
    <svg class="mark" viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx="112" fill="#0066CC" />
      <g fill="none" stroke="#fff" stroke-width="40" stroke-linecap="round" stroke-linejoin="round">
        <path d="M156 116h200M156 396h200" />
        <path d="M178 116v52c0 40 22 70 56 88l22 12 22-12c34-18 56-48 56-88v-52" />
        <path d="M178 396v-52c0-40 22-70 56-88M334 396v-52c0-40-22-70-56-88" />
      </g>
      <path d="M206 382c10-34 30-52 50-58 20 6 40 24 50 58z" fill="#fff" />
    </svg>
    <span v-if="!compact" class="word">Custo<span class="da"> da </span>Vida</span>
  </span>
</template>

<style scoped>
.logo { display: inline-flex; align-items: center; gap: 10px; color: var(--text); }
.mark { width: 30px; height: 30px; flex: none; }
.word { font-weight: 750; font-size: 1.05rem; letter-spacing: -0.02em; }
.da { font-weight: 450; color: var(--text-2); }
</style>
