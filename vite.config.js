import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// MobileShopBill: the app is served at /app/ (the marketing site owns the root - see site/).
// `npm run build:msb` → dist-msb/app (+ the static site in dist-msb).
export default defineConfig(({ mode }) => ({
  base: mode === 'msb' ? '/app/' : '/',
  plugins: [react()],
  build: {
    outDir: mode === 'msb' ? 'dist-msb/app' : 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          charts: ['recharts'],
        },
      },
    },
  },
}));
