import { FiActivity, FiCpu, FiMenu, FiUser, FiX } from 'react-icons/fi'
import { Link } from 'react-router'
import { useWorkspace } from '../../contexts/Workspace'
import { ThemeSelect } from '../common/Preferences'
import LocalStatus from '../common/LocalStatus'

export default function Header({ expanded, onToggle, onNavigate }) {
    const { t, language } = useWorkspace()
    return (
        <header className="header">
            <button type="button" className="icon-button nav-toggle" onClick={onToggle} aria-expanded={expanded}
                aria-controls="navigation" aria-label={expanded ? t.closeNav : t.openNav}>
                {expanded ? <FiX /> : <FiMenu />}
            </button>
            <Link className="brand" to="/"><span className="brand-mark"><FiActivity /></span>CareAnywhere</Link>
            <div className="header-tools">
                <Link className="status model" to="/resources" onClick={onNavigate}>
                    <FiCpu /><LocalStatus language={language} />
                </Link>
                <ThemeSelect />
                <Link className="icon-button profile" to="/sign-in" aria-label={t.profile}><FiUser /></Link>
            </div>
        </header>
    )
}

