import { defineConfig } from 'vitest/config'

// Os testes cobrem o núcleo (core/) e a persistência (persistence/), que não dependem do Nuxt.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
