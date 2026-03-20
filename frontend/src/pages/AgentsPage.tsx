import { useQuery } from '@tanstack/react-query';
import { agentsApi } from '@/api/client';
import { Bot, Wrench, Clock, Cpu, Search, Code, Mail, Database, Globe } from 'lucide-react';

const agentIcons: Record<string, any> = {
    ResearchAgent: Globe,
    DataProcessingAgent: Database,
    EmailAgent: Mail,
    CodeAgent: Code,
    CoordinatorAgent: Cpu,
};

const agentColors: Record<string, string> = {
    ResearchAgent: '#3B82F6',
    DataProcessingAgent: '#10B981',
    EmailAgent: '#F59E0B',
    CodeAgent: '#8B5CF6',
    CoordinatorAgent: '#EC4899',
};

export default function AgentsPage() {
    const { data: agentData, isLoading: agentsLoading } = useQuery({
        queryKey: ['agents'],
        queryFn: () => agentsApi.list().then(r => r.data),
    });

    const { data: toolData } = useQuery({
        queryKey: ['tools'],
        queryFn: () => agentsApi.tools().then(r => r.data),
    });

    const agents = agentData?.agents || [];
    const tools = toolData?.tools || [];

    return (
        <div className="space-y-8 animate-fade-in">
            <div>
                <h1 className="text-2xl font-bold text-text-primary">Agents</h1>
                <p className="text-text-secondary text-sm mt-1">Browse available AI agents and their capabilities.</p>
            </div>

            {/* Agent Cards */}
            <div>
                <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-4">
                    Available Agents ({agents.length})
                </h2>
                {agentsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="card animate-pulse">
                                <div className="h-10 w-10 skeleton rounded-lg mb-3" />
                                <div className="h-5 w-32 skeleton mb-2" />
                                <div className="h-3 w-full skeleton mb-1" />
                                <div className="h-3 w-2/3 skeleton" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {agents.map((agent: any) => {
                            const Icon = agentIcons[agent.name] || Bot;
                            const color = agentColors[agent.name] || '#3B82F6';

                            return (
                                <div key={agent.name} className="card group hover:border-primary/30 transition-all">
                                    <div className="flex items-start justify-between mb-3">
                                        <div
                                            className="w-10 h-10 rounded-lg flex items-center justify-center"
                                            style={{ backgroundColor: `${color}20` }}
                                        >
                                            <Icon className="w-5 h-5" style={{ color }} />
                                        </div>
                                        <span className="text-xs text-text-muted font-mono">{agent.model}</span>
                                    </div>
                                    <h3 className="text-sm font-semibold text-text-primary mb-1">{agent.name}</h3>
                                    <p className="text-xs text-text-muted leading-relaxed mb-4">{agent.description}</p>

                                    <div>
                                        <p className="text-xs font-medium text-text-muted mb-2">Tools</p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {agent.tools.map((tool: string) => (
                                                <span key={tool} className="px-2 py-0.5 rounded bg-surface-light text-xs text-text-secondary border border-border/50">
                                                    {tool}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-3 border-t border-border/50">
                                        <p className="text-xs text-text-muted mb-1.5">System Prompt</p>
                                        <p className="text-xs text-text-secondary font-mono bg-background p-2 rounded line-clamp-3">
                                            {agent.system_prompt}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Tools Section */}
            <div>
                <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-4">
                    Available Tools ({tools.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {tools.map((tool: any) => (
                        <div key={tool.name} className="card py-4 flex items-start gap-3 hover:border-border-light transition-all">
                            <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center flex-shrink-0">
                                <Wrench className="w-4 h-4 text-green-400" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-medium text-text-primary">{tool.name}</h3>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-light text-text-muted">
                                        {tool.category}
                                    </span>
                                </div>
                                <p className="text-xs text-text-muted mt-1">{tool.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
