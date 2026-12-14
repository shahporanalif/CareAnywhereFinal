import { readFileSync, writeFileSync } from 'node:fs'
const dir='data/sources/osm/'
const { features }=JSON.parse(readFileSync(dir+'health_facilities.geojson'))
const facilities=[]
const seen=new Set()
for(const {properties:p,geometry:g} of features) {
    const kind=p.amenity || p.healthcare
    const name=p.name || p.name_en || p.name_bn
    if (!name || !['clinic','hospital','pharmacy'].includes(kind) || p.adm0_pcode!=='BGD') continue
    const coords=g.type==='Point' ? [g.coordinates] : g.type==='Polygon' ? g.coordinates[0] : g.type==='MultiPolygon' ? g.coordinates[0][0] : []
    if (!coords.length) continue
    const [lon,lat]=[0,1].map(i=>Number((coords.reduce((a,c)=>a+c[i],0)/coords.length).toFixed(5)))
    if (!(lat>20 && lat<27 && lon>87 && lon<93)) continue
    const key=[name,lat.toFixed(3),lon.toFixed(3)].join('/')
    if (seen.has(key)) continue
    seen.add(key)
    facilities.push([name,kind,lat,lon,p.adm2_name,p.id])
}
if(!facilities.length) throw Error('Missing facilities')
const date=readFileSync(dir+'README.txt','utf8').match(/Generated:\s*(\d{4}-\d\d-\d\d)/)[1]
writeFileSync('frontEnd/react/src/utils/bdFacilities.json',JSON.stringify({date,facilities}))
console.log(date,facilities.length,Object.fromEntries(['clinic','hospital','pharmacy'].map(k=>[k,facilities.filter(f=>f[1]===k).length])))
