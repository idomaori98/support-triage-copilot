import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5173,
    // The browser talks to this server only, and it forwards /api. So the API needs no CORS.
    proxy: { '/api': mode === 'mock' ? 'http://127.0.0.1:3002' : 'http://127.0.0.1:3001' },
  },
}));
