import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// El navegador solo ve el origen de React (puerto 5173): /oauth y /api se reenvían a NGINX.
// No hace falta CORS y no hay claves internas en el navegador.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const destino = env.APE04_API_URL || 'http://127.0.0.1:8090';
  const proxy = {
    '/oauth': { target: destino, changeOrigin: true },
    '/api': { target: destino, changeOrigin: true }
  };
  return {
    plugins: [react()],
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 5173, strictPort: true, proxy },
    test: { environment: 'node', include: ['tests/**/*.test.js'] }
  };
});
