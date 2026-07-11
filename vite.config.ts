/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // Scope to the project's own tests; without this vitest walks up into the
    // home directory and picks up unrelated extension test files.
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    root: import.meta.dirname,
  },
})
