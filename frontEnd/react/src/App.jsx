import { useEffect } from 'react'
import { syncReviews } from './utils/database/reviewQueue'
import { BrowserRouter } from 'react-router'
import 'react-toastify/dist/ReactToastify.css'
import { WorkspaceProvider } from './contexts/Workspace'
import { OfflineProvider } from './contexts/offlineContext'
import { ModelProvider } from './contexts/modelContext'
import AppRoutes from './routes/AppRoutes'

export default function App() {
    useEffect(syncReviews,[])
    return (
        <BrowserRouter>
            <OfflineProvider>
                <WorkspaceProvider>
                    <ModelProvider>
                        <AppRoutes />
                    </ModelProvider>
                </WorkspaceProvider>
            </OfflineProvider>
        </BrowserRouter>
    )
}
