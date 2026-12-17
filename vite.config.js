import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Same-origin API calls in dev, so the httpOnly SameSite=Strict cookie just works.
    proxy: { '/api': 'https://gymserver-6sbrudh20-ag3617502-5064s-projects.vercel.app' },
  },
});
