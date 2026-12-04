import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// الفرونت بيكلّم الباك إند (Express على بورت 4000) من خلال البروكسي أثناء التطوير.
// في الإنتاج: `npm run build` وبعدين السيرفر نفسه بيقدّم ملفات dist.
const API = process.env.API_URL || 'http://localhost:4000';

export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    proxy: {
      '/api': { target: API, changeOrigin: true },
      '/uploads': { target: API, changeOrigin: true },
    },
  },
});
