import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Port cố định vì server chỉ cho phép CORS từ http://localhost:5173
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
