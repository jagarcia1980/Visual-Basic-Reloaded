import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Braces,
  Code,
  Gamepad2,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  PaintBucket,
  Palette,
  Pilcrow,
  Play,
  Quote,
  Strikethrough,
  Table2,
  Underline,
  X,
  Zap,
} from 'lucide-react';

import {LibraryConfig} from '../types/ui';

interface HtmlBlockEditorModalProps {
  open: boolean;
  controlName: string;
  width: number;
  height: number;
  backgroundColor: string;
  fontFamily: string;
  initialHtml: string;
  libraries?: LibraryConfig;
  onClose: () => void;
  onSave: (html: string) => void;
}

type InsertPanel = 'none' | 'link' | 'image' | 'table' | 'youtube' | 'makecode' | 'color' | 'bgcolor';

const DEFAULT_YOUTUBE_ID = 'M66U_DuMCS8';
const DEFAULT_MAKECODE_ID = 'S68637-12017-28225-10524';

function extractYouTubeId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_YOUTUBE_ID;
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,20})/);
  if (watchMatch) return watchMatch[1];
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{6,20})/);
  if (shortMatch) return shortMatch[1];
  const embedMatch = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{6,20})/);
  if (embedMatch) return embedMatch[1];
  const shortsMatch = trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,20})/);
  if (shortsMatch) return shortsMatch[1];
  if (/^[a-zA-Z0-9_-]{6,20}$/.test(trimmed)) return trimmed;
  return DEFAULT_YOUTUBE_ID;
}

function extractMakeCodeId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_MAKECODE_ID;
  const urlMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{4,40})/);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9_-]{4,40}$/.test(trimmed)) return trimmed;
  return DEFAULT_MAKECODE_ID;
}

interface ColorSwatch {
  name: string;
  hex: string;
}

const COLOR_PALETTE_GROUPS: Array<{label: string; colors: ColorSwatch[]}> = [
  {
    label: 'Básicos',
    colors: [
      {name: 'Negro', hex: '#000000'},
      {name: 'Blanco', hex: '#ffffff'},
      {name: 'Rojo', hex: '#dc2626'},
      {name: 'Naranja', hex: '#ea580c'},
      {name: 'Amarillo', hex: '#eab308'},
      {name: 'Verde', hex: '#16a34a'},
      {name: 'Esmeralda', hex: '#059669'},
      {name: 'Violeta', hex: '#7c3aed'},
      {name: 'Magenta', hex: '#db2777'},
    ],
  },
  {
    label: 'Azules',
    colors: [
      {name: 'Azul marino', hex: '#0f172a'},
      {name: 'Azul oscuro', hex: '#1e3a8a'},
      {name: 'Azul real', hex: '#1d4ed8'},
      {name: 'Azul vivo', hex: '#2563eb'},
      {name: 'Azul medio', hex: '#3b82f6'},
      {name: 'Celeste', hex: '#0ea5e9'},
      {name: 'Cian', hex: '#06b6d4'},
      {name: 'Turquesa', hex: '#14b8a6'},
      {name: 'Azul hielo', hex: '#dbeafe'},
    ],
  },
  {
    label: 'Grises',
    colors: [
      {name: 'Grafito', hex: '#1e293b'},
      {name: 'Carbón', hex: '#334155'},
      {name: 'Pizarra', hex: '#475569'},
      {name: 'Gris oscuro', hex: '#64748b'},
      {name: 'Gris medio', hex: '#94a3b8'},
      {name: 'Gris plata', hex: '#cbd5e1'},
      {name: 'Gris suave', hex: '#e2e8f0'},
      {name: 'Gris claro', hex: '#f1f5f9'},
      {name: 'Gris humo', hex: '#f8fafc'},
    ],
  },
  {
    label: 'Pasteles',
    colors: [
      {name: 'Rosa pastel', hex: '#fce7f3'},
      {name: 'Coral pastel', hex: '#ffe4e6'},
      {name: 'Melocotón', hex: '#ffedd5'},
      {name: 'Amarillo pastel', hex: '#fef9c3'},
      {name: 'Lima pastel', hex: '#ecfccb'},
      {name: 'Menta pastel', hex: '#d1fae5'},
      {name: 'Aqua pastel', hex: '#cffafe'},
      {name: 'Cielo pastel', hex: '#e0f2fe'},
      {name: 'Lavanda pastel', hex: '#ede9fe'},
    ],
  },
  {
    label: 'Ocres y tierras',
    colors: [
      {name: 'Marrón oscuro', hex: '#451a03'},
      {name: 'Chocolate', hex: '#78350f'},
      {name: 'Siena', hex: '#92400e'},
      {name: 'Ocre tostado', hex: '#b45309'},
      {name: 'Ocre dorado', hex: '#d97706'},
      {name: 'Ámbar', hex: '#f59e0b'},
      {name: 'Mostaza', hex: '#ca8a04'},
      {name: 'Arena', hex: '#e7d5b8'},
      {name: 'Crema', hex: '#fef3c7'},
    ],
  },
];

