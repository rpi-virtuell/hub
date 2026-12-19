import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [sveltekit()],
  // Komponententests brauchen die Browser-Fassung von Svelte (mount), nicht die des Servers
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  test: {
    // prototyp/tests/ gehört dem Prototyp (Deno), nicht Vitest
    include: ['src/**/*.test.{js,svelte.js}'],
    environment: 'jsdom'
  }
});
