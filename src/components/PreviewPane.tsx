import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Maximize2, Minimize2, Minus, Monitor, RotateCw, Smartphone, Tablet, X} from 'lucide-react';
import {FormEntry, UiDocument} from '../types/ui';
import {getFormHtmlFilename} from '../utils/entityInference';
import {generateHtml5} from '../utils/htmlExporter';
import type {FtpSessionOverride} from './PublishModal';

interface PreviewPaneProps {
  doc: UiDocument;
  ftpOverride?: FtpSessionOverride | null;
  onSelectForm: (formId: string) => void;
  onSaveStorageUri: (entity: string, uri: string) => void;
  onSaveStorageFallback?: (entity: string, fallbackBinId: string, fallbackUri: string) => void;
  onSaveStorageJsCom?: (entity: string, jsComId: string, jsComUrl: string, jsComKey: string) => void;
  onSaveStorageFtp?: (entity: string, ftpFile: string, ftpUrl: string) => void;
}

type DeviceSize = 'desktop' | 'tablet' | 'mobile';

interface FloatingWinState {
  id: string;
  entry: FormEntry;
  left: number;
  top: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  prev?: {left: number; top: number; width: number; height: number};
  editPayload?: {record: Record<string, unknown>; index: number; seq: number};
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  doc,
  ftpOverride,
  onSelectForm,
  onSaveStorageUri,
  onSaveStorageFallback,
  onSaveStorageJsCom,
  onSaveStorageFtp,
}) => {
  const [device, setDevice] = useState<DeviceSize>('desktop');
  const [landscape, setLandscape] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [floats, setFloats] = useState<FloatingWinState[]>([]);
  const [frameScale, setFrameScale] = useState(1);
  const [draggingFloat, setDraggingFloat] = useState(false);
  const [mainEdit, setMainEdit] = useState<{
    formId: string;
    record: Record<string, unknown>;
    index: number;
    seq: number;
  } | null>(null);

  const areaRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: string;
    mode: 'drag' | 'resize';
    sx: number;
    sy: number;
    orig: {left: number; top: number; width: number; height: number};
  } | null>(null);
  const zCounterRef = useRef(50);

  const activeEntry =
    doc.forms.find((f) => f.id === doc.activeFormId) || doc.forms[0];

  const html = useMemo(() => {
    const base = generateHtml5(doc, activeEntry.id, true);
    if (mainEdit && mainEdit.formId === activeEntry.id) {
      const safeJson = JSON.stringify({record: mainEdit.record, index: mainEdit.index}).replace(
        /</g,
        '\\u003c',
      );
      return base.replace(
        '</head>',
        `  <script>window.__VF_INITIAL_EDIT__=${safeJson};</script>\n</head>`,
      );
    }
    return base;
  }, [doc, activeEntry.id, mainEdit]);

  const frameSize =
    device === 'desktop'
      ? {width: 0, height: 0, framed: false}
      : device === 'tablet'
        ? {
            width: landscape ? 1024 : 768,
            height: landscape ? 720 : 960,
            framed: true,
          }
        : {
            width: landscape ? 780 : 390,
            height: landscape ? 390 : 780,
            framed: true,
          };

  // Scale the outer device bezel so tablet/phone previews always fit inside the IDE pane
  // while keeping the iframe's actual CSS viewport width equal to 390 / 768 / 1024 px!
  useEffect(() => {
    const updateScale = () => {
      if (!frameSize.framed || !areaRef.current) {
        setFrameScale(1);
        return;
      }
      const availW = Math.max(240, areaRef.current.clientWidth - 48);
      const availH = Math.max(240, areaRef.current.clientHeight - 48);
      const totalW = frameSize.width + 26;
      const totalH = frameSize.height + 52;
      const ratio = Math.min(1, availW / totalW, availH / totalH);
      setFrameScale(Number(ratio.toFixed(3)));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [frameSize.framed, frameSize.height, frameSize.width]);

  // Clear floating windows when switching main base form
  useEffect(() => {
    setFloats([]);
  }, [activeEntry.id]);

  // Listen for multi-form navigation, floating windows, and JsonStorage URI updates
  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      const data = e.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'vf-open-form' && typeof data.formName === 'string') {
        const target = doc.forms.find(
          (f) => f.form.name.toLowerCase() === data.formName.toLowerCase(),
        );
        if (target) {
          if (data.editRecord && typeof data.editRecord === 'object') {
            setMainEdit({
              formId: target.id,
              record: data.editRecord as Record<string, unknown>,
              index: typeof data.editIndex === 'number' ? data.editIndex : 0,
              seq: Date.now(),
            });
          } else {
            setMainEdit(null);
          }
          onSelectForm(target.id);
        }
      } else if (data.type === 'vf-open-floating-form' && typeof data.formName === 'string') {
        const target = doc.forms.find(
          (f) => f.form.name.toLowerCase() === data.formName.toLowerCase(),
        );
        if (!target) return;
        const editPayload =
          data.editRecord && typeof data.editRecord === 'object'
            ? {
                record: data.editRecord as Record<string, unknown>,
                index: typeof data.editIndex === 'number' ? data.editIndex : 0,
                seq: Date.now(),
              }
            : undefined;
        setFloats((prev) => {
          const existing = prev.find((w) => w.id === target.id);
          if (existing) {
            return prev.map((w) =>
              w.id === target.id
                ? {
                    ...w,
                    minimized: false,
                    zIndex: ++zCounterRef.current,
                    editPayload: editPayload ?? w.editPayload,
                  }
                : w,
            );
          }
          const areaW = areaRef.current?.clientWidth || 960;
          const areaH = areaRef.current?.clientHeight || 640;
          const w = Math.min(target.form.width + 2, Math.max(300, areaW - 40));
          const h = Math.min(target.form.height + 40, Math.max(220, areaH - 48));
          return [
            ...prev,
            {
              id: target.id,
              entry: target,
              left: Math.max(12, Math.round((areaW - w) / 2)),
              top: Math.max(16, Math.round((areaH - h) / 2)),
              width: w,
              height: h,
              minimized: false,
              maximized: false,
              zIndex: ++zCounterRef.current,
              editPayload,
            },
          ];
        });
      } else if (
        data.type === 'vf-storage-uri' &&
        typeof data.entity === 'string' &&
        typeof data.uri === 'string'
      ) {
        onSaveStorageUri(data.entity, data.uri);
      } else if (
        data.type === 'vf-storage-fallback' &&
        typeof data.entity === 'string' &&
        typeof data.fallbackBinId === 'string' &&
        typeof data.fallbackUri === 'string'
      ) {
        onSaveStorageFallback?.(data.entity, data.fallbackBinId, data.fallbackUri);
      } else if (
        data.type === 'vf-jsonbin-req' &&
        typeof data.reqId === 'string' &&
        (data.action === 'read' || data.action === 'write') &&
        e.source &&
        typeof (e.source as Window).postMessage === 'function'
      ) {
        const replyTarget = e.source as Window;
        const reqId = data.reqId;
        const endpoint =
          data.action === 'read' ? '/api/storage/jsonbin/read' : '/api/storage/jsonbin/write';
        const payload = data.payload && typeof data.payload === 'object' ? data.payload : {};
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'VisualBasicReloaded',
          },
          body: JSON.stringify(payload),
        })
          .then(async (res) => {
            const json = (await res.json().catch(() => ({}))) as {
              ok?: boolean;
              error?: string;
              binId?: string;
              uri?: string;
              records?: unknown[];
            };
            if (!res.ok || !json.ok) {
              replyTarget.postMessage(
                {
                  type: 'vf-jsonbin-res',
                  reqId,
                  ok: false,
                  error: json.error || `Error HTTP ${res.status} en JSONBin.io.`,
                },
                '*',
              );
              return;
            }
            replyTarget.postMessage({type: 'vf-jsonbin-res', reqId, ok: true, data: json}, '*');
          })
          .catch((err: unknown) => {
            replyTarget.postMessage(
              {
                type: 'vf-jsonbin-res',
                reqId,
                ok: false,
                error:
                  err instanceof Error ? err.message : 'No se pudo contactar el proxy de JSONBin.io.',
              },
              '*',
            );
          });
      } else if (
        data.type === 'vf-storage-jscom' &&
        typeof data.entity === 'string' &&
        typeof data.jsComId === 'string' &&
        typeof data.jsComUrl === 'string' &&
        typeof data.jsComKey === 'string'
      ) {
        onSaveStorageJsCom?.(data.entity, data.jsComId, data.jsComUrl, data.jsComKey);
      } else if (
        data.type === 'vf-storage-ftp' &&
        typeof data.entity === 'string' &&
        typeof data.ftpFile === 'string'
      ) {
        onSaveStorageFtp?.(
          data.entity,
          data.ftpFile,
          typeof data.ftpUrl === 'string' ? data.ftpUrl : '',
        );
      } else if (
        data.type === 'vf-ftp-req' &&
        typeof data.reqId === 'string' &&
        (data.action === 'read' || data.action === 'write') &&
        e.source &&
        typeof (e.source as Window).postMessage === 'function'
      ) {
        const replyTarget = e.source as Window;
        const reqId = data.reqId;
        const endpoint =
          data.action === 'read' ? '/api/storage/ftp/read' : '/api/storage/ftp/write';
        const basePayload =
          data.payload && typeof data.payload === 'object'
            ? (data.payload as Record<string, unknown>)
            : {};
        const reqBody = ftpOverride?.host?.trim()
          ? {...basePayload, ftpOverride}
          : basePayload;
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'VisualBasicReloaded',
          },
          body: JSON.stringify(reqBody),
        })
          .then(async (res) => {
            const json = (await res.json().catch(() => ({}))) as {
              ok?: boolean;
              error?: string;
              filename?: string;
              url?: string;
              records?: unknown[];
            };
            if (!res.ok || !json.ok) {
              replyTarget.postMessage(
                {
                  type: 'vf-ftp-res',
                  reqId,
                  ok: false,
                  error: json.error || `Error HTTP ${res.status} en respaldo FTP.`,
                },
                '*',
              );
              return;
            }
            replyTarget.postMessage({type: 'vf-ftp-res', reqId, ok: true, data: json}, '*');
          })
          .catch((err: unknown) => {
            replyTarget.postMessage(
              {
                type: 'vf-ftp-res',
                reqId,
                ok: false,
                error:
                  err instanceof Error ? err.message : 'No se pudo contactar el respaldo FTP.',
              },
              '*',
            );
          });
      } else if (data.type === 'vf-record-saved') {
        setReloadKey((k) => k + 1);
      } else if (data.type === 'vf-close-form' && typeof data.formName === 'string') {
        const lower = data.formName.toLowerCase();
        setFloats((prev) => prev.filter((w) => w.entry.form.name.toLowerCase() !== lower));
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, [
    doc.forms,
    ftpOverride,
    onSaveStorageFallback,
    onSaveStorageFtp,
    onSaveStorageJsCom,
    onSaveStorageUri,
    onSelectForm,
  ]);

  // Drag & resize floating windows inside PreviewPane (mouse, touch, stylus)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      setFloats((prev) =>
        prev.map((w) => {
          if (w.id !== d.id) return w;
          if (d.mode === 'drag') {
            return {
              ...w,
              left: Math.max(0, d.orig.left + dx),
              top: Math.max(0, d.orig.top + dy),
            };
          }
          return {
            ...w,
            width: Math.max(260, d.orig.width + dx),
            height: Math.max(150, d.orig.height + dy),
          };
        }),
      );
    };
    const onUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setDraggingFloat(false);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const startFloatDrag = (e: React.PointerEvent, w: FloatingWinState, mode: 'drag' | 'resize') => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    setFloats((prev) =>
      prev.map((item) =>
        item.id === w.id ? {...item, zIndex: ++zCounterRef.current} : item,
      ),
    );
    dragRef.current = {
      id: w.id,
      mode,
      sx: e.clientX,
      sy: e.clientY,
      orig: {left: w.left, top: w.top, width: w.width, height: w.height},
    };
    setDraggingFloat(true);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#cbd5e1]">
      <div className="h-11 shrink-0 px-4 bg-white border-b border-slate-300 flex items-center justify-between gap-4 overflow-x-auto ide-scroll">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <select
            value={activeEntry.id}
            onChange={(e) => onSelectForm(e.target.value)}
            aria-label="Formulario en vista previa"
            className="px-2 py-1 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded text-slate-900 focus:border-blue-600 outline-none"
          >
            {doc.forms.map((f) => (
              <option key={f.id} value={f.id}>
                {getFormHtmlFilename(f.form.name)}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500 hidden md:inline whitespace-nowrap">
            {activeEntry.form.fullScreen ? 'Pantalla completa' : 'Modo ventana'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded border border-slate-200">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`px-2 py-1 rounded text-xs flex items-center gap-1 whitespace-nowrap transition-colors ${
                device === 'desktop'
                  ? 'bg-white text-slate-900 shadow-xs font-medium'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Escritorio</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('tablet')}
              className={`px-2 py-1 rounded text-xs flex items-center gap-1 whitespace-nowrap transition-colors ${
                device === 'tablet'
                  ? 'bg-white text-slate-900 shadow-xs font-medium'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span>iPad / Tablet</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`px-2 py-1 rounded text-xs flex items-center gap-1 whitespace-nowrap transition-colors ${
                device === 'mobile'
                  ? 'bg-white text-slate-900 shadow-xs font-medium'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Teléfono</span>
            </button>
          </div>

          {device !== 'desktop' && (
            <button
              type="button"
              onClick={() => setLandscape((l) => !l)}
              className="px-2 py-1 text-xs rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 whitespace-nowrap"
            >
              {landscape ? 'Horizontal' : 'Vertical'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Recargar vista previa"
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={areaRef}
        className="flex-1 overflow-auto p-5 flex justify-center items-center relative"
      >
        {frameSize.framed ? (
          <div
            style={{
              width: `${Math.round((frameSize.width + 26) * frameScale)}px`,
              height: `${Math.round((frameSize.height + 52) * frameScale)}px`,
            }}
            className="shrink-0 relative"
          >
            <div
              className="bg-slate-900 p-3 rounded-[26px] shadow-2xl border border-slate-700"
              style={{
                width: `${frameSize.width + 26}px`,
                transform: frameScale < 1 ? `scale(${frameScale})` : 'none',
                transformOrigin: 'top left',
              }}
            >
              <div className="w-16 h-1 bg-slate-700 rounded-full mx-auto mb-2.5" />
              <div
                className="bg-white rounded-[16px] overflow-hidden"
                style={{width: `${frameSize.width}px`, height: `${frameSize.height}px`}}
              >
                <iframe
                  key={`${activeEntry.id}_${reloadKey}_${device}_${landscape}`}
                  title="Vista previa HTML5"
                  srcDoc={html}
                  sandbox="allow-scripts allow-forms allow-same-origin"
                  className="w-full h-full border-0 bg-white"
                />
              </div>
              <div className="mt-2 text-center text-[10px] font-mono text-slate-400">
                {device === 'tablet' ? 'iPad / Tablet' : 'Teléfono'} · {frameSize.width} × {frameSize.height}
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full h-full bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden flex flex-col">
            <iframe
              key={`${activeEntry.id}_${reloadKey}_desktop`}
              title="Vista previa HTML5"
              srcDoc={html}
              sandbox="allow-scripts allow-forms allow-same-origin"
              className="w-full flex-1 border-0 bg-white"
            />
          </div>
        )}

        {/* Draggable, resizable floating child windows opened from a fullScreen form */}
        {floats.map((w) => {
          const childHtml = generateHtml5(doc, w.entry.id, true);
          const isMobilePreview = device === 'mobile';
          const isFull = isMobilePreview || w.maximized;
          return (
            <div
              key={w.id}
              onPointerDown={() =>
                setFloats((prev) =>
                  prev.map((item) =>
                    item.id === w.id ? {...item, zIndex: ++zCounterRef.current} : item,
                  ),
                )
              }
              style={{
                position: 'fixed',
                left: isMobilePreview ? 0 : w.maximized ? 16 : 0,
                top: isMobilePreview ? 0 : w.maximized ? 104 : 0,
                transform: isFull ? 'none' : `translate(${w.left}px, ${w.top}px)`,
                width: isMobilePreview ? '100vw' : w.maximized ? 'calc(100vw - 32px)' : `${w.width}px`,
                height: isMobilePreview
                  ? '100vh'
                  : w.minimized
                    ? '38px'
                    : w.maximized
                      ? 'calc(100vh - 120px)'
                      : `${w.height}px`,
                zIndex: 1000 + w.zIndex,
              }}
              className={`flex flex-col bg-white overflow-hidden ${
                isMobilePreview
                  ? 'border-0 rounded-none shadow-none'
                  : 'border border-slate-500 rounded-lg shadow-2xl'
              }`}
            >
              <div
                onPointerDown={(e) => {
                  if (!isFull) startFloatDrag(e, w, 'drag');
                }}
                style={{
                  backgroundColor: w.entry.form.titleBarColor,
                  color: w.entry.form.titleTextColor,
                }}
                className={`h-[38px] px-3 flex items-center justify-between select-none shrink-0 ${
                  isFull ? 'cursor-default' : 'cursor-move touch-none'
                }`}
              >
                <span className="text-xs font-semibold truncate">{w.entry.form.caption}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {!isMobilePreview && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFloats((prev) =>
                            prev.map((item) =>
                              item.id === w.id ? {...item, minimized: !item.minimized} : item,
                            ),
                          );
                        }}
                        title="Minimizar / Restaurar"
                        className="w-5 h-5 rounded bg-white/15 hover:bg-white/25 flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFloats((prev) =>
                            prev.map((item) =>
                              item.id === w.id
                                ? {...item, minimized: false, maximized: !item.maximized}
                                : item,
                            ),
                          );
                        }}
                        title="Maximizar / Restaurar"
                        className="w-5 h-5 rounded bg-white/15 hover:bg-white/25 flex items-center justify-center"
                      >
                        {w.maximized ? (
                          <Minimize2 className="w-3 h-3" />
                        ) : (
                          <Maximize2 className="w-3 h-3" />
                        )}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFloats((prev) => prev.filter((item) => item.id !== w.id));
                    }}
                    title="Cerrar"
                    className="w-5 h-5 rounded bg-red-600/90 hover:bg-red-500 text-white flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {!w.minimized && (
                <div className="flex-1 min-h-0 relative bg-white">
                  <iframe
                    key={`${w.id}-${w.editPayload?.seq || 0}`}
                    title={w.entry.form.caption}
                    srcDoc={(() => {
                      let out = childHtml.replace(
                        'var VF_EMBEDDED = /[?&]vfEmbed=1/.test(window.location.search);',
                        'var VF_EMBEDDED = true;',
                      );
                      if (w.editPayload) {
                        const safeJson = JSON.stringify({
                          record: w.editPayload.record,
                          index: w.editPayload.index,
                        }).replace(/</g, '\\u003c');
                        out = out.replace(
                          '</head>',
                          `  <script>window.__VF_INITIAL_EDIT__=${safeJson};</script>\n</head>`,
                        );
                      }
                      return out;
                    })()}
                    sandbox="allow-scripts allow-forms allow-same-origin"
                    className="w-full h-full border-0 bg-white"
                  />
                  {draggingFloat && (
                    <div className="absolute inset-0 z-20" aria-hidden="true" />
                  )}
                  {!isFull && (
                    <div
                      onPointerDown={(e) => startFloatDrag(e, w, 'resize')}
                      title="Redimensionar ventana"
                      className="w-4 h-4 absolute right-0 bottom-0 cursor-nwse-resize touch-none z-30"
                      style={{
                        background:
                          'linear-gradient(135deg, transparent 50%, rgba(71,85,105,0.85) 50%)',
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
