import { useEffect, useRef } from 'react'
import { copy } from '../../utils/vision/copy.js'

export default function VisionOverlay({ url, map, language, alt }) {
    const ref = useRef(null)
    useEffect(() => {
        if (!ref.current) return
        const ctx = ref.current.getContext('2d')
        const pixels = ctx.createImageData(map.width, map.height)
        map.data.forEach((v, i) => pixels.data.set([255, map.kind === 'mask' ? 190 : 55, 0, 150 * v], i * 4))
        ctx.putImageData(pixels, 0, 0)
    }, [map])
    if (!map?.aligned || !['mask', 'map'].includes(map.kind) || map.width * map.height !== map.data.length) return null
    return <figure><div style={{ position: 'relative' }}>
        <img src={url} alt={alt} style={{ width: '100%', display: 'block' }} />
        <canvas ref={ref} width={map.width} height={map.height}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    </div><figcaption>{copy[language][map.kind]}</figcaption></figure>
}
