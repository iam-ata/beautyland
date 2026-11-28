import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, '');
  const backendTarget = env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
      open: false,
      proxy: {
        '/api': { target: backendTarget, changeOrigin: true },
        '/sanctum': { target: backendTarget, changeOrigin: true },
        '/storage': { target: backendTarget, changeOrigin: true },
        '/sitemap.xml': { target: backendTarget, changeOrigin: true },
        '/robots.txt': { target: backendTarget, changeOrigin: true },
      },
    },
  };
});
