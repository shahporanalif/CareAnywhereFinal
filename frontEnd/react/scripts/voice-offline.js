import { createServer } from 'node:http'
import { mkdtemp,readFile,readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'

const bengaliRecording=process.argv.includes('--record-bn')
const record=bengaliRecording || process.argv.includes('--record')
const recordingPath=process.env.CARE_VOICE_TEST_AUDIO || join(process.cwd(),'node_modules','voice-check.wav')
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
                for(let i=0;i<480;i++){
                    if(test()) return
                    await new Promise(r=>setTimeout(r,250))
                }
                throw Error('Voice UI timeout '+doc.querySelector('.care-actions')?.innerText)
            }
            await wait(()=>doc.querySelector('.care-actions button[aria-pressed]'))
            const mic=doc.querySelector('.care-actions button[aria-pressed]')
            const speechLanguage=doc.querySelector('.care-actions select')
            speechLanguage.value='${bengaliRecording?'bn':'en'}'
            speechLanguage.dispatchEvent(new Event('change',{bubbles:true}))
            mic.click()
            await wait(()=>mic.getAttribute('aria-pressed')==='true')
            await new Promise(r=>setTimeout(r,${bengaliRecording?2350:3200}))
            mic.click()
            const area=doc.querySelector('.composer-area textarea[placeholder]')
            await wait(()=>area.value.length)
            const expected=${bengaliRecording?'/পণ্য|খালাস/u':'/headache|head ache/i'}
            if(!expected.test(area.value)) throw Error('Unexpected test transcript '+area.value)
            await fetch('/transcript?text='+encodeURIComponent(area.value))
            if (${bengaliRecording}) {
                const input=Object.getOwnPropertyDescriptor(frame.contentWindow.HTMLTextAreaElement.prototype,'value')
                input.set.call(area,'ami bollam matha betha korche')
                area.dispatchEvent(new frame.contentWindow.Event('input',{bubbles:true}))
                await wait(()=>doc.querySelector('button.send[type=submit]:not(:disabled)'))
                doc.querySelector('button.send[type=submit]').click()
                await wait(()=>doc.querySelector('.message.assistant')?.innerText.includes('মাথাব্যথা'))
                if(doc.querySelector('.message.assistant').innerText.includes('A sudden extremely painful headache'))
                    throw Error('Banglish reply displayed English care text')
            }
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
        const banglaReady=await call({language:'bn'})
        if(!ready.ready || !banglaReady.ready) throw Error('Preparation failed')
        await fetch('/offline')
        const result=await call({audio:new Float32Array(16000),language:'bn'})
        if(typeof result.text!=='string' || result.language!=='bn') throw Error('Explicit Bangla inference failed')
        const detected=await call({audio:new Float32Array(16000),language:'auto'})
        if(typeof detected.text!=='string' || !['bn','en'].includes(detected.language)) throw Error('Automatic speech language inference failed')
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
    if(path.startsWith('/transcript?')){console.log(new URL(path,'http://localhost').searchParams.get('text'));res.end();return}
    if(path==='/offline'){blockModels=true;res.end();return}
    if(path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<iframe src="/resources#nearby"></iframe><script>'+script+'</script>');return}
    if(path==='/resources'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return}
    if(!/^\/(assets|aiModels\/(?:whisper-base|whisper-bangla))\/[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..')||blockModels&&path.startsWith('/aiModels/')){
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
            '--use-file-for-fake-audio-capture='+recordingPath]:[]),
        '--headless','--disable-background-networking','--no-first-run','--user-data-dir='+profile,
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','http://127.0.0.1:'+server.address().port+'/',
    ],{timeout:245000,stdio:'ignore',windowsHide:true})
    child.once('error',e=>{console.error(e.message);process.exit(1)})
    child.on('exit',()=>{server.close();process.exit(passed?0:1)})
})
