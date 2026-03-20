import { useQuery } from '@tanstack/react-query';
import { executionsApi } from '@/api/client';
import {
    GitBranch, Play, CheckCircle, Clock, TrendingUp, Activity,
    BarChart3, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart
} from 'recharts';

// Mock chart data
const weeklyData = [
    { day: 'Mon', executions: 12, success: 10 },
    { day: 'Tue', executions: 19, success: 17 },
    { day: 'Wed', executions: 15, success: 13 },
    { day: 'Thu', executions: 22, success: 20 },
    { day: 'Fri', executions: 28, success: 25 },
    { day: 'Sat', executions: 8, success: 7 },
    { day: 'Sun', executions: 5, success: 5 },
];

const statusData = [
    { name: 'Completed', value: 68, color: '#10B981' },
    { name: 'Failed', value: 12, color: '#EF4444' },
    { name: 'Running', value: 15, color: '#3B82F6' },
    { name: 'Queued', value: 5, color: '#64748B' },
];

const hourlyData = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i}:00`,
    value: Math.floor(Math.random() * 15) + 2,
}));

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        completed: 'badge-success',
        failed: 'badge-error',
        running: 'badge-running',
        queued: 'badge-queued',
    };
    return <span className={styles[status] || 'badge-queued'}>{status}</span>;
}

function MetricCard({ icon: Icon, label, value, change, changeType, accentColor }: {
    icon: any; label: string; value: string | number; change?: string;
    changeType?: 'up' | 'down'; accentColor: string;
}) {
    return (
        <div className="metric-card group" style={{ '--accent-color': accentColor } as React.CSSProperties}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-text-muted text-xs font-medium uppercase tracking-wider">{label}</p>
                    <p className="text-3xl font-bold text-text-primary mt-2">{value}</p>
                    {change && (
                        <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${changeType === 'up' ? 'text-success' : 'text-error'}`}>
                            {changeType === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                            {change}
                        </div>
                    )}
                </div>
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${accentColor}20` }}>
                    <Icon className="w-5 h-5" style={{ color: accentColor }} />
                </div>
            </div>
        </div>
    );
}

function SkeletonCard() {
    return (
        <div className="card animate-pulse">
            <div className="h-4 w-24 skeleton mb-3" />
            <div className="h-8 w-16 skeleton mb-2" />
            <div className="h-3 w-20 skeleton" />
        </div>
    );
}

export default function DashboardPage() {
    const { data, isLoading } = useQuery({
        queryKey: ['dashboard'],
        queryFn: () => executionsApi.dashboard().then(r => r.data),
    });

    const metrics = data?.metrics;
    const recentExecutions = data?.recent_executions || [];

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
                    <p className="text-text-secondary text-sm mt-1">Monitor your workflow executions and agent activity.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-success animate-pulse-subtle" />
                    <span className="text-xs text-text-muted">System Online</span>
                </div>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {isLoading ? (
                    Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
                ) : (
                    <>
                        <MetricCard
                            icon={GitBranch} label="Total Workflows"
                            value={metrics?.total_workflows ?? 0}
                            change="+3 this week" changeType="up"
                            accentColor="#3B82F6"
                        />
                        <MetricCard
                            icon={Play} label="Executions Today"
                            value={metrics?.executions_today ?? 0}
                            change="+12% vs yesterday" changeType="up"
                            accentColor="#8B5CF6"
                        />
                        <MetricCard
                            icon={CheckCircle} label="Success Rate"
                            value={`${metrics?.success_rate ?? 0}%`}
                            change="+2.1% vs last week" changeType="up"
                            accentColor="#10B981"
                        />
                        <MetricCard
                            icon={Clock} label="Avg Duration"
                            value={`${((metrics?.avg_execution_time_ms ?? 0) / 1000).toFixed(1)}s`}
                            change="-0.3s improvement" changeType="up"
                            accentColor="#F59E0B"
                        />
                    </>
                )}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Executions Trend */}
                <div className="card lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-semibold text-text-primary">Executions Trend</h3>
                            <p className="text-xs text-text-muted mt-0.5">Last 7 days</p>
                        </div>
                        <TrendingUp className="w-4 h-4 text-text-muted" />
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={weeklyData}>
                            <defs>
                                <linearGradient id="gradientBlue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} />
                                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="gradientGreen" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.3} />
                                    <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#2E2E52" />
                            <XAxis dataKey="day" stroke="#64748B" fontSize={11} />
                            <YAxis stroke="#64748B" fontSize={11} />
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid #2E2E52', borderRadius: 8, fontSize: 12 }}
                                labelStyle={{ color: '#F1F5F9' }}
                            />
                            <Area type="monotone" dataKey="executions" stroke="#3B82F6" fill="url(#gradientBlue)" strokeWidth={2} />
                            <Area type="monotone" dataKey="success" stroke="#10B981" fill="url(#gradientGreen)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Status Distribution */}
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-semibold text-text-primary">Status Distribution</h3>
                            <p className="text-xs text-text-muted mt-0.5">All time</p>
                        </div>
                        <BarChart3 className="w-4 h-4 text-text-muted" />
                    </div>
                    <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                            <Pie
                                data={statusData}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={65}
                                dataKey="value"
                                paddingAngle={4}
                            >
                                {statusData.map((entry, index) => (
                                    <Cell key={index} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid #2E2E52', borderRadius: 8, fontSize: 12 }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap gap-3 justify-center mt-2">
                        {statusData.map((entry) => (
                            <div key={entry.name} className="flex items-center gap-1.5">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                <span className="text-xs text-text-muted">{entry.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Hourly Activity + Recent Executions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Hourly Activity */}
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-semibold text-text-primary">Hourly Activity</h3>
                            <p className="text-xs text-text-muted mt-0.5">Today</p>
                        </div>
                        <Activity className="w-4 h-4 text-text-muted" />
                    </div>
                    <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={hourlyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#2E2E52" />
                            <XAxis dataKey="hour" stroke="#64748B" fontSize={9} interval={5} />
                            <YAxis stroke="#64748B" fontSize={11} />
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid #2E2E52', borderRadius: 8, fontSize: 12 }}
                            />
                            <Bar dataKey="value" fill="#8B5CF6" radius={[2, 2, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Recent Executions */}
                <div className="card lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-text-primary">Recent Executions</h3>
                        <a href="/executions" className="text-xs text-primary hover:text-primary-hover transition-colors">
                            View all →
                        </a>
                    </div>
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Workflow</th>
                                    <th>Status</th>
                                    <th>Started</th>
                                    <th>Duration</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentExecutions.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="text-center py-8 text-text-muted">
                                            No executions yet. Create a workflow and run it!
                                        </td>
                                    </tr>
                                ) : (
                                    recentExecutions.map((exec: any) => (
                                        <tr key={exec.id}>
                                            <td className="font-medium">{exec.workflow_name}</td>
                                            <td><StatusBadge status={exec.status} /></td>
                                            <td className="text-text-secondary text-xs">
                                                {exec.started_at ? new Date(exec.started_at).toLocaleString() : '—'}
                                            </td>
                                            <td className="text-text-secondary text-xs">
                                                {exec.duration_ms ? `${(exec.duration_ms / 1000).toFixed(1)}s` : '—'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
