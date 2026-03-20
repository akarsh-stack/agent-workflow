import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
    id: string;
    type: ToastType;
    message: string;
    duration?: number;
}

let addToastFn: ((type: ToastType, message: string, duration?: number) => void) | null = null;

/** Call this from anywhere to show a toast notification. */
export function showToast(type: ToastType, message: string, duration = 4000) {
    addToastFn?.(type, message, duration);
}

const icons: Record<ToastType, any> = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertTriangle,
    info: Info,
};

const styles: Record<ToastType, string> = {
    success: 'border-success/40 text-success',
    error: 'border-error/40 text-error',
    warning: 'border-warning/40 text-warning',
    info: 'border-primary/40 text-primary',
};

export default function ToastContainer() {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const addToast = useCallback((type: ToastType, message: string, duration = 4000) => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setToasts((prev) => [...prev, { id, type, message, duration }]);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    useEffect(() => {
        addToastFn = addToast;
        return () => { addToastFn = null; };
    }, [addToast]);

    return (
        <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
            {toasts.map((toast) => (
                <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
            ))}
        </div>
    );
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
    const Icon = icons[toast.type];

    useEffect(() => {
        if (toast.duration) {
            const timer = setTimeout(() => onRemove(toast.id), toast.duration);
            return () => clearTimeout(timer);
        }
    }, [toast.id, toast.duration, onRemove]);

    return (
        <div
            className={`
        pointer-events-auto flex items-start gap-3 p-4 rounded-card 
        bg-surface border shadow-xl shadow-black/20 animate-slide-in
        min-w-[320px] max-w-[420px] ${styles[toast.type]}
      `}
        >
            <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium flex-1 text-text-primary">{toast.message}</p>
            <button
                onClick={() => onRemove(toast.id)}
                className="text-text-muted hover:text-text-secondary flex-shrink-0"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
}
