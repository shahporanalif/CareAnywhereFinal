import { FiLock } from 'react-icons/fi'
import { Link } from 'react-router'
import { useWorkspace } from '../../contexts/Workspace'

export default function AuthPreview({ signup }) {
    const { t } = useWorkspace()
    const title = signup ? t.signUp : t.signIn
    return (
        <section className="page auth">
            <div className="hero-mark"><FiLock /></div>
            <h1>{title}</h1>
            <p>{t.authNotice}</p>
            <fieldset disabled>
                <label>{t.email}<input type="email" /></label>
                <label>{t.password}<input type="password" /></label>
                <button className="new-chat" type="button">{title}</button>
            </fieldset>
            <Link className="page-link" to={signup ? '/sign-in' : '/sign-up'}>{signup ? t.signIn : t.signUp}</Link>
        </section>
    )
}
