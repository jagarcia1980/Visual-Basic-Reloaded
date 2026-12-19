import React, {useEffect, useState} from 'react';
import {Check, Copy, Download, Upload} from 'lucide-react';

interface CodePaneProps {
  title: string;
  subtitle: string;
  code: string;
  filename: string;
  editable?: boolean;
  onApplyCode?: (raw: string) => void;
  onDownload: () => void;
}

export const CodePane: React.FC<CodePaneProps> = ({
  title,
  subtitle,
  code,
  filename,
  editable = false,
  onApplyCode,
  onDownload,
}) => {
  const [draft, setDraft] = useState(code);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(code);
  }, [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editable ? draft : code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted sandboxes
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950 text-slate-100">
      <div className="h-11 shrink-0 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-semibold text-white whitespace-nowrap">{title}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-xs text-slate-400 font-mono truncate">{filename}</span>
          <span aria-hidden="true" className="text-slate-600 hidden sm:inline">·</span>
          <span className="text-xs text-slate-400 truncate hidden sm:inline">{subtitle}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {editable && onApplyCode && draft !== code && (
            <button
              type="button"
              onClick={() => onApplyCode(draft)}
              className="px-2.5 py-1 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Aplicar cambios</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded border border-slate-700 flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="px-2.5 py-1 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar</span>
          </button>
        </div>
      </div>

      {editable ? (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          spellCheck={false}
          className="flex-1 w-full p-4 bg-slate-950 text-slate-200 font-mono text-[12px] leading-relaxed outline-none resize-none ide-scroll"
        />
      ) : (
        <pre className="flex-1 overflow-auto p-4 font-mono text-[12px] leading-relaxed text-slate-200 ide-scroll m-0">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
};
