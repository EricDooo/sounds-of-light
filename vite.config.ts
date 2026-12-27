import adapter from '@sveltejs/adapter-static'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ command, isPreview }) => ({
  plugins: [
    sveltekit({
      adapter: adapter(),
      // Caddy serves the site at /soundsoflight. `bun run dev` stays at the root.
      paths: { base: command === 'build' || isPreview ? '/soundsoflight' : '' },
      // Caddy lets browsers keep everything in this folder for good, since its files have a hash in their name.
      appDir: 'assets',
      // There is only one page, so an open one has no reason to look for a newer version.
      version: { pollInterval: 0 },
    }),
  ],
  server: { host: '127.0.0.1', port: 8147, strictPort: true },
  preview: { host: '127.0.0.1', port: 8148, strictPort: true },
}))
