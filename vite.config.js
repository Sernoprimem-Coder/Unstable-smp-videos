import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: resolve(process.cwd(), 'app'),
  base: '/Unstable-smp-videos/site/',
  build: {
    outDir: resolve(process.cwd(), 'site'),
    emptyOutDir: true,
    sourcemap: false
  },
  server: {
    host: '0.0.0.0',
    port: 5173
  }
});
