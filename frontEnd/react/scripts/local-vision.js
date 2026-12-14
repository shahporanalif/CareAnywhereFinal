import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'

import guides from '../src/utils/whoGuides.json' with { type: 'json' }
// Only fixed local artifacts. Never serve the data root.
export function localVision() {
    const root = new URL('../../../tools/modelConversion/work/', import.meta.url)
    const files = new Map([
        ['/local-vision/router', new URL('clip/vision-verified.onnx', root)],
        ['/local-vision/skin', new URL('export/skin-vit-fp32.onnx', root)],
    ])
    for (const { isbn, file } of guides) files.set('/local-vision/' + isbn,
        new URL('../../../data/sources/who_guidelines/' + file + '.pdf', import.meta.url))
    for (let i = 1; i <= 5; i++) files.set('/local-vision/fold' + i, new URL('eye/fold' + i + '.onnx', root))
    function configure(server) {
            server.middlewares.use(async (req, res, next) => {
                const file = files.get(req.url)
                if (!file) return next()
                if (req.method !== 'GET' || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
                    || req.headers['sec-fetch-site'] !== 'same-origin') {
                    res.writeHead(403).end()
                    return
                }
                const info = await stat(file).catch(() => null)
                if (!info?.isFile()) return res.writeHead(404).end()
                res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Length': info.size })
                createReadStream(file).on('error', () => res.destroy()).pipe(res)
            })
    }
    return { name: 'local-vision', configureServer: configure, configurePreviewServer: configure }
}
