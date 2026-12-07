import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      // O alias `asteroid` vem da extensão do Asteroid nos fronts; nos testes, um stub.
      asteroid: fileURLToPath(new URL('./test/stubs/asteroid.js', import.meta.url))
    }
  },

  test: {
    environment: 'node',
    include: ['test/**/*.test.js']
  }
})