const DEFAULT_LIBRARIES: LibraryConfig = {
  tailwind: true,
  bootstrap: true,
  jquery: true,
  fontawesome: true,
};

function buildPreviewDoc(
  html: string,
  bg: string,
  fontFamily: string,
  libraries: LibraryConfig,
): string {
  const headLinks: string[] = [];
  if (libraries.bootstrap) {
    headLinks.push(
      '  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous" />',
    );
  }
  if (libraries.fontawesome) {
    headLinks.push(
      '  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer" />',
    );
  }
  if (libraries.tailwind) {
    headLinks.push('  <script src="https://cdn.tailwindcss.com"></script>');
  }
  if (libraries.jquery) {
    headLinks.push(
      '  <script src="https://code.jquery.com/jquery-3.7.1.min.js" crossorigin="anonymous"></script>',
    );
  }

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
${headLinks.join('\n')}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: ${bg || '#ffffff'};
      color: #0f172a;
      font-family: '${fontFamily || 'DM Sans'}', ui-sans-serif, system-ui, sans-serif;
      overflow: auto;
    }
    :where(img) { max-width: 100%; height: auto; }
    :where(table) { max-width: 100%; border-collapse: collapse; }
    :where(th, td) { border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
    :where(th) { background: #f1f5f9; font-weight: 600; }
    :where(a) { color: #1d4ed8; }
    :where(blockquote) { margin: 8px 0; padding: 6px 12px; border-left: 3px solid #94a3b8; color: #334155; background: rgba(148,163,184,0.1); }
    :where(ul, ol) { padding-left: 22px; margin: 6px 0; }
    :where(p) { margin: 6px 0; }
  </style>
</head>
<body>${html || ''}</body>
</html>`;
}

export const HtmlBlockEditorModal: React.FC<HtmlBlockEditorModalProps> = ({
  open,
  controlName,
  width,
  height,
  backgroundColor,
  fontFamily,
  initialHtml,
  libraries = DEFAULT_LIBRARIES,
  onClose,
  onSave,
}) => {
  const [html, setHtml] = useState(initialHtml);
  const [debouncedHtml, setDebouncedHtml] = useState(initialHtml);
  const [panel, setPanel] = useState<InsertPanel>('none');

  // Link dialog fields
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('Visitar enlace');
  const [linkBlank, setLinkBlank] = useState(true);

  // Image dialog fields
  const [imgSrc, setImgSrc] = useState('https://');
  const [imgAlt, setImgAlt] = useState('Imagen');
  const [imgWidth, setImgWidth] = useState('100%');

  // Table dialog fields
  const [tblRows, setTblRows] = useState(3);
  const [tblCols, setTblCols] = useState(3);
  const [tblHeader, setTblHeader] = useState(true);

  // CSS color picker dialog fields
  const [customColor, setCustomColor] = useState('#1d4ed8');

  // YouTube embed dialog field
  const [youtubeId, setYoutubeId] = useState('');

  // MakeCode Arcade embed dialog field
  const [makecodeId, setMakecodeId] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setHtml(initialHtml);
      setDebouncedHtml(initialHtml);
      setPanel('none');
    }
  }, [open, initialHtml]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setDebouncedHtml(html), 250);
    return () => window.clearTimeout(timer);
  }, [html, open]);

  const previewDoc = useMemo(
    () => buildPreviewDoc(debouncedHtml, backgroundColor, fontFamily, libraries),
    [debouncedHtml, backgroundColor, fontFamily, libraries],
  );

  if (!open) return null;

  const insertAtCursor = (snippet: string, selectInnerStart?: number, selectInnerEnd?: number) => {
    const ta = textareaRef.current;
    if (!ta) {
      setHtml((prev) => prev + snippet);
      return;
    }
    const start = ta.selectionStart ?? html.length;
    const end = ta.selectionEnd ?? html.length;
    const next = html.slice(0, start) + snippet + html.slice(end);
    setHtml(next);
    requestAnimationFrame(() => {
      ta.focus();
      const posStart = selectInnerStart !== undefined ? start + selectInnerStart : start + snippet.length;
      const posEnd = selectInnerEnd !== undefined ? start + selectInnerEnd : posStart;
      ta.setSelectionRange(posStart, posEnd);
    });
  };

  const wrapSelection = (before: string, after: string, fallbackText: string) => {
    const ta = textareaRef.current;
    if (!ta) {
      setHtml((prev) => `${prev}${before}${fallbackText}${after}`);
      return;
    }
    const start = ta.selectionStart ?? html.length;
    const end = ta.selectionEnd ?? html.length;
    const selected = html.slice(start, end) || fallbackText;
    const snippet = `${before}${selected}${after}`;
    const next = html.slice(0, start) + snippet + html.slice(end);
    setHtml(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleInsertLink = () => {
    const url = linkUrl.trim() || '#';
    const text = linkText.trim() || url;
    const targetAttr = linkBlank ? ' target="_blank" rel="noopener noreferrer"' : '';
    const escUrl = url.replace(/"/g, '&quot;');
    const escText = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    insertAtCursor(`<a href="${escUrl}"${targetAttr}>${escText}</a>`);
    setPanel('none');
  };

  const handleInsertImage = () => {
    const src = imgSrc.trim() || 'imagen.jpg';
    const alt = imgAlt.trim().replace(/"/g, '&quot;');
    const w = imgWidth.trim();
    const style = w ? ` style="width:${w.replace(/"/g, '')};max-width:100%;height:auto;"` : ' style="max-width:100%;height:auto;"';
    insertAtCursor(`<img src="${src.replace(/"/g, '&quot;')}" alt="${alt}"${style} />`);
    setPanel('none');
  };

  const handleInsertTable = () => {
    const rCount = Math.max(1, Math.min(20, tblRows || 3));
    const cCount = Math.max(1, Math.min(12, tblCols || 3));
    const lines: string[] = ['<table style="width:100%;border-collapse:collapse;">'];
    if (tblHeader) {
      lines.push('  <thead>');
      lines.push('    <tr>');
      for (let c = 1; c <= cCount; c++) {
        lines.push(`      <th style="border:1px solid #cbd5e1;padding:6px 10px;background:#f1f5f9;">Columna ${c}</th>`);
      }
      lines.push('    </tr>');
      lines.push('  </thead>');
    }
    lines.push('  <tbody>');
    for (let r = 1; r <= rCount; r++) {
      lines.push('    <tr>');
      for (let c = 1; c <= cCount; c++) {
        lines.push(`      <td style="border:1px solid #cbd5e1;padding:6px 10px;">Dato ${r}.${c}</td>`);
      }
      lines.push('    </tr>');
    }
    lines.push('  </tbody>');
    lines.push('</table>');
    insertAtCursor(`\n${lines.join('\n')}\n`);
    setPanel('none');
  };

  const handleInsertScript = () => {
    const comment = '// Escribe aquí tu código JavaScript';
    const prefix = html.length === 0 ? '' : html.endsWith('\n\n') ? '' : html.endsWith('\n') ? '\n' : '\n\n';
    const snippet = `${prefix}<script>\n  ${comment}\n  \n</script>\n`;
    const next = html + snippet;
    const selStart = html.length + prefix.length + '<script>\n  '.length;
    const selEnd = selStart + comment.length;
    setHtml(next);
    setPanel('none');
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(selStart, selEnd);
      ta.scrollTop = ta.scrollHeight;
    });
  };

  const handleInsertYouTube = () => {
    const id = extractYouTubeId(youtubeId);
    const snippet = `\n<div style="position:relative;width:100%;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:8px;">\n  <iframe style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" src="https://www.youtube.com/embed/${id}" title="Vídeo de YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>\n</div>\n`;
    insertAtCursor(snippet);
    setPanel('none');
  };

  const handleInsertMakeCode = () => {
    const id = extractMakeCodeId(makecodeId);
    const snippet = `\n<div style="position:relative;height:0;padding-bottom:117.6%;overflow:hidden;"><iframe style="position:absolute;top:0;left:0;width:100%;height:100%;" src="https://arcade.makecode.com/---run?id=${id}" allowfullscreen="allowfullscreen" sandbox="allow-popups allow-forms allow-scripts allow-same-origin" frameborder="0"></iframe></div>\n`;
    insertAtCursor(snippet);
    setPanel('none');
  };

  const handleInsertJquery = () => {
    const innerLine = '$("#lblHolaMundo").text("Esta vivo!");';
    const prefix = html.length === 0 ? '' : html.endsWith('\n\n') ? '' : html.endsWith('\n') ? '\n' : '\n\n';
    const head = `${prefix}<script>\n  $(function () {\n    `;
    const snippet = `${head}${innerLine}\n  });\n</script>\n`;
    const next = html + snippet;
    const selStart = html.length + head.length;
    const selEnd = selStart + innerLine.length;
    setHtml(next);
    setPanel('none');
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(selStart, selEnd);
      ta.scrollTop = ta.scrollHeight;
    });
  };

  const handleInsertEvent = () => {
    const snippet =
      "$('#miBoton').on('click', function() {\n         alert('¡Botón pulsado!'); \n    });\n\nemojiArrastrado = null;\n$('body).on('dragstart', '.emoji', function() {\n        emojiArrastrado = $(this);\n    });\n";
    insertAtCursor(snippet, 0, snippet.length);
    setPanel('none');
  };

  const tbBtn =
    'h-7 px-2 rounded border border-transparent hover:border-slate-300 hover:bg-white text-slate-700 hover:text-slate-900 flex items-center justify-center gap-1 text-[11px] font-medium transition-colors shrink-0';
  const tbBtnActive =
    'h-7 px-2 rounded border border-blue-400 bg-blue-50 text-blue-800 flex items-center justify-center gap-1 text-[11px] font-semibold transition-colors shrink-0';

  return (
    <div
      className="fixed inset-0 z-[1200] bg-slate-900/50 flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="html-editor-title"
        className="w-full max-w-5xl h-[86vh] bg-white rounded-lg border border-slate-300 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id="html-editor-title" className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Code className="w-4 h-4 text-blue-700" />
              <span>Editor HTML5 — {controlName}</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Escribe o inserta etiquetas HTML5. El contenido se adaptará de forma invisible y flotante al espacio ({width} × {height} px).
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

        {/* TinyMCE-style HTML5 toolbar */}
        <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-300 flex items-center gap-0.5 flex-wrap shrink-0">
          {/* Headings & Paragraph */}
          <button type="button" title="Título H1" onClick={() => wrapSelection('<h1 style="margin:0 0 8px;font-size:28px;font-weight:700;">', '</h1>', 'Título principal')} className={tbBtn}>
            <Heading1 className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Título H2" onClick={() => wrapSelection('<h2 style="margin:0 0 6px;font-size:22px;font-weight:700;">', '</h2>', 'Subtítulo')} className={tbBtn}>
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Título H3" onClick={() => wrapSelection('<h3 style="margin:0 0 6px;font-size:18px;font-weight:600;">', '</h3>', 'Sección')} className={tbBtn}>
            <Heading3 className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Título H4" onClick={() => wrapSelection('<h4 style="margin:0 0 4px;font-size:15px;font-weight:600;">', '</h4>', 'Encabezado')} className={tbBtn}>
            <Heading4 className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Párrafo <p>" onClick={() => wrapSelection('<p>', '</p>', 'Escribe un párrafo aquí.')} className={tbBtn}>
            <Pilcrow className="w-3.5 h-3.5" />
            <span>P</span>
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1" />

          {/* Text styles */}
          <button type="button" title="Negrita <strong>" onClick={() => wrapSelection('<strong>', '</strong>', 'texto en negrita')} className={tbBtn}>
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Cursiva <em>" onClick={() => wrapSelection('<em>', '</em>', 'texto en cursiva')} className={tbBtn}>
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Subrayado <u>" onClick={() => wrapSelection('<u>', '</u>', 'texto subrayado')} className={tbBtn}>
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Tachado <s>" onClick={() => wrapSelection('<s>', '</s>', 'texto tachado')} className={tbBtn}>
            <Strikethrough className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1" />

          {/* Alignment */}
          <button type="button" title="Alinear a la izquierda" onClick={() => wrapSelection('<div style="text-align:left;">', '</div>', 'Texto alineado')} className={tbBtn}>
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Centrar" onClick={() => wrapSelection('<div style="text-align:center;">', '</div>', 'Texto centrado')} className={tbBtn}>
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Alinear a la derecha" onClick={() => wrapSelection('<div style="text-align:right;">', '</div>', 'Texto a la derecha')} className={tbBtn}>
            <AlignRight className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1" />

          {/* Lists & quote & divider */}
          <button
            type="button"
            title="Lista con viñetas <ul>"
            onClick={() =>
              insertAtCursor('\n<ul>\n  <li>Elemento 1</li>\n  <li>Elemento 2</li>\n  <li>Elemento 3</li>\n</ul>\n')
            }
            className={tbBtn}
          >
            <List className="w-3.5 h-3.5" />
            <span>Lista</span>
          </button>
          <button
            type="button"
            title="Lista numerada <ol>"
            onClick={() =>
              insertAtCursor('\n<ol>\n  <li>Paso 1</li>\n  <li>Paso 2</li>\n  <li>Paso 3</li>\n</ol>\n')
            }
            className={tbBtn}
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Cita <blockquote>"
            onClick={() => wrapSelection('<blockquote>', '</blockquote>', 'Cita destacada...')}
            className={tbBtn}
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Línea separadora <hr>" onClick={() => insertAtCursor('\n<hr />\n')} className={tbBtn}>
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Salto de línea <br>" onClick={() => insertAtCursor('<br />\n')} className={tbBtn}>
            <span className="font-mono text-[10px]">&lt;br&gt;</span>
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1" />

          {/* Interactive insert popovers */}
          <button
            type="button"
            title="Insertar enlace <a>"
            onClick={() => setPanel((p) => (p === 'link' ? 'none' : 'link'))}
            className={panel === 'link' ? tbBtnActive : tbBtn}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Enlace</span>
          </button>
          <button
            type="button"
            title="Insertar imagen <img>"
            onClick={() => setPanel((p) => (p === 'image' ? 'none' : 'image'))}
            className={panel === 'image' ? tbBtnActive : tbBtn}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Imagen</span>
          </button>
          <button
            type="button"
            title="Insertar tabla <table>"
            onClick={() => setPanel((p) => (p === 'table' ? 'none' : 'table'))}
            className={panel === 'table' ? tbBtnActive : tbBtn}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Tabla</span>
          </button>
          <button
            type="button"
            title="Insertar vídeo embebido de YouTube"
            onClick={() => setPanel((p) => (p === 'youtube' ? 'none' : 'youtube'))}
            className={panel === 'youtube' ? tbBtnActive : tbBtn}
          >
            <Play className="w-3.5 h-3.5 text-red-600 fill-red-600" />
            <span>YouTube</span>
          </button>
          <button
            type="button"
            title="Insertar juego de MakeCode Arcade"
            onClick={() => setPanel((p) => (p === 'makecode' ? 'none' : 'makecode'))}
            className={panel === 'makecode' ? tbBtnActive : tbBtn}
          >
            <Gamepad2 className="w-3.5 h-3.5 text-violet-600" />
            <span>MakeCode</span>
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1" />

          <button
            type="button"
            title="Insertar propiedad CSS color: (color del texto)"
            onClick={() => setPanel((p) => (p === 'color' ? 'none' : 'color'))}
            className={panel === 'color' ? tbBtnActive : tbBtn}
          >
            <Palette className="w-3.5 h-3.5 text-rose-600" />
            <span>Color</span>
          </button>
          <button
            type="button"
            title="Insertar propiedad CSS background-color: (color de fondo)"
            onClick={() => setPanel((p) => (p === 'bgcolor' ? 'none' : 'bgcolor'))}
            className={panel === 'bgcolor' ? tbBtnActive : tbBtn}
          >
            <PaintBucket className="w-3.5 h-3.5 text-indigo-600" />
            <span>Fondo</span>
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1" />

          <button
            type="button"
            title="Insertar bloque <script> al final para código JavaScript"
            onClick={handleInsertScript}
            className={tbBtn}
          >
            <Braces className="w-3.5 h-3.5 text-amber-700" />
            <span>Script JS</span>
          </button>
          <button
            type="button"
            title='Insertar bloque <script> con $("#lblHolaMundo").text("Esta vivo!"); al final'
            onClick={handleInsertJquery}
            className={tbBtn}
          >
            <span className="font-mono text-[11px] font-bold text-blue-700">$()</span>
            <span>jQuery</span>
          </button>
          <button
            type="button"
            title="Insertar manejador de evento jQuery de ejemplo en la posición del cursor"
            onClick={handleInsertEvent}
            className={tbBtn}
          >
            <Zap className="w-3.5 h-3.5 text-emerald-700" />
            <span>evento</span>
          </button>
        </div>

        {/* Inline helper panel for Link / Image / Table */}
        {panel === 'link' && (
          <div className="px-4 py-2.5 bg-blue-50/70 border-b border-blue-200 flex items-end gap-3 flex-wrap shrink-0 text-xs">
            <label className="flex flex-col gap-1 min-w-[200px] flex-1">
              <span className="text-[11px] font-semibold text-slate-700">URL / página local</span>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://... o ayuda.html"
                className="px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px] outline-none focus:border-blue-600"
              />
            </label>
            <label className="flex flex-col gap-1 min-w-[160px]">
              <span className="text-[11px] font-semibold text-slate-700">Texto visible</span>
              <input
                type="text"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                className="px-2 py-1 bg-white border border-slate-300 rounded text-xs outline-none focus:border-blue-600"
              />
            </label>
            <label className="flex items-center gap-1.5 pb-1.5 text-[11px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={linkBlank}
                onChange={(e) => setLinkBlank(e.target.checked)}
                className="accent-blue-700"
              />
              <span>Nueva pestaña</span>
            </label>
            <button
              type="button"
              onClick={handleInsertLink}
              className="px-3 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold"
            >
              Insertar enlace
            </button>
          </div>
        )}

        {panel === 'image' && (
          <div className="px-4 py-2.5 bg-blue-50/70 border-b border-blue-200 flex items-end gap-3 flex-wrap shrink-0 text-xs">
            <label className="flex flex-col gap-1 min-w-[220px] flex-1">
              <span className="text-[11px] font-semibold text-slate-700">URL o archivo de imagen</span>
              <input
                type="text"
                value={imgSrc}
                onChange={(e) => setImgSrc(e.target.value)}
                placeholder="https://... o foto.png"
                className="px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px] outline-none focus:border-blue-600"
              />
            </label>
            <label className="flex flex-col gap-1 min-w-[140px]">
              <span className="text-[11px] font-semibold text-slate-700">Texto alt</span>
              <input
                type="text"
                value={imgAlt}
                onChange={(e) => setImgAlt(e.target.value)}
                className="px-2 py-1 bg-white border border-slate-300 rounded text-xs outline-none focus:border-blue-600"
              />
            </label>
            <label className="flex flex-col gap-1 w-24">
              <span className="text-[11px] font-semibold text-slate-700">Ancho</span>
              <input
                type="text"
                value={imgWidth}
                onChange={(e) => setImgWidth(e.target.value)}
                placeholder="100%"
                className="px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px] outline-none focus:border-blue-600"
              />
            </label>
            <button
              type="button"
              onClick={handleInsertImage}
              className="px-3 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold"
            >
              Insertar imagen
            </button>
          </div>
        )}

        {panel === 'table' && (
          <div className="px-4 py-2.5 bg-blue-50/70 border-b border-blue-200 flex items-end gap-3 flex-wrap shrink-0 text-xs">
            <label className="flex flex-col gap-1 w-24">
              <span className="text-[11px] font-semibold text-slate-700">Filas</span>
              <input
                type="number"
                min={1}
                max={20}
                value={tblRows}
                onChange={(e) => setTblRows(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className="px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs tabular-nums outline-none focus:border-blue-600"
              />
            </label>
            <label className="flex flex-col gap-1 w-24">
              <span className="text-[11px] font-semibold text-slate-700">Columnas</span>
              <input
                type="number"
                min={1}
                max={12}
                value={tblCols}
                onChange={(e) => setTblCols(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                className="px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs tabular-nums outline-none focus:border-blue-600"
              />
            </label>
            <label className="flex items-center gap-1.5 pb-1.5 text-[11px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={tblHeader}
                onChange={(e) => setTblHeader(e.target.checked)}
                className="accent-blue-700"
              />
              <span>Incluir cabecera (&lt;thead&gt;)</span>
            </label>
            <button
              type="button"
              onClick={handleInsertTable}
              className="px-3 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold"
            >
              Insertar tabla ({tblRows}×{tblCols})
            </button>
          </div>
        )}

        {panel === 'youtube' && (
          <div className="px-4 py-2.5 bg-red-50/70 border-b border-red-200 flex items-end gap-3 flex-wrap shrink-0 text-xs">
            <label className="flex flex-col gap-1 min-w-[240px] flex-1">
              <span className="text-[11px] font-semibold text-slate-700">
                ID o enlace de YouTube (si lo dejas vacío se usará{' '}
                <code className="font-mono text-red-700">{DEFAULT_YOUTUBE_ID}</code>)
              </span>
              <input
                type="text"
                value={youtubeId}
                onChange={(e) => setYoutubeId(e.target.value)}
                placeholder={`${DEFAULT_YOUTUBE_ID} o https://www.youtube.com/watch?v=...`}
                className="px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px] outline-none focus:border-red-600"
              />
            </label>
            <button
              type="button"
              onClick={handleInsertYouTube}
              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold flex items-center gap-1.5"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>Insertar vídeo</span>
            </button>
          </div>
        )}

        {panel === 'makecode' && (
          <div className="px-4 py-2.5 bg-violet-50/70 border-b border-violet-200 flex items-end gap-3 flex-wrap shrink-0 text-xs">
            <label className="flex flex-col gap-1 min-w-[240px] flex-1">
              <span className="text-[11px] font-semibold text-slate-700">
                ID o enlace del proyecto MakeCode Arcade (si lo dejas vacío se usará{' '}
                <code className="font-mono text-violet-700">{DEFAULT_MAKECODE_ID}</code>)
              </span>
              <input
                type="text"
                value={makecodeId}
                onChange={(e) => setMakecodeId(e.target.value)}
                placeholder={`${DEFAULT_MAKECODE_ID} o https://arcade.makecode.com/---run?id=...`}
                className="px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px] outline-none focus:border-violet-600"
              />
            </label>
            <button
              type="button"
              onClick={handleInsertMakeCode}
              className="px-3 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded text-xs font-semibold flex items-center gap-1.5"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Insertar juego</span>
            </button>
          </div>
        )}

        {(panel === 'color' || panel === 'bgcolor') && (() => {
          const cssProp = panel === 'color' ? 'color' : 'background-color';
          const applyColor = (hex: string) => {
            const clean = hex.trim();
            if (!clean) return;
            insertAtCursor(`${cssProp}: ${clean};`);
            setPanel('none');
          };
          return (
            <div className="px-4 py-3 bg-blue-50/70 border-b border-blue-200 space-y-2.5 shrink-0 text-xs">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-800">
                  {panel === 'color'
                    ? 'Color de texto — inserta color: #...;'
                    : 'Color de fondo — inserta background-color: #...;'}
                </span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-700">
                    <span>Personalizado:</span>
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(customColor) ? customColor : '#1d4ed8'}
                      onChange={(e) => setCustomColor(e.target.value)}
                      className="w-6 h-6 p-0 border border-slate-300 rounded cursor-pointer bg-white"
                    />
                  </label>
                  <input
                    type="text"
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    placeholder="#1d4ed8"
                    className="w-20 px-2 py-1 bg-white border border-slate-300 rounded font-mono text-[11px] outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => applyColor(customColor)}
                    className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded text-[11px] font-semibold"
                  >
                    Insertar
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanel('none')}
                    aria-label="Cerrar selector de color"
                    className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-blue-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {COLOR_PALETTE_GROUPS.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      {group.label}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {group.colors.map((swatch) => (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={`${swatch.name} (${swatch.hex}) — insertar ${cssProp}: ${swatch.hex};`}
                          aria-label={`${swatch.name} ${swatch.hex}`}
                          onClick={() => applyColor(swatch.hex)}
                          style={{backgroundColor: swatch.hex}}
                          className="w-6 h-6 rounded border border-slate-300 hover:scale-110 hover:ring-2 hover:ring-blue-500 transition-transform shadow-xs cursor-pointer"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Split Editor + Live Preview */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          <div className="flex-1 min-w-0 min-h-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-300 bg-slate-950">
            <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Código HTML5</span>
              <span className="font-mono text-[10px] text-slate-500">
                {html.length} caracteres
              </span>
            </div>
            <textarea
              ref={textareaRef}
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              spellCheck={false}
              aria-label="Código HTML5 personalizado"
              placeholder="<p>Escribe aquí tu código HTML5...</p>"
              className="flex-1 w-full p-4 bg-slate-950 text-slate-100 font-mono text-[12px] leading-relaxed outline-none resize-none ide-scroll"
            />
          </div>

          <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-slate-200/70">
            <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-300 text-[11px] text-slate-600 flex items-center justify-between gap-2">
              <span className="font-medium truncate">
                Vista previa en vivo
                <span className="ml-2 text-[10px] font-normal text-slate-500">
                  (con {[
                    libraries.tailwind ? 'Tailwind' : '',
                    libraries.bootstrap ? 'Bootstrap' : '',
                    libraries.jquery ? 'jQuery' : '',
                    libraries.fontawesome ? 'Font Awesome' : '',
                  ].filter(Boolean).join(', ') || 'HTML5 puro'})
                </span>
              </span>
              <span className="font-mono text-[10px] tabular-nums text-slate-500 shrink-0">
                {width} × {height} px
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4 flex items-start justify-center ide-scroll">
              <div
                style={{
                  width: `${Math.min(width, 640)}px`,
                  height: `${Math.min(height, 480)}px`,
                  maxWidth: '100%',
                }}
                className="border border-dashed border-slate-400 bg-white/40 shadow-xs shrink-0 overflow-hidden"
                title="Límites del bloque HTML5 en el formulario"
              >
                <iframe
                  title="Vista previa del bloque HTML5"
                  srcDoc={previewDoc}
                  sandbox="allow-scripts"
                  className="w-full h-full border-0 block"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setHtml('')}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded border border-transparent hover:border-red-200"
          >
            Vaciar código
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(html);
                onClose();
              }}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded"
            >
              Aplicar HTML5
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
