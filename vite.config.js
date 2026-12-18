import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiUrl = env.VITE_API_URL || '';
  const proxyTarget =
    env.VITE_API_PROXY_TARGET || (apiUrl.startsWith('http') ? apiUrl.replace(/\/api\/?$/, '') : 'http://localhost:5000');

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // Same-origin API calls in dev when VITE_API_URL=/api, so the httpOnly SameSite=Strict cookie works.
      proxy: { '/api': { target: proxyTarget, changeOrigin: true } },
    },
  };
});
