// https://nuxt.com/docs/api/configuration/nuxt-config
//
// Site 100% estático (SPA) para GitHub Pages:
// - ssr: false → os dados vivem no navegador do usuário (IndexedDB), não há o que renderizar no servidor;
// - `nuxt generate` gera .output/public com index.html, 200.html e 404.html (fallback de rotas);
// - o caminho base vem de NUXT_APP_BASE_URL (ex.: "/life-value/") no momento do build.
import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  ssr: false,
  devtools: { enabled: false },
  telemetry: false,
  css: ['~/assets/css/main.css'],
  // Componentes registrados pelo nome do arquivo (UiIcon, ChartDonut, AppNav, IncomeForm…), sem prefixo da pasta.
  components: [{ path: '~/components', pathPrefix: false }],
  alias: {
    '#core': fileURLToPath(new URL('./core', import.meta.url)),
    '#persistence': fileURLToPath(new URL('./persistence', import.meta.url)),
  },
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      title: 'Custo da Vida — quanto da sua vida custa cada escolha?',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Transforme dinheiro em tempo de vida. Descubra quantas horas de trabalho e quanto do seu tempo custa cada escolha. Seus dados ficam só no seu navegador.' },
        { name: 'theme-color', content: '#0066CC' },
        { name: 'color-scheme', content: 'light dark' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: `${process.env.NUXT_APP_BASE_URL || '/'}icon.svg` },
        { rel: 'manifest', href: `${process.env.NUXT_APP_BASE_URL || '/'}manifest.webmanifest` },
        { rel: 'apple-touch-icon', href: `${process.env.NUXT_APP_BASE_URL || '/'}icon.svg` },
      ],
    },
  },
  nitro: {
    prerender: {
      crawlLinks: false,
      routes: ['/'],
    },
  },
  typescript: {
    strict: true,
  },
})
