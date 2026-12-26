import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  // The ports come from the same .env file that Docker uses.
  const env = loadEnv(mode, '..', '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // The same address as the Docker "web" service, so the two can never run side by side unnoticed.
      host: '127.0.0.1',
      port: Number(env.WEB_PORT ?? 3000),
      strictPort: true,
      proxy: { '/api': `http://127.0.0.1:${env.API_PORT ?? 8080}` },
    },
  }
})
