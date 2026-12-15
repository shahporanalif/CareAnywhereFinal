import { localBackend } from './scripts/local-backend.js'
import { localVision } from './scripts/local-vision.js'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { webllmAdapterPlugin } from './scripts/webgpu-windows.js'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

import { existsSync } from 'node:fs'
import voice from './src/utils/whisper.json' with { type:'json' }
import triFiles from './src/utils/ai/triManifest.json' with { type: 'json' }

const outDir = process.env.TRI_OFFLINE_TEST === '1' ? 'node_modules/.tri-qa' : 'dist'
export default defineConfig({
    // Wait for editors to finish replacing files before invalidating the module cache.
    server: { watch: { awaitWriteFinish: { stabilityThreshold: 250, pollInterval: 50 } } },
    optimizeDeps: { include: ['onnxruntime-web/webgpu', '@huggingface/transformers'], exclude: ['@mlc-ai/web-llm'] },
    worker: { plugins: () => [webllmAdapterPlugin()] },
    build: { outDir, chunkSizeWarningLimit: 700, copyPublicDir: false },
    plugins: [
        react(), tailwindcss(), localVision(), ...(process.env.TRI_OFFLINE_TEST === '1' ? [] : [localBackend()]), webllmAdapterPlugin(),
        {
            name: 'careanywhere-release-assets',
            apply: 'build',
            async generateBundle() {
                const root = new URL('./public/aiModels/tribne/', import.meta.url)
                if (existsSync(root)) {
                    for (const file of triFiles) {
                        const source = await readFile(new URL(file.path, root))
                        if (source.length !== file.bytes || createHash('sha256').update(source).digest('hex') !== file.hash)
                            throw Error('Unexpected triBne asset ' + file.path)
                        this.emitFile({ type: 'asset', fileName: 'aiModels/tribne/' + file.path, source })
                    }
                }
                for (const model of [voice, voice.bengali]) {
                    const speech = new URL(`./public/aiModels/${model.model}/`, import.meta.url)
                    if (!existsSync(speech)) continue
                    for (const file of model.files) {
                        const source = await readFile(new URL(file.path, speech))
                        if (createHash('sha256').update(source).digest('hex') !== file.hash) throw Error('Invalid speech asset')
                        this.emitFile({type:'asset',fileName:`aiModels/${model.model}/${file.path}`,source})
                    }
                }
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
                            "img-src 'self' data: blob: https://tile.openstreetmap.org", "worker-src 'self' blob:", "object-src 'none'",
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
                        const bytes = await readFile(new URL('./' + outDir + '/' + entry.url, import.meta.url))
                        const hash = createHash('sha256').update(bytes).digest('base64')
                        return { ...entry, integrity: 'sha256-' + hash }
                    })),
                    warnings: [],
                })],
            },
            manifest: {
                id: '/',
                name: 'CareAnywhere',
                short_name: 'CareAnywhere',
                description: 'Offline health reference and care tools',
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




