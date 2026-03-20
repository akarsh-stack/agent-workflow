import { create } from 'zustand';

export interface WorkflowNode {
    id: string;
    type: string;
    position: { x: number; y: number };
    data: {
        label: string;
        config?: Record<string, any>;
    };
}

export interface WorkflowEdge {
    id: string;
    source: string;
    target: string;
    animated?: boolean;
}

interface WorkflowState {
    currentWorkflowId: string | null;
    currentWorkflowName: string;
    isDirty: boolean;
    isRunning: boolean;
    executionLogs: string[];

    setCurrentWorkflow: (id: string | null, name: string) => void;
    setDirty: (dirty: boolean) => void;
    setRunning: (running: boolean) => void;
    addLog: (log: string) => void;
    clearLogs: () => void;
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
    currentWorkflowId: null,
    currentWorkflowName: 'Untitled Workflow',
    isDirty: false,
    isRunning: false,
    executionLogs: [],

    setCurrentWorkflow: (id, name) =>
        set({ currentWorkflowId: id, currentWorkflowName: name, isDirty: false }),

    setDirty: (dirty) => set({ isDirty: dirty }),

    setRunning: (running) => set({ isRunning: running }),

    addLog: (log) =>
        set((state) => ({ executionLogs: [...state.executionLogs, log] })),

    clearLogs: () => set({ executionLogs: [] }),
}));
