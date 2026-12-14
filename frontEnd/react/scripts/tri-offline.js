import { build, preview } from 'vite'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtemp } from 'node:fs/promises'

process.env.TRI_OFFLINE_TEST = '1'
process.env.VITE_CAREANYWHERE_QA = 'true'
if (!process.argv.includes('--reuse')) await build({
    plugins: [{ name:'only-test', enforce:'pre', transform(code,id) {
        if (id.endsWith('/src/main.jsx')) return "import '../test/triOffline.js'"
    } }],
})
let offline = false
let passed = false
const missed = []
const app = await preview({preview:{host:'127.0.0.1',port:4357,strictPort:true},plugins:[{
    name:'offline-test', configurePreviewServer(server) {
        server.middlewares.use(async (req,res,next) => {
            if (req.url === '/report') {
                let data = ''
                for await (const part of req) data+=part
                console.log(data)
                const report = JSON.parse(data)
                if (report.offline) offline = true
                res.end()
                if (report.done || report.error) {
                    passed = Boolean(report.done) && !missed.length
                    child.kill()
                }
                return
            }
            if (offline) {
                if (!['/favicon.ico','/service-worker.js'].includes(req.url)) missed.push(req.url)
                res.writeHead(503).end()
                return
            }
            next()
        })
    },
}]})
const profile=await mkdtemp(join(tmpdir(),'care-tribne-'))
const child=spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless','--disable-background-networking','--no-first-run','--user-data-dir='+profile,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','http://127.0.0.1:4357/',
],{timeout:210000,stdio:'ignore'})
child.on('exit',async()=>{console.log('Unexpected requests',missed);await app.close();process.exit(passed?0:1)})
