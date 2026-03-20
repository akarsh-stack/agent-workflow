import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { executionsApi } from '@/api/client';
import { Search, Filter, Download, X, Clock, ChevronRight } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        completed: 'badge-success',
        failed: 'badge-error',
        running: 'badge-running',
        queued: 'badge-queued',
        cancelled: 'badge-queued',
    };
    return <span className={styles[status] || 'badge-queued'}>{status}</span>;
}

export default function ExecutionsPage() {
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [selectedExecution, setSelectedExecution] = useState<string | null>(null);

    const { data, isLoading } = useQuery({
        queryKey: ['executions', statusFilter],
        queryFn: () => executionsApi.list({ status_filter: statusFilter || undefined }).then(r => r.data),
    });

    const { data: detail } = useQuery({
        queryKey: ['execution-detail', selectedExecution],
        queryFn: () => selectedExecution ? executionsApi.get(selectedExecution).then(r => r.data) : null,
        enabled: !!selectedExecution,
    });

    const executions = data?.executions || [];

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Executions</h1>
                    <p className="text-text-secondary text-sm mt-1">View execution history and detailed logs.</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-text-muted" />
                    <span className="text-sm text-text-muted">Status:</span>
                </div>
                {['', 'completed', 'failed', 'running', 'queued'].map((s) => (
                    <button
                        key={s}
                        onClick={() => setStatusFilter(s)}
                        className={`text-xs px-3 py-1.5 rounded-pill border transition-all ${statusFilter === s
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface border-border text-text-secondary hover:border-border-light'
                            }`}
                    >
                        {s || 'All'}
                    </button>
                ))}
            </div>

            <div className="flex gap-4">
                {/* Table */}
                <div className="flex-1">
                    <div className="card p-0 overflow-hidden">
                        <div className="table-container">
                            <table className="table" id="executions-table">
                                <thead>
                                    <tr>
                                        <th>Workflow</th>
                                        <th>Status</th>
                                        <th>Started</th>
                                        <th>Duration</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        Array.from({ length: 5 }).map((_, i) => (
                                            <tr key={i}>
                                                <td><div className="h-4 w-32 skeleton" /></td>
                                                <td><div className="h-4 w-16 skeleton" /></td>
                                                <td><div className="h-4 w-24 skeleton" /></td>
                                                <td><div className="h-4 w-12 skeleton" /></td>
                                                <td></td>
                                            </tr>
                                        ))
                                    ) : executions.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="text-center py-12 text-text-muted">
                                                No executions found. Run a workflow to see results here.
                                            </td>
                                        </tr>
                                    ) : (
                                        executions.map((exec: any) => (
                                            <tr
                                                key={exec.id}
                                                onClick={() => setSelectedExecution(exec.id)}
                                                className={selectedExecution === exec.id ? 'bg-primary-light' : ''}
                                            >
                                                <td className="font-medium">{exec.workflow_id.substring(0, 8)}...</td>
                                                <td><StatusBadge status={exec.status} /></td>
                                                <td className="text-text-secondary text-xs">
                                                    {exec.started_at ? new Date(exec.started_at).toLocaleString() : '—'}
                                                </td>
                                                <td className="text-text-secondary text-xs">
                                                    {exec.execution_time_ms ? `${(exec.execution_time_ms / 1000).toFixed(1)}s` : '—'}
                                                </td>
                                                <td>
                                                    <ChevronRight className="w-4 h-4 text-text-muted" />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Detail Drawer */}
                {selectedExecution && detail && (
                    <div className="w-[380px] flex-shrink-0 animate-slide-in">
                        <div className="card h-full overflow-y-auto">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-text-primary">Execution Detail</h3>
                                <button onClick={() => setSelectedExecution(null)} className="btn-icon">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="space-y-3 mb-6">
                                <div className="flex justify-between text-sm">
                                    <span className="text-text-muted">Status</span>
                                    <StatusBadge status={detail.execution.status} />
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-text-muted">Started</span>
                                    <span className="text-text-secondary text-xs">
                                        {detail.execution.started_at ? new Date(detail.execution.started_at).toLocaleString() : '—'}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-text-muted">Duration</span>
                                    <span className="text-text-secondary text-xs">
                                        {detail.execution.execution_time_ms ? `${(detail.execution.execution_time_ms / 1000).toFixed(1)}s` : '—'}
                                    </span>
                                </div>
                                {detail.execution.error_message && (
                                    <div className="p-3 rounded bg-error-light border border-error/30 text-error text-xs">
                                        {detail.execution.error_message}
                                    </div>
                                )}
                            </div>

                            <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                                Execution Steps ({detail.logs.length})
                            </h4>
                            <div className="space-y-3">
                                {detail.logs.map((log: any, i: number) => (
                                    <div key={i} className="p-3 bg-surface-light rounded-card border border-border/50 animate-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-medium text-primary">Step {log.step}: {log.agent_name}</span>
                                            <span className="text-xs text-text-muted">{log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : ''}</span>
                                        </div>
                                        {log.tool_used && (
                                            <div className="text-xs text-text-muted mb-1">
                                                🔧 Tool: {log.tool_used}
                                            </div>
                                        )}
                                        {log.input_text && (
                                            <div className="text-xs text-text-secondary mt-1">
                                                <span className="text-text-muted">Input:</span> {log.input_text.substring(0, 150)}...
                                            </div>
                                        )}
                                        {log.output_text && (
                                            <div className="text-xs text-text-secondary mt-1 font-mono bg-background p-2 rounded">
                                                {log.output_text.substring(0, 200)}
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {detail.logs.length === 0 && (
                                    <p className="text-xs text-text-muted text-center py-4">No execution steps recorded.</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
