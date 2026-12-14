import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  plugins: [svelte()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three[\\/]build[\\/]three\.core\.js/, priority: 2 },
            { name: 'three-renderer', test: /three[\\/]build[\\/]three\.module\.js/, priority: 1 },
          ],
        },
      },
    },
  },
})
