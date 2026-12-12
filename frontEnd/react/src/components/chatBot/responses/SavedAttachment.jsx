import { useEffect, useState } from 'react'
import { loadAttachment } from '../../../utils/database/localData'
import { ImageResponse } from './Response'

export default function SavedAttachment({ id, name, label }) {
    const [src, setSrc] = useState(null)
    useEffect(() => {
        let mounted = true
        let url
        loadAttachment(id).then((blob) => {
            if (!mounted || !blob) return
            url = URL.createObjectURL(blob)
            setSrc(url)
        }).catch(() => {})
        return () => {
            mounted = false
            if (url) URL.revokeObjectURL(url)
        }
    }, [id])
    return src ? <ImageResponse src={src} alt={name} /> : <p>{label} · {name}</p>
}
