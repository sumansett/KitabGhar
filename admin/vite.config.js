import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// All env vars come from the ONE root .env file (../.env).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '');
  const port = Number(env.ADMIN_PORT) || 5174;
  return {
    plugins: [react()],
    envDir: '..',
    server: { port, strictPort: true, host: true },
    preview: { port, strictPort: true, host: true },
  };
});
