import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import {
    LayoutDashboard, GitBranch, Play, Bot, Wrench, Settings, LogOut,
    Bell, ChevronLeft, Menu, Zap
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/workflows', icon: GitBranch, label: 'Workflows' },
    { to: '/executions', icon: Play, label: 'Executions' },
    { to: '/agents', icon: Bot, label: 'Agents' },
    { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function AppLayout() {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="flex h-screen overflow-hidden">
            {/* Sidebar */}
            <aside className={`
        ${sidebarCollapsed ? 'w-[68px]' : 'w-[240px]'}
        bg-surface border-r border-border flex flex-col
        transition-all duration-300 ease-in-out flex-shrink-0
      `}>
                {/* Logo */}
                <div className="flex items-center gap-3 px-4 h-16 border-b border-border">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                        <Zap className="w-4 h-4 text-white" />
                    </div>
                    {!sidebarCollapsed && (
                        <span className="font-bold text-sm text-text-primary whitespace-nowrap animate-fade-in">
                            AgentFlow
                        </span>
                    )}
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-3 py-4 space-y-1">
                    {navItems.map(({ to, icon: Icon, label }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={to === '/'}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? 'active' : ''} ${sidebarCollapsed ? 'justify-center px-2' : ''}`
                            }
                            title={sidebarCollapsed ? label : undefined}
                        >
                            <Icon className="w-5 h-5 flex-shrink-0" />
                            {!sidebarCollapsed && <span className="animate-fade-in">{label}</span>}
                        </NavLink>
                    ))}
                </nav>

                {/* Collapse toggle */}
                <div className="px-3 py-2 border-t border-border">
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="sidebar-link w-full justify-center"
                    >
                        <ChevronLeft className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Top Navbar */}
                <header className="h-16 bg-surface border-b border-border flex items-center justify-between px-6 flex-shrink-0">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                            className="btn-icon lg:hidden"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <h1 className="text-lg font-semibold text-text-primary hidden sm:block">
                            Agentic Workflow Platform
                        </h1>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Notifications */}
                        <button className="btn-icon relative" id="notifications-btn">
                            <Bell className="w-5 h-5" />
                            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-error rounded-full border-2 border-surface" />
                        </button>

                        {/* User menu */}
                        <div className="flex items-center gap-3 pl-3 border-l border-border">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                                <span className="text-xs font-bold text-white">
                                    {user?.full_name?.[0] || user?.email?.[0] || 'U'}
                                </span>
                            </div>
                            <div className="hidden sm:block">
                                <p className="text-sm font-medium text-text-primary leading-tight">
                                    {user?.full_name || 'User'}
                                </p>
                                <p className="text-xs text-text-muted">{user?.role || 'user'}</p>
                            </div>
                            <button onClick={handleLogout} className="btn-icon" title="Logout" id="logout-btn">
                                <LogOut className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto p-6 bg-background">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
