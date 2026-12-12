import { Route, Routes, useLocation, useParams } from 'react-router'
import { useWorkspace } from '../contexts/Workspace'
import WorkspaceLayout from '../layouts/WorkspaceLayout'
import AuthPreview from '../components/authentication/AuthPreview'
import Assistant from '../pages/Assistant'
import Resources from '../pages/Resources'
import { About, NotFound, Settings } from '../pages/WorkspacePages'

function AssistantRoute() {
    const location = useLocation()
    const { chatId } = useParams()
    const { chats, historyReady, t } = useWorkspace()
    if (chatId && !historyReady) return <p className="page" role="status">{t.loadingHistory}</p>
    if (chatId && !chats.some(({ id }) => id === chatId)) return <NotFound />
    const workspaceKey = location.state?.workspaceKey ?? location.key
    return <Assistant key={workspaceKey} chatId={chatId} workspaceKey={workspaceKey} />
}

export default function AppRoutes() {
    return (
        <Routes>
            <Route element={<WorkspaceLayout />}>
                <Route path="/" element={<AssistantRoute />} />
                <Route path="/chat/:chatId" element={<AssistantRoute />} />
                <Route path="/resources" element={<Resources />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/about" element={<About />} />
                <Route path="/sign-in" element={<AuthPreview />} />
                <Route path="/sign-up" element={<AuthPreview signup />} />
                <Route path="*" element={<NotFound />} />
            </Route>
        </Routes>
    )
}

