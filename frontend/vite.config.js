import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// على GitHub Pages الموقع بيتنشر تحت /mokashkash/ — محليًا بيفضل على /
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/mokashkash/' : '/',
  plugins: [react()],
  server: { port: 5173, open: false },
}));
