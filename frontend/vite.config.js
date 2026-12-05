import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dois plugins: o React entende JSX; o Tailwind v4 lê as classes no código.
// Na v4 o plugin substitui o tailwind.config.js da v3.
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
