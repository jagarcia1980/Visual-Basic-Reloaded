import React, {useState} from 'react';
import {MousePointer2, Search} from 'lucide-react';
import {TOOLBOX_CATEGORIES, TOOLBOX_ITEMS} from '../data/controlsCatalog';
import {ControlType} from '../types/ui';

interface ToolboxProps {
  activeTool: ControlType | 'select';
  onSelectTool: (tool: ControlType | 'select') => void;
  onQuickAdd: (type: ControlType) => void;
}

export const Toolbox: React.FC<ToolboxProps> = ({activeTool, onSelectTool, onQuickAdd}) => {
  const [query, setQuery] = useState('');

  const normalized = query.trim().toLowerCase();

  return (
    <aside
      className="w-[216px] shrink-0 bg-white border-r border-slate-300 flex flex-col min-h-0 select-none"
      aria-label="Cuadro de herramientas"
    >
      <div className="h-8 px-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
        <span className="text-[12px] font-semibold text-slate-700">Herramientas</span>
        <span className="text-[11px] text-slate-500 tabular-nums">{TOOLBOX_ITEMS.length}</span>
      </div>

      <div className="p-2 border-b border-slate-200">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar control..."
            aria-label="Filtrar controles"
            className="w-full pl-7 pr-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded focus:bg-white focus:border-blue-600 focus:outline-none text-slate-800 placeholder:text-slate-400"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto ide-scroll p-2 space-y-3">
        <button
          type="button"
          onClick={() => onSelectTool('select')}
          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
            activeTool === 'select'
              ? 'bg-blue-700 text-white'
              : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <MousePointer2 className="w-3.5 h-3.5 shrink-0" />
          <span>Puntero (seleccionar)</span>
        </button>

        {TOOLBOX_CATEGORIES.map((category) => {
          const items = TOOLBOX_ITEMS.filter(
            (item) =>
              item.category === category &&
              (!normalized ||
                item.label.toLowerCase().includes(normalized) ||
                item.type.toLowerCase().includes(normalized)),
          );
          if (items.length === 0) return null;
          return (
            <div key={category}>
              <div className="px-1 mb-1.5 text-[11px] font-semibold text-slate-500">
                {category}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {items.map((item) => {
                  const isActive = activeTool === item.type;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-vf-control', item.type);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => onSelectTool(isActive ? 'select' : item.type)}
                      onDoubleClick={() => onQuickAdd(item.type)}
                      title={`${item.label} (${item.type}) — Arrastra al formulario o haz clic para colocar`}
                      className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded border text-center transition-colors cursor-grab active:cursor-grabbing ${
                        isActive
                          ? 'bg-blue-50 border-blue-600 text-blue-800'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <i
                        className={`${item.faIcon} text-[13px] ${isActive ? 'text-blue-700' : 'text-slate-600'}`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-medium leading-tight truncate w-full">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-2.5 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 leading-snug">
        Arrastra un control al formulario o haz doble clic para insertarlo.
      </div>
    </aside>
  );
};
