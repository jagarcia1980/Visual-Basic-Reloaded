import React, {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Download, RotateCcw} from 'lucide-react';

interface HtmlSplitPaneProps {
  title: string;
  subtitle: string;
  filename: string;
  fullHtml: string;
  onDownload: (html: string) => void;
}

/**
 * Splits a full HTML5 document into { before, body, after } around the inner contents of <body>...</body>.
 * Preserves the exact surrounding <head>, styles, CDNs, and <script> tags so students can safely edit just the body.
 */
function splitBodySection(html: string): {before: string; body: string; after: string} {
  const openMatch = /<body[^>]*>/i.exec(html);
  if (!openMatch) return {before: '', body: html, after: ''};
  const bodyStart = openMatch.index + openMatch[0].length;
  const lower = html.toLowerCase();
  const bodyCloseIdx = lower.lastIndexOf('</body>');
  const searchLimit = bodyCloseIdx !== -1 ? bodyCloseIdx : html.length;
  const inner = html.slice(bodyStart, searchLimit);

  // Only split before trailing runtime <script> tags placed after </main>,
  // never at <script> tags embedded inside an HtmlBlock within the form.
  const mainCloseIdx = inner.toLowerCase().lastIndexOf('</main>');
  const afterMainOffset = mainCloseIdx !== -1 ? mainCloseIdx + '</main>'.length : 0;
  const scriptAfterMain = /\n\s*<script\b/i.exec(inner.slice(afterMainOffset));

  const bodyEnd =
    mainCloseIdx !== -1 && scriptAfterMain
      ? bodyStart + afterMainOffset + scriptAfterMain.index
      : searchLimit;

  if (bodyEnd <= bodyStart) {
    return {before: html.slice(0, bodyStart), body: html.slice(bodyStart), after: ''};
  }
  return {
    before: html.slice(0, bodyStart) + '\n',
    body: html.slice(bodyStart, bodyEnd).replace(/^\n+|\n+$/g, ''),
    after: '\n' + html.slice(bodyEnd),
  };
}

export const HtmlSplitPane: React.FC<HtmlSplitPaneProps> = ({
  title,
  subtitle,
  filename,
  fullHtml,
  onDownload,
}) => {
  const [showFullDoc, setShowFullDoc] = useState(false);
  const [customBody, setCustomBody] = useState<string | null>(null);
  const [customFull, setCustomFull] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const parts = useMemo(() => splitBodySection(fullHtml), [fullHtml]);

  const editorValue = showFullDoc
    ? customFull ?? (customBody !== null ? `${parts.before}${customBody}${parts.after}` : fullHtml)
    : customBody ?? parts.body;

  const liveHtml = useMemo(() => {
    if (showFullDoc) {
      return customFull ?? (customBody !== null ? `${parts.before}${customBody}${parts.after}` : fullHtml);
    }
    return customBody !== null ? `${parts.before}${customBody}${parts.after}` : fullHtml;
  }, [customBody, customFull, fullHtml, parts.after, parts.before, showFullDoc]);

  // Debounce iframe srcDoc updates so live editing stays smooth
  const [previewSrcDoc, setPreviewSrcDoc] = useState(liveHtml);
  useEffect(() => {
    const timer = setTimeout(() => setPreviewSrcDoc(liveHtml), 180);
    return () => clearTimeout(timer);
  }, [liveHtml]);

  // Reset custom overrides whenever the active form changes completely
  useEffect(() => {
    setCustomBody(null);
    setCustomFull(null);
  }, [filename]);

  const isModified = customBody !== null || customFull !== null;

  const handleChangeCode = (val: string) => {
    if (showFullDoc) {
      setCustomFull(val);
    } else {
      setCustomBody(val);
    }
  };

  const handleToggleFull = (checked: boolean) => {
    if (checked) {
      // Carry over body edits into full view
      if (customBody !== null) {
        setCustomFull(`${parts.before}${customBody}${parts.after}`);
      }
    } else {
      // Carry over full edits back into body view
      if (customFull !== null) {
        setCustomBody(splitBodySection(customFull).body);
        setCustomFull(null);
      }
    }
    setShowFullDoc(checked);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editorValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleReset = () => {
    setCustomBody(null);
    setCustomFull(null);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950 text-slate-100">
      <div className="h-11 shrink-0 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-4 overflow-x-auto ide-scroll">
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <span className="text-xs font-semibold text-white whitespace-nowrap">{title}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-xs text-slate-400 font-mono">{filename}</span>
          <span aria-hidden="true" className="text-slate-600 hidden lg:inline">·</span>
          <span className="text-[11px] text-slate-400 hidden lg:inline truncate max-w-xs">
            {subtitle}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <label className="flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer whitespace-nowrap select-none">
            <input
              type="checkbox"
              checked={showFullDoc}
              onChange={(e) => handleToggleFull(e.target.checked)}
              className="accent-blue-500"
            />
            <span>Ver documento completo</span>
          </label>

          {isModified && (
            <button
              type="button"
              onClick={handleReset}
              title="Descartar ediciones manuales y volver al diseño"
              className="px-2 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-amber-300 rounded border border-slate-700 flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restaurar</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded border border-slate-700 flex items-center gap-1.5 whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>

          <button
            type="button"
            onClick={() => onDownload(liveHtml)}
            className="px-2.5 py-1 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar .html</span>
          </button>
        </div>
      </div>

      {/* Split view: Live editable HTML on left + instant preview on right */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
          <div className="px-3 py-1.5 bg-slate-900/70 border-b border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>
              {showFullDoc
                ? 'Código HTML5 completo (<head>, <style>, <body> y <script>)'
                : 'Sección <body> (edita aquí y observa los cambios en vivo)'}
            </span>
            <span className="font-mono text-[10px] text-slate-500">En vivo</span>
          </div>
          <textarea
            value={editorValue}
            onChange={(e) => handleChangeCode(e.target.value)}
            spellCheck={false}
            aria-label="Editor HTML5 en vivo"
            className="flex-1 w-full p-4 bg-slate-950 text-slate-100 font-mono text-[12px] leading-relaxed outline-none resize-none ide-scroll"
          />
        </div>

        <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-white">
          <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-300 text-[11px] text-slate-600 flex items-center justify-between">
            <span className="font-medium">Vista previa en tiempo real</span>
            <span className="font-mono text-[10px] text-slate-500">{filename}</span>
          </div>
          <iframe
            title="Vista previa HTML5 en vivo"
            srcDoc={previewSrcDoc}
            sandbox="allow-scripts allow-forms allow-same-origin"
            className="flex-1 w-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
};
