import React from 'react';
import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';
import {ToastMessage} from '../types/ui';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastProps> = ({toasts, onDismiss}) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-10 right-5 z-[1100] flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((t) => {
        const bg =
          t.type === 'error'
            ? 'bg-red-700 text-white'
            : t.type === 'success'
              ? 'bg-emerald-700 text-white'
              : 'bg-slate-900 text-white';
        const Icon =
          t.type === 'error' ? AlertCircle : t.type === 'success' ? CheckCircle2 : Info;
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-md shadow-lg text-xs font-medium ${bg}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Cerrar aviso"
              className="opacity-75 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
