import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `VITE_BASE` permet de servir l'app sous un sous-chemin (ex. /EduSchool/ sur GitHub Pages).
export default defineConfig(() => ({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
}));
