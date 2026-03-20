import { useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactFlow, {
    MiniMap, Controls, Background, addEdge,
    useNodesState, useEdgesState, Connection, Edge, Node,
    ReactFlowProvider, Panel, Handle, Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { workflowsApi, executionsApi } from '@/api/client';
import { Save, Play, Trash2, Zap, Bot, Wrench, GitBranch, ArrowRight, Settings } from 'lucide-react';

// ─── Custom Node Types ──────────────────────────────────────────

function TriggerNode({ data }: { data: any }) {
    return (
        <div className="px-4 py-3 min-w-[160px]">
            {/* Trigger only outputs — no input handle */}
            <Handle type="source" position={Position.Right} style={{ background: '#8B5CF6', border: '2px solid #1A1A2E', width: 10, height: 10 }} />
            <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-purple-500/20 flex items-center justify-center">
                    <Zap className="w-3.5 h-3.5 text-purple-400" />
                </div>
                <span className="text-xs font-semibold text-purple-400">TRIGGER</span>
            </div>
            <p className="text-sm font-medium text-text-primary">{data.label}</p>
        </div>
    );
}

function AgentNode({ data }: { data: any }) {
    return (
        <div className="px-4 py-3 min-w-[160px]">
            <Handle type="target" position={Position.Left} style={{ background: '#3B82F6', border: '2px solid #1A1A2E', width: 10, height: 10 }} />
            <Handle type="source" position={Position.Right} style={{ background: '#3B82F6', border: '2px solid #1A1A2E', width: 10, height: 10 }} />
            <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-blue-500/20 flex items-center justify-center">
                    <Bot className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <span className="text-xs font-semibold text-blue-400">AGENT</span>
            </div>
            <p className="text-sm font-medium text-text-primary">{data.label}</p>
            {data.config?.agent_type && (
                <p className="text-xs text-text-muted mt-0.5">{data.config.agent_type}</p>
            )}
        </div>
    );
}

function ToolNode({ data }: { data: any }) {
    return (
        <div className="px-4 py-3 min-w-[160px]">
            <Handle type="target" position={Position.Left} style={{ background: '#10B981', border: '2px solid #1A1A2E', width: 10, height: 10 }} />
            <Handle type="source" position={Position.Right} style={{ background: '#10B981', border: '2px solid #1A1A2E', width: 10, height: 10 }} />
            <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-green-500/20 flex items-center justify-center">
                    <Wrench className="w-3.5 h-3.5 text-green-400" />
                </div>
                <span className="text-xs font-semibold text-green-400">TOOL</span>
            </div>
            <p className="text-sm font-medium text-text-primary">{data.label}</p>
        </div>
    );
}

function ConditionNode({ data }: { data: any }) {
    return (
        <div className="px-4 py-3 min-w-[160px]">
            <Handle type="target" position={Position.Left} style={{ background: '#F59E0B', border: '2px solid #1A1A2E', width: 10, height: 10 }} />
            <Handle type="source" position={Position.Right} id="true" style={{ background: '#10B981', border: '2px solid #1A1A2E', width: 10, height: 10, top: '35%' }} />
            <Handle type="source" position={Position.Right} id="false" style={{ background: '#EF4444', border: '2px solid #1A1A2E', width: 10, height: 10, top: '65%' }} />
            <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-yellow-500/20 flex items-center justify-center">
                    <GitBranch className="w-3.5 h-3.5 text-yellow-400" />
                </div>
                <span className="text-xs font-semibold text-yellow-400">CONDITION</span>
            </div>
            <p className="text-sm font-medium text-text-primary">{data.label}</p>
            <div className="flex flex-col gap-0.5 mt-1">
                <span className="text-[10px] text-green-400">↗ True</span>
                <span className="text-[10px] text-red-400">↘ False</span>
            </div>
        </div>
    );
}

function OutputNode({ data }: { data: any }) {
    return (
        <div className="px-4 py-3 min-w-[160px]">
            {/* Output only receives — no source handle */}
            <Handle type="target" position={Position.Left} style={{ background: '#14B8A6', border: '2px solid #1A1A2E', width: 10, height: 10 }} />
            <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-teal-500/20 flex items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
                </div>
                <span className="text-xs font-semibold text-teal-400">OUTPUT</span>
            </div>
            <p className="text-sm font-medium text-text-primary">{data.label}</p>
        </div>
    );
}

const nodeTypes = {
    trigger: TriggerNode,
    agent: AgentNode,
    tool: ToolNode,
    condition: ConditionNode,
    output: OutputNode,
};

// ─── Palette Items ──────────────────────────────────────────────

const paletteItems = [
    { type: 'trigger', label: 'Trigger', icon: Zap, color: 'text-purple-400', bg: 'bg-purple-500/20' },
    { type: 'agent', label: 'Agent', icon: Bot, color: 'text-blue-400', bg: 'bg-blue-500/20' },
    { type: 'tool', label: 'Tool', icon: Wrench, color: 'text-green-400', bg: 'bg-green-500/20' },
    { type: 'condition', label: 'Condition', icon: GitBranch, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
    { type: 'output', label: 'Output', icon: ArrowRight, color: 'text-teal-400', bg: 'bg-teal-500/20' },
];

// ─── Main Component ─────────────────────────────────────────────

function WorkflowBuilderInner() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const reactFlowWrapper = useRef<HTMLDivElement>(null);

    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);
    const [selectedNode, setSelectedNode] = useState<Node | null>(null);
    const [executionLogs, setExecutionLogs] = useState<string[]>([]);
    const [isRunning, setIsRunning] = useState(false);

    // Load workflow
    const { data: workflow } = useQuery({
        queryKey: ['workflow', id],
        queryFn: () => id && id !== 'new' ? workflowsApi.get(id).then(r => r.data) : null,
        enabled: !!id && id !== 'new',
    });

    // Initialize nodes/edges from loaded workflow
    useState(() => {
        if (workflow?.graph_json) {
            setNodes(workflow.graph_json.nodes || []);
            setEdges(workflow.graph_json.edges || []);
        }
    });

    const onConnect = useCallback((params: Connection) => {
        setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: '#3B82F6' } }, eds));
    }, []);

    const onNodeClick = useCallback((_: any, node: Node) => {
        setSelectedNode(node);
    }, []);

    const onPaneClick = useCallback(() => {
        setSelectedNode(null);
    }, []);

    // Drag & Drop from palette
    const onDragOver = useCallback((event: React.DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    const onDrop = useCallback((event: React.DragEvent) => {
        event.preventDefault();
        const type = event.dataTransfer.getData('application/reactflow-type');
        const label = event.dataTransfer.getData('application/reactflow-label');

        if (!type || !reactFlowWrapper.current) return;

        const bounds = reactFlowWrapper.current.getBoundingClientRect();
        const position = {
            x: event.clientX - bounds.left - 80,
            y: event.clientY - bounds.top - 20,
        };

        const newNode: Node = {
            id: `${type}-${Date.now()}`,
            type,
            position,
            data: { label, config: {} },
        };

        setNodes((nds) => [...nds, newNode]);
    }, []);

    // Save workflow
    const saveMutation = useMutation({
        mutationFn: () => {
            const graphJson = { nodes, edges };
            if (id && id !== 'new') {
                return workflowsApi.update(id, { graph_json: graphJson });
            }
            return workflowsApi.create({ name: 'Untitled Workflow', graph_json: graphJson });
        },
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['workflows'] });
            if (!id || id === 'new') {
                navigate(`/workflows/${res.data.id}`, { replace: true });
            }
        },
    });

    // Run workflow
    const runMutation = useMutation({
        mutationFn: () => {
            if (!id || id === 'new') throw new Error('Save the workflow first');
            return executionsApi.create(id);
        },
        onSuccess: (res) => {
            setIsRunning(true);
            setExecutionLogs(['[START] Workflow execution triggered...']);

            // Simulate log streaming (replace with WebSocket in production)
            const interval = setInterval(() => {
                setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] Agent processing step...`]);
            }, 2000);

            setTimeout(() => {
                clearInterval(interval);
                setExecutionLogs(prev => [...prev, '[DONE] Workflow execution completed.']);
                setIsRunning(false);
            }, 8000);
        },
    });

    const clearCanvas = () => {
        setNodes([]);
        setEdges([]);
        setSelectedNode(null);
    };

    return (
        <div className="flex h-[calc(100vh-4rem)] -m-6">
            {/* Left Palette */}
            <div className="w-[200px] bg-surface border-r border-border p-4 flex-shrink-0">
                <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Node Palette</h3>
                <div className="space-y-2">
                    {paletteItems.map(({ type, label, icon: Icon, color, bg }) => (
                        <div
                            key={type}
                            draggable
                            onDragStart={(e) => {
                                e.dataTransfer.setData('application/reactflow-type', type);
                                e.dataTransfer.setData('application/reactflow-label', label);
                                e.dataTransfer.effectAllowed = 'move';
                            }}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-border
                         cursor-grab hover:border-primary/30 hover:bg-surface-light transition-all text-sm"
                        >
                            <div className={`w-6 h-6 rounded flex items-center justify-center ${bg}`}>
                                <Icon className={`w-3.5 h-3.5 ${color}`} />
                            </div>
                            <span className="text-text-primary font-medium">{label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Canvas */}
            <div className="flex-1 flex flex-col">
                {/* Toolbar */}
                <div className="h-12 bg-surface border-b border-border flex items-center justify-between px-4">
                    <div className="flex items-center gap-2">
                        <h2 className="text-sm font-semibold text-text-primary">
                            {workflow?.name || 'New Workflow'}
                        </h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={clearCanvas} className="btn-ghost text-xs" id="clear-canvas-btn">
                            <Trash2 className="w-3.5 h-3.5" /> Clear
                        </button>
                        <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="btn-secondary text-xs" id="save-workflow-btn">
                            <Save className="w-3.5 h-3.5" /> {saveMutation.isPending ? 'Saving...' : 'Save'}
                        </button>
                        <button
                            onClick={() => runMutation.mutate()}
                            disabled={isRunning || !id || id === 'new'}
                            className="btn-primary text-xs"
                            id="run-workflow-btn"
                        >
                            {isRunning ? (
                                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Play className="w-3.5 h-3.5" />
                            )}
                            {isRunning ? 'Running...' : 'Run'}
                        </button>
                    </div>
                </div>

                {/* React Flow */}
                <div ref={reactFlowWrapper} className="flex-1">
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onConnect={onConnect}
                        onNodeClick={onNodeClick}
                        onPaneClick={onPaneClick}
                        onDragOver={onDragOver}
                        onDrop={onDrop}
                        nodeTypes={nodeTypes}
                        fitView
                        deleteKeyCode="Delete"
                    >
                        <Controls />
                        <MiniMap
                            nodeColor={(node) => {
                                const colors: Record<string, string> = {
                                    trigger: '#8B5CF6', agent: '#3B82F6', tool: '#10B981',
                                    condition: '#F59E0B', output: '#14B8A6',
                                };
                                return colors[node.type || ''] || '#64748B';
                            }}
                        />
                        <Background gap={20} size={1} color="#1A1A2E" />
                    </ReactFlow>
                </div>

                {/* Execution Log Panel */}
                {executionLogs.length > 0 && (
                    <div className="h-48 bg-surface border-t border-border overflow-y-auto">
                        <div className="flex items-center justify-between px-4 py-2 border-b border-border">
                            <h3 className="text-xs font-semibold text-text-muted">Execution Log</h3>
                            {isRunning && <div className="w-2 h-2 rounded-full bg-primary animate-pulse-subtle" />}
                        </div>
                        <div className="p-4 font-mono text-xs space-y-1">
                            {executionLogs.map((log, i) => (
                                <div key={i} className="text-text-secondary animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
                                    {log}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Right Config Panel */}
            {selectedNode && (
                <div className="w-[300px] bg-surface border-l border-border p-4 flex-shrink-0 animate-slide-in">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-text-primary">Node Config</h3>
                        <Settings className="w-4 h-4 text-text-muted" />
                    </div>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs font-medium text-text-muted mb-1">Type</label>
                            <p className="text-sm text-text-primary capitalize">{selectedNode.type}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-text-muted mb-1">Label</label>
                            <input
                                className="input text-sm"
                                value={selectedNode.data.label}
                                onChange={(e) => {
                                    setNodes(nds => nds.map(n =>
                                        n.id === selectedNode.id
                                            ? { ...n, data: { ...n.data, label: e.target.value } }
                                            : n
                                    ));
                                }}
                            />
                        </div>
                        {selectedNode.type === 'agent' && (
                            <div>
                                <label className="block text-xs font-medium text-text-muted mb-1">Agent Type</label>
                                <select
                                    className="input text-sm"
                                    value={selectedNode.data.config?.agent_type || ''}
                                    onChange={(e) => {
                                        setNodes(nds => nds.map(n =>
                                            n.id === selectedNode.id
                                                ? { ...n, data: { ...n.data, config: { ...n.data.config, agent_type: e.target.value } } }
                                                : n
                                        ));
                                    }}
                                >
                                    <option value="">Select agent type...</option>
                                    <option value="research">Research Agent</option>
                                    <option value="data_processing">Data Processing Agent</option>
                                    <option value="email">Email Agent</option>
                                    <option value="code">Code Agent</option>
                                    <option value="coordinator">Coordinator Agent</option>
                                </select>
                            </div>
                        )}
                        <div>
                            <label className="block text-xs font-medium text-text-muted mb-1">Node ID</label>
                            <p className="text-xs text-text-muted font-mono">{selectedNode.id}</p>
                        </div>
                        <button
                            onClick={() => {
                                setNodes(nds => nds.filter(n => n.id !== selectedNode.id));
                                setSelectedNode(null);
                            }}
                            className="btn-danger w-full text-xs mt-4"
                        >
                            <Trash2 className="w-3.5 h-3.5" /> Delete Node
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function WorkflowBuilderPage() {
    return (
        <ReactFlowProvider>
            <WorkflowBuilderInner />
        </ReactFlowProvider>
    );
}
