import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';

const gatewayProxy: ProxyOptions = {
  target: 'http://localhost:8080',
  changeOrigin: true,
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.removeHeader('origin');
    });
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api': gatewayProxy,
      '/ws': gatewayProxy,
      '/v3': gatewayProxy,
    },
  },
});
