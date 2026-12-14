import { library } from '../../../utils/library.js'
import { meshUrl } from '../../../utils/mesh.js'
import { guidanceLinks } from '../../../utils/ai/immediateCare.js'
import Markdown from 'react-markdown'
import { FiAlertTriangle, FiBookOpen } from 'react-icons/fi'

export function TextResponse({ text }) { return <p className="plain-text">{text}</p> }
export function MarkdownResponse({ text }) { return <div className="markdown"><Markdown skipHtml components={{ img: () => null, a: ({ children }) => <span>{children}</span> }}>{text}</Markdown></div> }
export function ImageResponse({ src, alt }) { return <img className="response-image" src={src} alt={alt} /> }

export function TableResponse({ caption, columns, rows }) {
    return <div className="table-scroll"><table>
        <caption>{caption}</caption>
        <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>)}</tbody>
    </table></div>
}

export function CardResponse({ title, text }) {
    return <section className="response-card"><h3>{title}</h3><TextResponse text={text} /></section>
}

export function CitationsResponse({ title, sources }) {
    return <section className="response-card">
        <h3><FiBookOpen />{title}</h3>
        <ol>{sources.map(({ title: label, publication, location }, index) => (
            <li key={index}><cite>{label}</cite>{publication && <span> · {publication}</span>}{location && <span> · {location}</span>}</li>
        ))}</ol>
    </section>
}

function Mesh({topic}) {
    const href=meshUrl(topic)
    return href && <small><a href={href} target="_blank" rel="noreferrer" className="page-link">NLM MeSH · {topic}</a></small>
}

function Guidance({ keys }) {
    return <small>{keys.map(key => guidanceLinks[key] && <a key={key} className="page-link"
        href={guidanceLinks[key]} target="_blank" rel="noreferrer">NHS · {guidanceLinks[key].split('/').at(-2).replaceAll('-', ' ')}</a>)}</small>
}

export function WarningResponse({ text, urgent }) {
    if (urgent) return <div role="alert" className="response-card" style={{border:'2px solid currentColor'}}>
        <FiAlertTriangle aria-hidden="true" /> <strong>{text}</strong>
    </div>
    return <p className="warning"><FiAlertTriangle aria-hidden="true" />{text}</p>
}

export function ClassificationResponse({ title, results }) {
    return <section className="response-card"><h3>{title}</h3><dl>
        {results.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl></section>
}

export function FollowUpResponse({ title, questions, onSelect }) {
    return <section className="response-card"><h3>{title}</h3><ul>
        {questions.map((question) => <li key={question}><button type="button" className="secondary" onClick={() => onSelect(question)}>{question}</button></li>)}
    </ul></section>
}

function CitedText({ text, ids, bullet }) {
    return <p className={bullet?'plain-text answer-point':'plain-text answer-fact'}>{text} <small>{ids.map((id) => '[' + id + ']').join(' ')}</small></p>
}

export function PdfReferences({blocks}) {
    const groups=new Map()
    for (const block of blocks) {
        if (block.type!=='source') continue
        const key=JSON.stringify([block.source.documentHash,block.source.title,block.source.page])
        if (!groups.has(key)) groups.set(key,[])
        groups.get(key).push(block)
    }
    return Array.from(groups,([key,group])=><Source key={key} {...group[0]} group={group} />)
}

function Source({ source, pageLabel, linkLabel, excerpts, group=[{source}] }) {
    const guide=library.find(g=>g.hash===source.documentHash)
    const name=guide?.file?.endsWith('.pdf') ? guide.file.split('/').at(-1) : guide?.isbn ? 'WHO · '+(guide.isbn==='9789292800024'?'Skin handbook':guide.isbn==='9789240048959'?'Eye care':guide.title) : source.title
    return <details className="pdf-note" open={excerpts || undefined}>
        <summary>[{group.map(b=>b.source.id).join(', ')}] {name} · {pageLabel} {source.page}</summary>
        <div>{source.title}</div>
        {source.heading && <strong>{source.heading}</strong>}
        {group.map(({source:item})=><p key={item.id} aria-label={linkLabel}>[{item.id}] {item.text}</p>)}
    </details>
}

const components = {
    mesh: Mesh, guidance: Guidance, citedText: CitedText, source: Source,
    text: TextResponse, markdown: MarkdownResponse, image: ImageResponse, table: TableResponse,
    card: CardResponse, citations: CitationsResponse, warning: WarningResponse,
    classification: ClassificationResponse, followUp: FollowUpResponse,
}

export default function Response({ block, onSelect }) {
    const Component = components[block.type]
    if (!Component) return null
    if (block.subtle) return <div className="answer-topic"><strong>{block.section}</strong> <small>{block.text}</small></div>
    const section=block.section
    return <>
        {section && <h3 className="answer-section">{section}</h3>}
        <Component {...block} onSelect={onSelect} />
    </>
}


