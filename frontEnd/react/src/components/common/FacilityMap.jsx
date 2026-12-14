import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import districts from '../../utils/bdDistricts.json'
import dataset from '../../utils/bdFacilities.json'

const colors={hospital:'#b42343',clinic:'#1155b0',pharmacy:'#00734f'}
const copy={
    en:['Bangladesh facility map','Show all','My position','Online streets · shares the viewed area with OpenStreetMap','Street tiles unavailable. Offline map remains available.','Locations','Open map'],
    bn:['বাংলাদেশের স্বাস্থ্যসেবার মানচিত্র','সব দেখুন','আমার অবস্থান','অনলাইনে রাস্তা দেখুন · প্রদর্শিত এলাকার তথ্য OpenStreetMap-এ যাবে','রাস্তার মানচিত্র পাওয়া যায়নি। অফলাইন মানচিত্র চালু আছে।','প্রতিষ্ঠান','মানচিত্র খুলুন'],
}
function popup([name,kind,,,district,id],t,types) {
    const node=document.createElement('div')
    const title=document.createElement('strong')
    title.textContent=name
    const link=document.createElement('a')
    link.href='https://www.openstreetmap.org/'+id
    link.target='_blank'
    link.rel='noreferrer'
    link.textContent=t[6]
    node.append(title,document.createElement('br'),types[kind]+' · '+(district??''),document.createElement('br'),link)
    return node
}

export default function FacilityMap({language,labels,point,kind,query,focus}) {
    const root=useRef(null)
    const view=useRef(null)
    const [streets,setStreets]=useState(false)
    const [failed,setFailed]=useState(false)
    const t=copy[language]
    const filter=query.trim().toLowerCase()
    const rows=useMemo(()=>dataset.facilities.filter(([name,type,,,district])=>(!kind||type===kind)&&
        (name+' '+(district??'')).toLowerCase().includes(filter)),[kind,filter])
    useEffect(()=>{
        const map=L.map(root.current,{preferCanvas:true,minZoom:5,maxZoom:18,scrollWheelZoom:false,zoomSnap:0.25})
        const land=L.geoJSON(districts,{interactive:false,style:{color:'#5b8783',weight:1,fillColor:'#e8f4ec',fillOpacity:1}}).addTo(map)
        const bounds=land.getBounds()
        map.fitBounds(bounds,{padding:[8,8]})
        map.attributionControl.setPrefix(false)
        map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>')
        const observer=new ResizeObserver(()=>map.invalidateSize())
        observer.observe(root.current)
        view.current={map,land,bounds}
        return ()=>{observer.disconnect();map.remove();view.current=null}
    },[])
    useEffect(()=>{
        const {map,land}=view.current
        if (!streets) return
        const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18})
        tiles.once('tileerror',()=>{setFailed(true);setStreets(false)})
        tiles.once('tileload',()=>{if(map.hasLayer(tiles)) land.setStyle({fillOpacity:0,opacity:0.2})})
        tiles.addTo(map)
        return ()=>{tiles.off('tileerror');tiles.remove();land.setStyle({fillOpacity:1,opacity:1})}
    },[streets])
    useEffect(()=>{
        const {map,bounds}=view.current
        const group=L.layerGroup().addTo(map)
        const types={hospital:labels[5],clinic:labels[6],pharmacy:labels[7]}
        const cells=new Map()
        const draw=()=>{
            group.clearLayers()
            cells.clear()
            const frame=map.getBounds().pad(.12)
            for(const row of rows) {
                const xy=[row[2],row[3]]
                if(!frame.contains(xy)) continue
                const p=map.latLngToContainerPoint(xy)
                const cell=map.getZoom()>=16?row[5]:Math.floor(p.x/40)+','+Math.floor(p.y/40)
                if(!cells.has(cell)) cells.set(cell,[])
                cells.get(cell).push(row)
            }
            for (const batch of cells.values()) {
                const row=batch[0]
                if(batch.length===1) {
                    L.circleMarker([row[2],row[3]],{radius:8,color:'#fff',weight:2,fillColor:colors[row[1]],fillOpacity:1})
                        .bindPopup(()=>popup(row,t,types)).addTo(group)
                } else {
                    const area=L.latLngBounds(batch.map(r=>[r[2],r[3]]))
                    const icon=L.divIcon({className:'care-cluster',html:String(batch.length),iconSize:[36,36]})
                    L.marker(area.getCenter(),{icon,title:t[5]+' · '+batch.length}).on('click',()=>{
                        map.setView(area.getCenter(),Math.min(17,map.getZoom()+2))
                    }).addTo(group)
                }
            }
            if(point) L.circleMarker(point,{radius:10,color:'#fff',weight:3,fillColor:'#8338d1',fillOpacity:1})
                .bindTooltip(t[2],{permanent:true,direction:'right'}).addTo(group)
        }
        map.closePopup()
        if(focus) {
            root.current.scrollIntoView({block:"nearest"})
            const xy=[focus[2],focus[3]]
            map.setView(xy,16,{animate:false})
            L.popup().setLatLng(xy).setContent(popup(focus,t,types)).openOn(map)
        } else if(filter&&rows.length) map.fitBounds(rows.map(r=>[r[2],r[3]]),{padding:[24,24],maxZoom:15,animate:false})
        else if(point) map.setView(point,13,{animate:false})
        else map.fitBounds(bounds,{padding:[8,8],animate:false})
        map.on('moveend',draw)
        draw()
        return ()=>{map.off('moveend',draw);group.remove()}
    },[point,focus,rows,labels,t,filter])
    return <section className="facility-map">
        <div ref={root} role="region" aria-label={t[0]} className="care-map"/>
        <div className="care-actions">
            <button className="secondary" type="button" onClick={()=>view.current.map.fitBounds(view.current.bounds)}>{t[1]}</button>
            <strong>{rows.length.toLocaleString()} {t[5]}</strong>
            {Object.values(colors).map((color,i)=><span key={color}><i style={{backgroundColor:color}}/> {labels[5+i]}</span>)}
        </div>
        <label><input type="checkbox" checked={streets} onChange={e=>{setFailed(false);setStreets(e.target.checked)}}/> {t[3]}</label>
        {failed&&<p role="status">{t[4]}</p>}
        <small><a href="https://www.geoboundaries.org/" target="_blank" rel="noreferrer">geoBoundaries · BBS / OCHA ROAP</a> · CC BY 3.0 IGO</small>
    </section>
}
