import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    // Polyfill Node globals used by medplum, copilotkit, fast-json-patch, etc.
    'process.env': {},
    global: 'window',
  },
  optimizeDeps: {
    include: [
      '@medplum/core',
      '@medplum/react',
      '@copilotkit/react-core',
      '@copilotkit/react-ui',
      'fast-json-patch',
    ],
  },
  server: {
    port: 3000,
    open: false,
  },
});
