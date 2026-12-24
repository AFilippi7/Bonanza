import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' permite publicar en GitHub Pages sin importar el nombre del repo.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      // Firebase y GSAP cambian poco: aparte, el celular no los vuelve a bajar en cada publicación.
      output: { manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'], animaciones: ['gsap', '@gsap/react'] } },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/__tests__/**/*.test.{js,jsx}'],
  },
})
