import { createServer } from 'node:http'
import { mkdtemp,readFile,readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'

const record=process.argv.includes('--record')
const assets=await readdir('dist/assets')
const voice=assets.find(s=>s.startsWith('voice.worker-'))
const html=await readFile('dist/index.html','utf8')
const profile=await mkdtemp(join(tmpdir(),'care-voice-'))
let child,passed=false,blockModels=false
const script=`
window.onerror=(message)=>fetch('/report?error='+encodeURIComponent(message))
const frame=document.querySelector('iframe')
async function run(){
    try{
        await new Promise(r=>setTimeout(r,2500))
        const app=frame.contentDocument.body.innerText
        if(!app.includes('OpenStreetMap')) throw Error('Missing directory '+app.slice(0,100))
        const doc=frame.contentDocument
        if(!doc.querySelector('.care-map canvas') || !doc.querySelector('.care-cluster')) throw Error('Map did not render')
        const search=doc.querySelector('.care-tools input[type=search]')
        Object.getOwnPropertyDescriptor(frame.contentWindow.HTMLInputElement.prototype,'value').set.call(search,'Dhaka')
        search.dispatchEvent(new Event('input',{bubbles:true}))
        await new Promise(r=>setTimeout(r,350))
        doc.querySelector('.show-place').click()
        await new Promise(r=>setTimeout(r,350))
        if(!doc.querySelector('.leaflet-popup-content strong')) throw Error('No map popup')
        if (${record}) {
            doc.querySelector('.library-back').click()
            const wait=async test=>{
                for(let i=0;i<150;i++){
                    if(test()) return
                    await new Promise(r=>setTimeout(r,250))
                }
                throw Error('Voice UI timeout '+doc.querySelector('.care-actions')?.innerText)
            }
            await wait(()=>doc.querySelector('.care-actions button[aria-pressed]'))
            const mic=doc.querySelector('.care-actions button[aria-pressed]')
            mic.click()
            await wait(()=>mic.getAttribute('aria-pressed')==='true')
            await new Promise(r=>setTimeout(r,3200))
            mic.click()
            const area=doc.querySelector('.composer-area textarea[placeholder]')
            await wait(()=>area.value.length)
            if(!/headache|head ache/i.test(area.value)) throw Error('Unexpected test transcript '+area.value)
        }
        async function call(data){
            const w=new Worker('/assets/${voice}',{type:'module'})
            return new Promise((resolve,reject)=>{
                w.onmessage=e=>{w.terminate();resolve(e.data)}
                w.onerror=e=>reject(Error(e.message))
                w.postMessage(data)
            })
        }
        const ready=await call({})
        if(!ready.ready) throw Error('Preparation failed')
        await fetch('/offline')
        const result=await call({audio:new Float32Array(16000),language:'bn'})
        if(typeof result.text!=='string') throw Error('Browser inference failed')
        await fetch('/report?pass=1')
    }catch(e){await fetch('/report?error='+encodeURIComponent(e.message))}
}
run()`
const server=createServer(async(req,res)=>{
    const path=req.url
    if(path.startsWith('/report?')){
        console.log(path)
        passed=path==='/report?pass=1'
        res.end()
        child.kill()
        return
    }
    if(path==='/offline'){blockModels=true;res.end();return}
    if(path==='/'){res.setHeader('Content-Type','text/html');res.end('<iframe src="/resources#nearby"></iframe><script>'+script+'</script>');return}
    if(path==='/resources'){res.setHeader('Content-Type','text/html');res.end(html);return}
    if(!/^\/(assets|aiModels\/whisper)\/[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..')||blockModels&&path.startsWith('/aiModels/')){
        res.writeHead(404).end()
        return
    }
    try{
        const type=path.endsWith('.css')?'text/css':path.endsWith('.wasm')?'application/wasm':path.endsWith('js')?'text/javascript':'application/octet-stream'
        res.setHeader('Content-Type',type)
        res.setHeader('Cache-Control','no-store')
        res.end(await readFile('dist'+path))
    }catch{res.writeHead(404).end()}
})
server.listen(0,'127.0.0.1',()=>{
    child=spawn(process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',[
        ...(record?['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+join(process.cwd(),'node_modules','voice-check.wav')]:[]),
        '--headless','--disable-background-networking','--no-first-run','--user-data-dir='+profile,
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','http://127.0.0.1:'+server.address().port+'/',
    ],{timeout:90000,stdio:'ignore',windowsHide:true})
    child.once('error',e=>{console.error(e.message);process.exit(1)})
    child.on('exit',()=>{server.close();process.exit(passed?0:1)})
})
