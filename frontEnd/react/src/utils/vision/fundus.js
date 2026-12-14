import { checkResponse } from '../ai/transfer.js'
import { skinCache } from '../ai/skinCache.js'
import { assessPixels } from './quality.js'

export const folds = [
    'ff56661957df2c142694e3ac718e0d469040572ffb5b7a4d918e0d990f2b5655',
    'a00186d5cc7e77484c92a671cbd452d5c82b483652b46cd0f4c87910f41bf6b6',
    '51ec996b0374366c276c59ceec05ec5837edf8b554e4c84b134cb4d101ed7a0e',
    '1fa374c3fe51a922b9e9eea12f184ee06880ac5b817dea47f517cec65c174a05',
    'b4be10cb8626e3b4ec1e9b5b53ce16736193f9ddeeee19ac93537bbeb2d82b5d',
]
const key = hash => '/aiModels/' + hash + '.onnx'
const verify = (response,hash) => checkResponse(response,{ hash, bytes:16009989 })

export async function installFolds(signal) {
    const cache = await caches.open(skinCache)
    for (const [i,hash] of folds.entries()) {
        if (await cache.match(key(hash))) continue
        const response = await fetch('/local-vision/fold' + (i+1), { signal, redirect:'error', cache:'no-store' })
        await verify(response.clone(), hash)
        await cache.put(key(hash), response)
    }
}

export function foldSummary(values) {
    if (values.length !== 5 || !values.every(Number.isFinite)) throw Error('Invalid ensemble')
    const mean = values.reduce((a,b) => a+b,0) / values.length
    const spread = Math.sqrt(values.reduce((sum,x) => sum+(x-mean)**2,0) / (values.length-1))
    return { mean, spread }
}

function pixels(photo) {
    const { width:w, height:h } = photo
    const canvas = new OffscreenCanvas(w,h)
    const ctx = canvas.getContext('2d', { alpha:false })
    ctx.drawImage(photo,0,0)
    const rgba = ctx.getImageData(0,0,w,h).data
    let left=w, right=-1, top=h, bottom=-1
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
        const i = (y*w+x)*4
        if (Math.round(.299*rgba[i]+.587*rgba[i+1]+.114*rgba[i+2]) <= 7) continue
        left=Math.min(left,x)
        right=Math.max(right,x)
        top=Math.min(top,y)
        bottom=Math.max(bottom,y)
    }
    const width=right-left+1, height=bottom-top+1
    if (Math.min(width,height)<384) throw Error('Insufficient resolution')
    const scale = 512 / Math.max(width,height)
    const square = new OffscreenCanvas(512,512).getContext('2d',{alpha:false})
    square.imageSmoothingQuality='high'
    square.drawImage(canvas,left,top,width,height,(512-width*scale)/2,(512-height*scale)/2,width*scale,height*scale)
    const normalized = new OffscreenCanvas(384,384).getContext('2d')
    normalized.drawImage(square.canvas,0,0,384,384)
    const data = normalized.getImageData(0,0,384,384).data
    assessPixels(data,384)
    const input = new Float32Array(384*384*3)
    const mean=[.485,.456,.406], std=[.229,.224,.225]
    for(let i=0;i<384*384;i++) for(let c=0;c<3;c++)
        input[c*384*384+i]=(data[4*i+c]/255-mean[c])/std[c]
    return input
}

// Browser resampling differs from OpenCV/PIL. No clinical thresholds or grades.
export async function compareFolds(file,ort) {
    const photo = await createImageBitmap(file)
    let tensor
    try { tensor = new ort.Tensor('float32',pixels(photo),[1,3,384,384]) }
    finally { photo.close() }
    const results=[]
    try {
        for (const hash of folds) {
            const response = await caches.match(key(hash),{cacheName:skinCache})
            await verify(response.clone(),hash)
            const session = await ort.InferenceSession.create(new Uint8Array(await response.arrayBuffer()),{executionProviders:['wasm']})
            let output
            try {
                output = await session.run({ [session.inputNames[0]]: tensor })
                const values = output[session.outputNames[0]].data
                if (values.length !== 1) throw Error('Wrong output')
                results.push(values[0])
            } finally {
                Object.values(output ?? {}).forEach(t => t.dispose())
                await session.release()
            }
        }
        return foldSummary(results)
    } finally { tensor.dispose() }
}
