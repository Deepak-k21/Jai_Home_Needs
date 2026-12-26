import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { localApi } from './server/local.js'

export default defineConfig({ plugins: [react(), localApi()], server: { port: 5180 } })
