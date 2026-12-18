import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    // tests/ gehört dem Prototyp (Deno), nicht Vitest
    include: ['src/**/*.test.{js,svelte.js}'],
    environment: 'jsdom'
  }
});
