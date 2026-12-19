import React, {useEffect, useState} from 'react';
import {AppWindow, Maximize2, X} from 'lucide-react';
import {TEMPLATES, TemplatePreset} from '../data/templates';

export type TemplatesModalMode = 'add-form' | 'replace-project';

interface TemplatesModalProps {
  open: boolean;
  initialMode?: TemplatesModalMode;
  onClose: () => void;
  onCreateBlankWindow: () => void;
  onCreateBlankFullScreen: () => void;
  onSelectTemplate: (preset: TemplatePreset, mode: TemplatesModalMode) => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  open,
  initialMode = 'add-form',
  onClose,
  onCreateBlankWindow,
  onCreateBlankFullScreen,
  onSelectTemplate,
}) => {
  const [mode, setMode] = useState<TemplatesModalMode>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  const visibleTemplates =
    mode === 'add-form'
      ? TEMPLATES.filter((t) => t.id !== 'en-blanco')
      : TEMPLATES;

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-900/45 flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tpl-title"
        className="w-full max-w-3xl bg-white rounded-lg border border-slate-300 shadow-xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 id="tpl-title" className="text-base font-bold text-slate-900">
              {mode === 'add-form' ? 'Nuevo formulario' : 'Crear proyecto desde plantilla'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'add-form'
                ? 'Añade un formulario en ventana, una página a pantalla completa o parte de una plantilla.'
                : 'Reemplaza el proyecto actual con un formulario en blanco o una plantilla prediseñada.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded hover:bg-slate-200 text-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3.5 pb-2 bg-white border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('add-form')}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                mode === 'add-form'
                  ? 'bg-white text-blue-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Añadir al proyecto actual
            </button>
            <button
              type="button"
              onClick={() => setMode('replace-project')}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                mode === 'replace-project'
                  ? 'bg-white text-blue-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Crear proyecto nuevo
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto ide-scroll">
          {mode === 'add-form' && (
            <section>
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
                Crear desde cero
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onCreateBlankWindow();
                    onClose();
                  }}
                  className="text-left p-4 rounded-md border border-slate-300 bg-slate-50/60 hover:border-blue-600 hover:bg-blue-50/50 transition-colors flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <AppWindow className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      Formulario en blanco (Ventana)
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Ventana clásica con barra de título, móvil y redimensionable sobre la app.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCreateBlankFullScreen();
                    onClose();
                  }}
                  className="text-left p-4 rounded-md border border-slate-300 bg-slate-50/60 hover:border-blue-600 hover:bg-blue-50/50 transition-colors flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <Maximize2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      Página en blanco (Pantalla completa)
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Diseño web a ancho completo con cabecera personalizable y soporte para ventanas flotantes.
                    </p>
                  </div>
                </button>
              </div>
            </section>
          )}

          <section>
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
              Plantillas prediseñadas
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onSelectTemplate(tpl, mode);
                    onClose();
                  }}
                  className="text-left p-4 rounded-md border border-slate-200 hover:border-blue-600 hover:bg-blue-50/40 transition-colors flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-sm font-semibold text-slate-900">{tpl.title}</span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                      {tpl.dimensions}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{tpl.description}</p>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
