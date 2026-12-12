import { useWorkspace } from '../../contexts/Workspace'

export default function SkinSwitch() {
    const { t, experimentalBuild, experimentalSkin, setExperimentalSkin } = useWorkspace()
    return <div className="skin-switch">
        <label>
            <strong>{t.phaseExperimental}</strong>
            <input type="checkbox" role="switch" checked={experimentalSkin} disabled={!experimentalBuild}
                onChange={event => setExperimentalSkin(event.target.checked)} />
        </label>
        <p>{experimentalBuild ? t.phaseExperimentText : t.skinBuildUnavailable}</p>
    </div>
}
