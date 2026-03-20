import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import WorkflowsPage from '@/pages/WorkflowsPage';
import WorkflowBuilderPage from '@/pages/WorkflowBuilderPage';
import ExecutionsPage from '@/pages/ExecutionsPage';
import AgentsPage from '@/pages/AgentsPage';
import SettingsPage from '@/pages/SettingsPage';
import AppLayout from '@/components/shared/AppLayout';
import ToastContainer from '@/components/shared/ToastContainer';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated } = useAuthStore();
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    return <>{children}</>;
}

export default function App() {
    const { isAuthenticated, fetchUser } = useAuthStore();

    useEffect(() => {
        if (isAuthenticated) {
            fetchUser();
        }
    }, []);

    return (
        <>
            <ToastContainer />
            <Routes>
                <Route path="/login" element={
                    isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />
                } />
                <Route path="/" element={
                    <ProtectedRoute>
                        <AppLayout />
                    </ProtectedRoute>
                }>
                    <Route index element={<DashboardPage />} />
                    <Route path="workflows" element={<WorkflowsPage />} />
                    <Route path="workflows/:id" element={<WorkflowBuilderPage />} />
                    <Route path="workflows/new" element={<WorkflowBuilderPage />} />
                    <Route path="executions" element={<ExecutionsPage />} />
                    <Route path="agents" element={<AgentsPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    );
}
