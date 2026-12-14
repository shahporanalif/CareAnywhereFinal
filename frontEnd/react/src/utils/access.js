export function distance([a,b],[x,y]) {
    const rad=Math.PI/180
    const h=Math.sin((x-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(x*rad)*Math.sin((y-b)*rad/2)**2
    return 12742*Math.asin(Math.sqrt(Math.min(1,h)))
}

export function nearby(rows,point,kind,query) {
    const filter=query.trim().toLowerCase()
    return rows.filter(([name,type,,,district])=>(!kind||type===kind) &&
        (name+' '+(district??'')).toLowerCase().includes(filter))
        .map(row=>({row,km:point?distance(point,row.slice(2,4)):null}))
        .sort((a,b)=>point?a.km-b.km:a.row[0].localeCompare(b.row[0])).slice(0,6)
}

// Research baseline for weekly area-level counts. No individual records or risk estimates.
export function weeklyTrend(data,point,now=Date.now()) {
    if (!Array.isArray(data)||data.length>500) throw Error('format')
    const areas=data.map(area=>{
        const {lat,lon,weeks,weekEnding,source,name,condition,radiusKm}=area
        const end=Date.parse(weekEnding+'T00:00:00Z')
        if (![lat,lon,radiusKm,end].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lon)>180 ||
            radiusKm<=0 || radiusKm>100 || ![name,condition,source].every(s=>typeof s==='string' && s.trim() && s.length<=180) ||
            !Array.isArray(weeks) || weeks.length<8 || weeks.length>520 || !weeks.every(n=>Number.isSafeInteger(n)&&n>=0&&n<1e8) ||
            new Date(end).toISOString().slice(0,10)!==weekEnding || now<end) throw Error('format')
        const mean=values=>values.reduce((a,b)=>a+b,0)/values.length
        const expected=mean(weeks.slice(-4))
        const previous=mean(weeks.slice(-8,-4))
        const errors=weeks.slice(4).map((n,i)=>Math.abs(n-mean(weeks.slice(i,i+4))))
        return {name,condition,source,weekEnding,expected,previous,mae:mean(errors),
            stale:now-end>14*86400000,km:distance(point,[lat,lon]),radiusKm}
    })
    return areas.filter(area=>area.km<=area.radiusKm).sort((a,b)=>a.km-b.km).slice(0,5)
}

export function measure(chats) {
    const answers=chats.flatMap(chat=>chat.messages.filter(m=>m.role==='assistant'&&m.access))
    return [answers.length,answers.filter(m=>m.access.offline).length,
        answers.filter(m=>m.access.urgent).length,answers.filter(m=>m.access.cited).length]
}

export function mortalityTrend(text) {
    // HMD Deaths_1x1 format. Only sum complete single-age years. Do not infer individual risk.
    const groups=new Map()
    for(const line of text.split(/\r?\n/)) {
        const fields=line.trim().split(/\s+/)
        if(!/^\d{4}$/.test(fields[0]) || fields.length!==5) continue
        const [year,age,,,total]=fields
        if(!/^(?:0|[1-9]\d?|10\d|110\+)$/.test(age)) continue
        if(!groups.has(year)) groups.set(year,new Map())
        const counts=groups.get(year)
        if(counts.has(age)) throw Error('Duplicate age')
        counts.set(age,Number(total))
    }
    const rows=[]
    for(const [year,counts] of groups) {
        const values=[...counts.values()]
        if(counts.size===111 && values.every(x=>Number.isFinite(x) && x>=0))
            rows.push([year,Math.round(values.reduce((a,b)=>a+b,0))])
    }
    if(!rows.length) throw Error('No complete years')
    return rows.sort((a,b)=>a[0]-b[0]).slice(-10)
}
