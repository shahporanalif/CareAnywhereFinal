import { Link } from 'react-router'
import { library } from '../../../utils/library.js'
import { meshUrl } from '../../../utils/mesh.js'
import { guidanceLinks, isEmergencyCareText, localizeCareText } from '../../../utils/ai/immediateCare.js'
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

const guidanceBangla = {
    adultFever:'প্রাপ্তবয়স্কদের জ্বর', dehydration:'পানিশূন্যতা',
    hayFever:'পরাগরেণুর অ্যালার্জি', redEye:'চোখ লাল হওয়া', itch:'চুলকানি', eczema:'একজিমা',
    breath:'শ্বাসকষ্ট', abdomen:'পেটে ব্যথা',
    contactDermatitis:'সংস্পর্শজনিত ডার্মাটাইটিস', ringworm:'দাদ',
    heart:'হার্ট অ্যাটাক', cut:'কাটা ও আঁচড়', head:'মাথাব্যথা', medicine:'প্রাপ্তবয়স্কদের প্যারাসিটামল',
}

function Guidance({ keys, language, referenceLabel }) {
    return <small>{referenceLabel && <strong>{referenceLabel} · </strong>}{keys.map(key => guidanceLinks[key] && <a key={key} className="page-link"
        href={guidanceLinks[key]} target="_blank" rel="noreferrer">NHS · {language==='bn' ? guidanceBangla[key] : guidanceLinks[key].split('/').at(-2).replaceAll('-', ' ')}</a>)}</small>
}

export function WarningResponse({ text, urgent, emergency, language }) {
    const isEmergency = emergency || (urgent && isEmergencyCareText(text))
    if (urgent || isEmergency) return <div role="alert" className={isEmergency ? 'response-card emergency-response' : 'response-card urgent-response'}>
        <FiAlertTriangle aria-hidden="true" /> <strong>{text}</strong>
        {isEmergency && <div>
            <p><a className="page-link" href="tel:999">
                {language === 'bn' ? 'বাংলাদেশে জরুরি অ্যাম্বুলেন্সের জন্য ৯৯৯-এ কল করুন' : 'In Bangladesh, call 999 for an emergency ambulance'}
            </a></p>
            <p><Link className="page-link" to="/resources?facility=hospital#nearby">
                {language === 'bn' ? 'কাছের হাসপাতালের মানচিত্র খুলুন' : 'Open the nearby hospital map'}
            </Link></p>
        </div>}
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

export default function Response({ block, onSelect, language }) {
    const Component = components[block.type]
    if (!Component) return null
    if (block.subtle) return <div className="answer-topic"><strong>{block.section}</strong> <small>{block.text}</small></div>
    const section=block.section
    const text=localizeCareText(block.text, language)
    if (language==='bn' && block.type==='citedText' && !/\p{Script=Bengali}/u.test(text)) {
        return <details className="pdf-note">
            <summary>মূল ইংরেজি উদ্ধৃতি {block.ids.map(id=>'['+id+']').join(' ')}</summary>
            <Component {...block} />
        </details>
    }
    return <>
        {section && <h3 className="answer-section">{section}</h3>}
        <Component {...block} text={text} language={language} onSelect={onSelect} />
    </>
}


