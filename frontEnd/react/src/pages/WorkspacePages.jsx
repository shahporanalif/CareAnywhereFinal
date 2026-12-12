import { FiActivity, FiCompass, FiSettings } from 'react-icons/fi'
import { Link } from 'react-router'
import LocalDataControls from '../components/common/LocalDataControls'
import { LanguageSelect, ThemeSelect } from '../components/common/Preferences'
import { useWorkspace } from '../contexts/Workspace'

function Page({ icon: Icon, title, intro, children }) {
    return <section className="page">
        <div className="hero-mark"><Icon /></div>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
        {children}
    </section>
}

export function Settings() {
    const { t, experimentalBuild, experimentalSkin, setExperimentalSkin } = useWorkspace()
    return <Page icon={FiSettings} title={t.settings} intro={t.settingsIntro}>
        <div className="settings-card">
            <label>{t.theme}<ThemeSelect /></label>
            <label>{t.language}<LanguageSelect /></label>
            <label>{t.phaseExperimental}<input type="checkbox" disabled={!experimentalBuild} checked={experimentalSkin}
                onChange={(event) => setExperimentalSkin(event.target.checked)} /></label>
            <p>{experimentalBuild ? t.phaseExperimentText : t.phaseImageDisabled}</p>
        </div>
        <LocalDataControls />
    </Page>
}

export function About() {
    const { t } = useWorkspace()
    return <Page icon={FiActivity} title={t.about} intro={t.aboutIntro}><p>{t.ragAbout}</p></Page>
}

export function NotFound() {
    const { t } = useWorkspace()
    return <Page icon={FiCompass} title={t.missing}><Link className="page-link" to="/">{t.back}</Link></Page>
}




