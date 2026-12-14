import { useEffect, useState } from 'react'
import { loadAttachment } from '../../../utils/database/localData'
import { ImageResponse } from './Response'

export default function SavedAttachment({ id, name, label, temporary=false, file, expired }) {
    const [src, setSrc] = useState(null)
    useEffect(() => {
        let mounted = true
        let url
        const attachment=temporary ? Promise.resolve(file) : loadAttachment(id)
        attachment.then((blob) => {
            if (!mounted || !blob) return
            url = URL.createObjectURL(blob)
            setSrc(url)
        }).catch(() => {})
        return () => {
            mounted = false
            if (url) URL.revokeObjectURL(url)
        }
    }, [id,temporary,file])
    if (temporary) return file ? <>
        {src && <ImageResponse src={src} alt={name} />}
        <small>{label}</small>
    </> : <small>{expired}</small>
    return src ? <ImageResponse src={src} alt={name} /> : <p>{label} · {name}</p>
}
