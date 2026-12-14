import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ToastItem } from '../types/bmp';

interface ToastContainerProps {
  toasts: ToastItem[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      id="toast-container"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm"
    >
      {toasts.map((toast) => {
        const styleMap = {
          success: 'bg-emerald-600 text-white',
          info: 'bg-slate-800 text-white',
          warning: 'bg-amber-600 text-white',
          error: 'bg-rose-600 text-white',
        };
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'warning'
              ? AlertTriangle
              : toast.type === 'error'
                ? XCircle
                : Info;

        return (
          <div
            key={toast.id}
            className={`${styleMap[toast.type]} px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm font-medium pointer-events-auto`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
