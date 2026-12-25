import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';

/**
 * A build must name its API. Without VITE_API_BASE_URL the app used to fall back to the Cloud Run
 * development server, a different site from educard.info, where Safari drops the refresh cookie.
 */
function requireApiBaseUrl(command: string, mode: string) {
  if (command !== 'build') {
    return;
  }
  const env = loadEnv(mode, __dirname, '');
  if (!env.VITE_API_BASE_URL) {
    throw new Error(
      'VITE_API_BASE_URL is not set. Set it for this build (production: https://api.educard.info/api).'
    );
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  requireApiBaseUrl(command, mode);
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@/components': path.resolve(__dirname, './src/components'),
        '@/lib': path.resolve(__dirname, './src/lib'),
        '@/hooks': path.resolve(__dirname, './src/hooks'),
        '@/features': path.resolve(__dirname, './src/features'),
        '@/modules': path.resolve(__dirname, './src/modules'),
        '@/pages': path.resolve(__dirname, './src/pages'),
        '@/types': path.resolve(__dirname, './src/types'),
        '@/constants': path.resolve(__dirname, './src/constants'),
        '@/utils': path.resolve(__dirname, './src/utils'),
        '@/assets': path.resolve(__dirname, './src/assets'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      watch: {
        usePolling: true,
      },
      proxy: {
        '/media': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-dom/client', 'react-router-dom'],
            'ui-vendor': [
              '@radix-ui/react-dialog',
              '@radix-ui/react-dropdown-menu',
              '@radix-ui/react-select',
            ],
            'form-vendor': ['react-hook-form', 'zod', '@hookform/resolvers'],
            'query-vendor': ['@tanstack/react-query'],
          },
        },
      },
      chunkSizeWarningLimit: 1000,
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom'],
    },
  };
});
