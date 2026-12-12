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

export function WarningResponse({ text }) {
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

function CitedText({ text, ids }) {
    return <p className="plain-text">{text} <small>{ids.map((id) => '[' + id + ']').join(' ')}</small></p>
}

function Source({ source, pageLabel, linkLabel, excerpts }) {
    return <details className="response-card" open={excerpts || undefined}>
        <summary>[{source.id}] {source.title} · {pageLabel} {source.page}</summary>
        {source.heading && <strong>{source.heading}</strong>}
        <blockquote aria-label={linkLabel}>{source.text}</blockquote>
    </details>
}

const components = {
    citedText: CitedText, source: Source,
    text: TextResponse, markdown: MarkdownResponse, image: ImageResponse, table: TableResponse,
    card: CardResponse, citations: CitationsResponse, warning: WarningResponse,
    classification: ClassificationResponse, followUp: FollowUpResponse,
}

export default function Response({ block, onSelect }) {
    const Component = components[block.type]
    return Component ? <Component {...block} onSelect={onSelect} /> : null
}


