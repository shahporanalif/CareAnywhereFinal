import { useWorkspace } from '../../contexts/Workspace'

export function ThemeSelect() {
    const { theme, setTheme, t } = useWorkspace()
    return (
        <select value={theme} aria-label={t.theme} onChange={(event) => setTheme(event.target.value)}>
            <option value="system">{t.system}</option>
            <option value="light">{t.light}</option>
            <option value="dark">{t.dark}</option>
        </select>
    )
}

export function LanguageSelect() {
    const { language, setLanguage, t } = useWorkspace()
    return (
        <select value={language} aria-label={t.language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
        </select>
    )
}
