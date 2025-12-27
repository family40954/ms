
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    emptyOutDir: true,
  },
  // ব্রাউজারে process.env ব্যবহার করার অনুমতি দেয়
  define: {
    'process.env': {}
  }
});
