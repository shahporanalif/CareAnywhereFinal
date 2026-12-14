import { useState } from 'react'
import { libraryCopy } from '../../utils/libraryCopy'
import { FiMapPin, FiBookOpen, FiInfo, FiMessageCircle, FiPlus, FiSearch, FiSettings, FiUser } from 'react-icons/fi'
import { Link, NavLink } from 'react-router'
import { useWorkspace } from '../../contexts/Workspace'

export default function Sidebar({ onNavigate }) {
    const [query, setQuery] = useState('')
    const { chats, t, language } = useWorkspace()
    const filter = query.trim().toLocaleLowerCase()
    const results = chats.filter(({ title, messages }) => [title, ...messages.map(({ text }) => text)].some((value) => value.toLocaleLowerCase().includes(filter)))

    return (
        <aside className="sidebar" id="navigation">
            <Link to="/" onClick={onNavigate} className="new-chat"><FiPlus />{t.newChat}</Link>
            <nav className="sidebar-resources" aria-label={t.resources}>
                <NavLink to="/resources" onClick={onNavigate}><FiBookOpen /><span>{t.resources}</span></NavLink>
                <Link to="/resources#nearby" onClick={onNavigate}><FiMapPin /><span>{libraryCopy[language].tabs[3]}</span></Link>
            </nav>
            <label className="search"><FiSearch /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} /></label>
            <nav className="history" aria-label={t.history}>
                <h2>{t.history}</h2>
                {results.length === 0 && <p>{chats.length ? t.noMatches : t.noChats}</p>}
                {results.map(({ id, title }) => (
                    <NavLink key={id} to={'/chat/' + id} onClick={onNavigate}><FiMessageCircle /><span>{title}</span></NavLink>
                ))}
            </nav>
            <nav className="sidebar-links" aria-label={t.workspace}>
                <NavLink to="/settings" onClick={onNavigate}><FiSettings />{t.settings}</NavLink>
                <NavLink to="/about" onClick={onNavigate}><FiInfo />{t.about}</NavLink>
            </nav>
            <div className="guest"><span><FiUser /></span>{t.guest}</div>
        </aside>
    )
}
