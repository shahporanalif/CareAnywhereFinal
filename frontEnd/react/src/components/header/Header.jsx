import { FiActivity, FiCpu, FiMenu, FiUser, FiX } from 'react-icons/fi'
import { Link } from 'react-router'
import { useWorkspace } from '../../contexts/Workspace'
import { ThemeSelect } from '../common/Preferences'
import { useModels } from '../../contexts/modelContext'
import { useOffline } from '../../contexts/offlineContext'

export default function Header({ expanded, onToggle, onNavigate }) {
    const { t } = useWorkspace()
    const { online } = useOffline()
    const { cached, device, gpuReady, gpuStatus } = useModels()
    const modelStatus = cached.embedding === undefined ? t.phaseChecking
        : !cached.embedding ? t.model
        : !device.embedding ? t.unsupported
        : gpuReady ? t.qwenReady : gpuStatus === 'checking' ? t.qwenTesting : t.qwenOff
    return (
        <header className="header">
            <button type="button" className="icon-button nav-toggle" onClick={onToggle} aria-expanded={expanded}
                aria-controls="navigation" aria-label={expanded ? t.closeNav : t.openNav}>
                {expanded ? <FiX /> : <FiMenu />}
            </button>
            <Link className="brand" to="/"><span className="brand-mark"><FiActivity /></span>CareAnywhere</Link>
            <div className="header-tools">
                <span className="status"><i className={online ? 'connected' : ''} />{online ? t.online : t.offline}</span>
                <Link className="status model" to={cached.embedding ? "/resources#language-model" : "/resources"} onClick={onNavigate} aria-label={t.resources + ' · ' + modelStatus}>
                    <FiCpu /><span>{modelStatus}</span>
                </Link>
                <ThemeSelect />
                <Link className="icon-button profile" to="/sign-in" aria-label={t.profile}><FiUser /></Link>
            </div>
        </header>
    )
}

