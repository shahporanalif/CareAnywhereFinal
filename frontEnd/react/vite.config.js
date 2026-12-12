import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { webllmAdapterPlugin } from './scripts/webgpu-windows.js'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
    optimizeDeps: { exclude: ['@mlc-ai/web-llm'] },
    worker: { plugins: () => [webllmAdapterPlugin()] },
    build: { chunkSizeWarningLimit: 700, copyPublicDir: false },
    plugins: [
        react(), tailwindcss(), webllmAdapterPlugin(),
        {
            name: 'careanywhere-release-assets',
            apply: 'build',
            async generateBundle() {
                for (const fileName of ['offline.html', 'pwa-192.png', 'pwa-512.png']) {
                    this.emitFile({ type: 'asset', fileName, source: await readFile(new URL('./public/' + fileName, import.meta.url)) })
                }
            },
            transformIndexHtml() {
                return [{
                    tag: 'meta', injectTo: 'head-prepend',
                    attrs: {
                        'http-equiv': 'Content-Security-Policy',
                        content: [
                            "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
                            "img-src 'self' data: blob:", "worker-src 'self' blob:", "object-src 'none'",
                            "base-uri 'self'", "form-action 'none'",
                            "connect-src 'self' https://huggingface.co https://*.huggingface.co https://*.hf.co https://raw.githubusercontent.com",
                        ].join('; '),
                    },
                }]
            },
        },
        VitePWA({
            strategies: 'injectManifest',
            srcDir: 'src/utils/offline',
            filename: 'service-worker.js',
            injectRegister: null,
            injectManifest: {
                globPatterns: ['index.html', 'offline.html', 'manifest.webmanifest', 'assets/**/*.{js,mjs,wasm,css,woff2}', 'pwa-*.png'],
                maximumFileSizeToCacheInBytes: 32 * 1024 * 1024,
                manifestTransforms: [async (entries) => ({
                    manifest: await Promise.all(entries.map(async (entry) => {
                        const bytes = await readFile(new URL('./dist/' + entry.url, import.meta.url))
                        const hash = createHash('sha256').update(bytes).digest('base64')
                        return { ...entry, integrity: 'sha256-' + hash }
                    })),
                    warnings: [],
                })],
            },
            manifest: {
                id: '/',
                name: 'CareAnywhere Dermatology Assistant',
                short_name: 'CareAnywhere',
                description: 'Offline-first dermatology assistant workspace',
                start_url: '/',
                scope: '/',
                display: 'standalone',
                theme_color: '#087461',
                background_color: '#f6f9f7',
                icons: [
                    { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                    { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
                ],
            },
        }),
    ],
})




