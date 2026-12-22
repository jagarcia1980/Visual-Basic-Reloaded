import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  AlignStartVertical,
  BookOpen,
  Copy,
  FileCode2,
  FilePlus2,
  FolderOpen,
  LayoutTemplate,
  Redo2,
  Save,
  Trash2,
  Undo2,
  UploadCloud,
} from 'lucide-react';
import {IdeViewMode} from '../types/ui';

interface ToolbarProps {
  projectName: string;
  onChangeProjectName: (name: string) => void;
  viewMode: IdeViewMode;
  onChangeView: (mode: IdeViewMode) => void;
  canUndo: boolean;
  canRedo: boolean;
  selectedCount: number;
  onNewProject: () => void;
  onNewFromTemplate: () => void;
  onOpenUi: () => void;
  onSaveUi: () => void;
  onExportHtml: () => void;
  onPublish: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAlign: (mode: 'left' | 'right' | 'top' | 'center-h' | 'center-v') => void;
}

const VIEW_TABS: Array<{id: IdeViewMode; label: string}> = [
  {id: 'design', label: 'Diseño'},
  {id: 'preview', label: 'Vista previa'},
  {id: 'ui-code', label: 'Archivo .ui'},
  {id: 'html-code', label: 'HTML5'},
];

export const Toolbar: React.FC<ToolbarProps> = ({
  projectName,
  onChangeProjectName,
  viewMode,
  onChangeView,
  canUndo,
  canRedo,
  selectedCount,
  onNewProject,
  onNewFromTemplate,
  onOpenUi,
  onSaveUi,
  onExportHtml,
  onPublish,
  onUndo,
  onRedo,
  onDuplicate,
  onDelete,
  onAlign,
}) => {
  const iconBtn =
    'p-1.5 rounded text-slate-700 hover:bg-slate-200/80 disabled:opacity-35 disabled:hover:bg-transparent transition-colors shrink-0';
  const toolBtn =
    'px-2 py-1 rounded text-xs font-medium text-slate-700 hover:bg-slate-200/80 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors';

  return (
    <div className="shrink-0">
      {/* Clean 3-zone top bar */}
      <header className="h-12 px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <span className="text-[17px] font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            VisualBasic Reloaded
          </span>
          <span className="text-slate-300 text-lg font-light select-none" aria-hidden="true">
            /
          </span>
          <input
            type="text"
            value={projectName}
            onChange={(e) => onChangeProjectName(e.target.value)}
            placeholder="miapp0000"
            aria-label="Nombre del proyecto"
            title="Haz clic para editar el nombre del proyecto"
            className="w-32 sm:w-36 px-2 py-0.5 rounded border border-transparent hover:border-slate-300 focus:border-blue-600 bg-slate-100/80 focus:bg-white font-mono text-xs font-medium text-slate-700 focus:text-slate-900 outline-none transition-colors truncate"
          />
        </div>

        <nav className="flex items-center gap-6" aria-label="Vistas del diseñador">
          {VIEW_TABS.map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeView(tab.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-blue-800 border-blue-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportHtml}
            title="Exportar todos los formularios HTML5 e imágenes en un archivo ZIP"
            className="px-3.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Exportar ZIP</span>
          </button>
          <button
            type="button"
            onClick={onPublish}
            title="Publicar el proyecto por FTP en la web"
            className="px-3.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Publicar</span>
          </button>
        </div>
      </header>

      {/* Compact classic IDE action bar */}
      <div className="h-9 px-3 bg-slate-100 border-b border-slate-300 flex items-center gap-1 overflow-x-auto ide-scroll">
        <button
          type="button"
          onClick={onNewProject}
          title="Iniciar un proyecto nuevo"
          className={toolBtn}
        >
          <FilePlus2 className="w-3.5 h-3.5 text-slate-600" />
          <span>Nuevo</span>
        </button>
        <button type="button" onClick={onOpenUi} className={toolBtn}>
          <FolderOpen className="w-3.5 h-3.5 text-slate-600" />
          <span>Abrir .ui</span>
        </button>
        <button type="button" onClick={onSaveUi} className={toolBtn}>
          <Save className="w-3.5 h-3.5 text-slate-600" />
          <span>Guardar .ui</span>
        </button>
        <button type="button" onClick={onNewFromTemplate} className={toolBtn}>
          <LayoutTemplate className="w-3.5 h-3.5 text-slate-600" />
          <span>Plantillas</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeView(viewMode === 'tutorial' ? 'design' : 'tutorial')}
          title="Abrir tutorial interactivo paso a paso: contador de clics con jQuery"
          className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            viewMode === 'tutorial'
              ? 'bg-blue-700 text-white hover:bg-blue-800'
              : 'text-blue-800 hover:bg-blue-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Tutorial</span>
        </button>

        <span className="h-4 w-px bg-slate-300 mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
          className={iconBtn}
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Rehacer (Ctrl+Y)"
          aria-label="Rehacer"
          className={iconBtn}
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <span className="h-4 w-px bg-slate-300 mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={onDuplicate}
          disabled={selectedCount === 0}
          title="Duplicar selección (Ctrl+D)"
          aria-label="Duplicar"
          className="px-2 py-1 rounded text-xs font-medium text-slate-700 hover:bg-slate-200/80 disabled:opacity-35 disabled:hover:bg-transparent flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>{selectedCount > 1 ? `Duplicar (${selectedCount})` : 'Duplicar'}</span>
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={selectedCount === 0}
          title="Eliminar selección (Supr)"
          aria-label="Eliminar"
          className={`${iconBtn} hover:text-red-700 hover:bg-red-100`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <span className="h-4 w-px bg-slate-300 mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onAlign('left')}
          disabled={selectedCount === 0}
          title="Alinear a la izquierda"
          aria-label="Alinear a la izquierda"
          className={iconBtn}
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('center-h')}
          disabled={selectedCount === 0}
          title="Centrar horizontalmente"
          aria-label="Centrar horizontalmente"
          className={iconBtn}
        >
          <AlignCenterHorizontal className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('right')}
          disabled={selectedCount === 0}
          title="Alinear a la derecha"
          aria-label="Alinear a la derecha"
          className={iconBtn}
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('top')}
          disabled={selectedCount === 0}
          title="Alinear arriba"
          aria-label="Alinear arriba"
          className={iconBtn}
        >
          <AlignStartVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('center-v')}
          disabled={selectedCount === 0}
          title="Centrar verticalmente"
          aria-label="Centrar verticalmente"
          className={iconBtn}
        >
          <AlignCenterVertical className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
