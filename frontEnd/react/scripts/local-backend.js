import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

export function localBackend() {
    let api
    function configure(server) {
        const modulePath = pathToFileURL(resolve(server.config.root, '../../backEnd/node/local.mjs')).href
        api ??= import(/* @vite-ignore */ modulePath).then(module => {
            module.start()
            return module
        }).catch(error => {
            console.error('Local inference startup failed:',error.message)
            return null
        })
        server.middlewares.use(async (req,res,next) => {
            if (!req.url.startsWith('/api/local/')) return next()
            const instance=await api
            if (!instance) return res.writeHead(503).end()
            await instance.handle(req,res)
        })
    }
    return {name:'careanywhere-local',configureServer:configure,configurePreviewServer:configure}
}
