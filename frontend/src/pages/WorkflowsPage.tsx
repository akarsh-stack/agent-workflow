import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { workflowsApi } from '@/api/client';
import { Plus, Search, GitBranch, Clock, MoreVertical, Trash2, Edit, Copy } from 'lucide-react';

export default function WorkflowsPage() {
    const [search, setSearch] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [newName, setNewName] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['workflows', search],
        queryFn: () => workflowsApi.list(0, 50, search || undefined).then(r => r.data),
    });

    const { data: templates } = useQuery({
        queryKey: ['workflow-templates'],
        queryFn: () => workflowsApi.templates().then(r => r.data),
    });

    const createMutation = useMutation({
        mutationFn: (data: { name: string; description: string; graph_json?: object }) =>
            workflowsApi.create(data),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['workflows'] });
            setShowCreate(false);
            setNewName('');
            setNewDesc('');
            navigate(`/workflows/${res.data.id}`);
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => workflowsApi.delete(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workflows'] }),
    });

    const workflows = data?.workflows || [];

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Workflows</h1>
                    <p className="text-text-secondary text-sm mt-1">Create and manage your automation workflows.</p>
                </div>
                <button onClick={() => setShowCreate(true)} className="btn-primary" id="create-workflow-btn">
                    <Plus className="w-4 h-4" /> New Workflow
                </button>
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                    id="workflow-search"
                    className="input pl-10"
                    placeholder="Search workflows..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* Create Modal */}
            {showCreate && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
                    onClick={(e) => e.target === e.currentTarget && setShowCreate(false)}>
                    <div className="card w-full max-w-md mx-4 animate-slide-up">
                        <h3 className="text-lg font-semibold text-text-primary mb-4">Create New Workflow</h3>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-text-secondary mb-1">Name</label>
                                <input className="input" placeholder="My Workflow" value={newName} onChange={(e) => setNewName(e.target.value)} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-secondary mb-1">Description</label>
                                <textarea className="input h-20 resize-none" placeholder="What does this workflow do?" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setShowCreate(false)} className="btn-secondary flex-1">Cancel</button>
                            <button
                                onClick={() => createMutation.mutate({ name: newName, description: newDesc })}
                                disabled={!newName.trim() || createMutation.isPending}
                                className="btn-primary flex-1"
                            >
                                {createMutation.isPending ? 'Creating...' : 'Create'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Templates */}
            {templates && templates.length > 0 && (
                <div>
                    <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">Templates</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {templates.map((t: any, i: number) => (
                            <button
                                key={i}
                                onClick={() => createMutation.mutate({ name: t.name, description: t.description, graph_json: t.graph_json })}
                                className="card text-left hover:border-primary/50 group transition-all"
                            >
                                <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center mb-3 group-hover:bg-primary/30 transition-colors">
                                    <GitBranch className="w-4 h-4 text-primary" />
                                </div>
                                <h3 className="text-sm font-medium text-text-primary">{t.name}</h3>
                                <p className="text-xs text-text-muted mt-1 line-clamp-2">{t.description}</p>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Workflow List */}
            <div>
                <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">
                    Your Workflows ({data?.total ?? 0})
                </h2>
                {isLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="card animate-pulse">
                                <div className="h-4 w-32 skeleton mb-3" />
                                <div className="h-3 w-full skeleton mb-2" />
                                <div className="h-3 w-2/3 skeleton" />
                            </div>
                        ))}
                    </div>
                ) : workflows.length === 0 ? (
                    <div className="card text-center py-12">
                        <GitBranch className="w-12 h-12 text-text-muted mx-auto mb-3" />
                        <p className="text-text-secondary">No workflows yet. Create one or start from a template!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {workflows.map((wf: any) => (
                            <div
                                key={wf.id}
                                className="card cursor-pointer group hover:border-primary/30"
                                onClick={() => navigate(`/workflows/${wf.id}`)}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center mb-3">
                                        <GitBranch className="w-4 h-4 text-primary" />
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(wf.id); }}
                                        className="btn-icon opacity-0 group-hover:opacity-100 transition-opacity"
                                        title="Delete"
                                    >
                                        <Trash2 className="w-3.5 h-3.5 text-error" />
                                    </button>
                                </div>
                                <h3 className="text-sm font-semibold text-text-primary">{wf.name}</h3>
                                <p className="text-xs text-text-muted mt-1 line-clamp-2">{wf.description || 'No description'}</p>
                                <div className="flex items-center gap-2 mt-3 text-xs text-text-muted">
                                    <Clock className="w-3 h-3" />
                                    {new Date(wf.updated_at || wf.created_at).toLocaleDateString()}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
