import { useEffect, useRef, useState, useCallback } from 'react';

interface ExecutionEvent {
    type: 'status_change' | 'agent_step' | 'pong';
    execution_id?: string;
    status?: string;
    agent_name?: string;
    step?: number;
    input_text?: string;
    output_text?: string;
    tool_used?: string;
    thinking?: string;
    timestamp?: string;
    error?: string;
    result?: any;
}

interface UseExecutionStreamOptions {
    executionId: string | null;
    enabled?: boolean;
    onEvent?: (event: ExecutionEvent) => void;
    onComplete?: (result: any) => void;
    onError?: (error: string) => void;
}

export function useExecutionStream({
    executionId,
    enabled = true,
    onEvent,
    onComplete,
    onError,
}: UseExecutionStreamOptions) {
    const wsRef = useRef<WebSocket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [events, setEvents] = useState<ExecutionEvent[]>([]);
    const [status, setStatus] = useState<string>('idle');
    const pingIntervalRef = useRef<number | null>(null);

    const connect = useCallback(() => {
        if (!executionId || !enabled) return;

        const token = localStorage.getItem('access_token');
        if (!token) return;

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/executions/${executionId}?token=${token}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
            setIsConnected(true);
            setStatus('connected');

            // Start ping interval to keep connection alive
            pingIntervalRef.current = window.setInterval(() => {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send('ping');
                }
            }, 30000);
        };

        ws.onmessage = (event) => {
            try {
                const data: ExecutionEvent = JSON.parse(event.data);

                // Skip pong responses
                if (data.type === 'pong') return;

                setEvents((prev) => [...prev, data]);
                onEvent?.(data);

                if (data.type === 'status_change') {
                    setStatus(data.status || 'unknown');

                    if (data.status === 'completed') {
                        onComplete?.(data.result);
                    } else if (data.status === 'failed') {
                        onError?.(data.error || 'Execution failed');
                    }
                }
            } catch {
                // Ignore malformed messages
            }
        };

        ws.onerror = () => {
            setStatus('error');
            onError?.('WebSocket connection error');
        };

        ws.onclose = () => {
            setIsConnected(false);
            setStatus('disconnected');

            if (pingIntervalRef.current) {
                clearInterval(pingIntervalRef.current);
                pingIntervalRef.current = null;
            }
        };

        return () => {
            ws.close();
        };
    }, [executionId, enabled]);

    const disconnect = useCallback(() => {
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
        if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = null;
        }
        setIsConnected(false);
        setStatus('idle');
    }, []);

    const clearEvents = useCallback(() => {
        setEvents([]);
    }, []);

    useEffect(() => {
        if (executionId && enabled) {
            connect();
        }

        return () => {
            disconnect();
        };
    }, [executionId, enabled]);

    return {
        isConnected,
        events,
        status,
        connect,
        disconnect,
        clearEvents,
    };
}
