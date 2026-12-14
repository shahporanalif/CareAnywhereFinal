import { source,read,write,inventory,list,publish } from './common.mjs'
const units={
    MALARIA_EST_INCIDENCE:'per 1000 population at risk', MALARIA_EST_DEATHS:'deaths',
    SDGMALARIA:'per 1000 population at risk', WHS2_161:'per 100000 population',
    SA_0000001444:'per 100000', SA_0000001425:'DALYs per 100000',
    MDG_0000000020:'per 100000 population per year', MDG_0000000026:'per 100000 live births',
    MDG_0000000007:'per 1000 live births', NCDMORT3070:'%', WHOSIS_000001:'years'
}
export function normalize(row,country,code,page){
    if(row.SpatialDim!==country||row.IndicatorCode!==code||row.SpatialDimType!=='COUNTRY'||
        !Number.isInteger(row.TimeDim)||row.TimeDimType!=='YEAR'||(row.NumericValue!=null&&!Number.isFinite(row.NumericValue))) throw Error('Invalid WHO row '+code)
    return {country,code,year:row.TimeDim,id:row.Id,value:row.NumericValue??null,display:row.Value??null,
        unit:row.Unit??units[code]??null,low:row.Low??null,high:row.High??null,
        dimensions:[1,2,3].map(i=>[row['Dim'+i+'Type'],row['Dim'+i]]).concat([[row.DataSourceDimType,row.DataSourceDim]]),
        source:page.url,retrieved:page.at}
}
export async function processWho(id,country='BGD',base=source('who_gho')){
    if(!/^[0-9TZ.-]+$/.test(id)||id.includes('..')||!/^[A-Z]{3}$/.test(country)) throw Error('Bad arguments')
    const raw=base+'/raw/'+id
    const pages=name=>read(raw+'/'+name+'.pages.json')
    const catalog=name=>pages(name).flatMap(p=>read(raw+'/'+p.file).value)
    const countries=catalog('countries'), indicators=catalog('Indicator')
    if(!countries.some(c=>c.Code===country)) throw Error('Unknown country')
    const selected=[], rows=[], seen=new Set()
    const quality={duplicates:0,missingNumeric:0,missingUnit:0}
    for(const name of list(raw).filter(n=>n.startsWith(country+'_')&&n.endsWith('.pages.json'))){
        const code=name.slice(4,-11)
        const info=indicators.find(i=>i.IndicatorCode===code)
        if(!info) throw Error('Unknown indicator '+code)
        const years=[]
        for(const page of pages(country+'_'+code)){
            for(const r of read(raw+'/'+page.file).value){
                const row=normalize(r,country,code,page)
                const key=JSON.stringify([code,row.year,row.dimensions])
                if(seen.has(key)) quality.duplicates++
                seen.add(key)
                if(row.value===null) quality.missingNumeric++
                if(row.unit===null) quality.missingUnit++
                years.push(row.year)
                rows.push(row)
            }
        }
        selected.push({code,name:info.IndicatorName,count:years.length,range:years.length?[Math.min(...years),Math.max(...years)]:null})
    }
    if(!rows.length) throw Error('No observations')
    const summary={country,indicators:indicators.length,countries:countries.length,dengue:indicators.filter(i=>/dengue/i.test(i.IndicatorName)),selected,quality,count:rows.length}
    write(base+'/indicators/'+id+'.json',{countries,indicators})
    write(base+'/processed/'+id+'.json',rows)
    write(base+'/reports/'+id+'.json',summary)
    const files=await inventory(base,list(base).filter(f=>f.includes('/'+id+'/')||f.endsWith('/'+id+'.json')))
    publish(base,{dataset:'who_gho',id,status:'local',...summary,files})
    console.log(JSON.stringify(summary))
}
