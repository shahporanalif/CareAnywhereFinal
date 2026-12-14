import { libraryCopy } from '../../utils/libraryCopy.js'
import icu from '../../utils/icuResearch.json'
import { researchCopy } from '../../utils/researchCopy.js'
import { useState } from 'react'
import { series, date, labels, describe, demoRows, demoUrl } from '../../utils/healthStats.js'

export default function HealthStats({ language }) {
    const t = labels[language] ?? labels.en
    const [code, setCode] = useState('WHOSIS_000001')
    const item = series.find(s => s.code === code) ?? series[0]
    const years = [...new Set(item.rows.map(r => r[0]))]
    const [year, setYear] = useState(null)
    const selected = year ?? years[0]
    return <section className="settings-card" id="statistics" tabIndex={-1}>
        <h2>{t.title}</h2>
        <label>{t.indicator}
            <select style={{ width: '100%' }} value={item.code} onChange={e => {
                setCode(e.target.value)
                setYear(null)
            }}>
                {series.map(s => <option value={s.code} key={s.code}>{s.name}</option>)}
            </select>
        </label>
        <label>{t.year} <select value={selected} onChange={e => setYear(Number(e.target.value))}>
            {years.map(y => <option key={y}>{y}</option>)}
        </select></label>
        <p>{item.name} · {item.unit ?? t.unknown}</p>
        <div aria-live="polite">{item.rows.filter(r => r[0] === selected).map((r,i) =>
            <p key={i}>{describe(r,t)}</p>)}</div>
        <a className="page-link" href={item.url} target="_blank" rel="noreferrer">{t.source} · WHO GHO · {item.code} · {date}</a>
        <p>{t.note}</p>
    </section>
}

export function DemoResearch({ language }) {
    const t = labels[language]
    return <details className="settings-card">
        <summary>{libraryCopy[language].demo}</summary>
        <p>{t.scope}</p>
        {demoRows(t).map(line => <p key={line}>{line}</p>)}
        <a className="page-link" href={demoUrl} target="_blank" rel="noreferrer">{t.source} · PhysioNet · ODbL 1.0</a>
        <details>
            <summary>{researchCopy[language].icu}</summary>
            <p>CRWS · {icu.trees} trees · MIMIC-IV Demo {icu.evaluated}/{icu.firstStays} · AUROC {icu.demoAuc}</p>
            <p>{researchCopy[language].caveat}</p>
            <a href="https://huggingface.co/amanchandra/crws-icu-mortality" target="_blank" rel="noreferrer">amanchandra/crws-icu-mortality</a>
        </details>
        <p>{t.note}</p>
    </details>
}
