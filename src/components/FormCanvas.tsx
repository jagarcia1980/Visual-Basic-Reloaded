import React, {useEffect, useRef, useState} from 'react';
import {Grid3x3, Minus, Plus, Square} from 'lucide-react';
import {ControlItem, ControlType, FormConfig} from '../types/ui';
import {resolveAssetSrc, sanitizeCssDeclarations} from '../utils/htmlExporter';
import {ControlRenderer, canInlineEdit} from './ControlRenderer';

interface FormCanvasProps {
  form: FormConfig;
  controls: ControlItem[];
  assets: Record<string, string>;
  selectedIds: string[];
  activeTool: ControlType | 'select';
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSelect: (ids: string[]) => void;
  onPlaceControl: (type: ControlType, left: number, top: number) => void;
  onMoveControls: (updates: Array<{id: string; left: number; top: number}>, commit: boolean) => void;
  onResizeControl: (
    id: string,
    rect: {left: number; top: number; width: number; height: number},
    commit: boolean,
  ) => void;
  onResizeForm: (width: number, height: number, commit: boolean) => void;
  onUpdateControlText: (id: string, text: string) => void;
  onEditHtmlBlock?: (id: string) => void;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragState {
  mode: 'move' | 'resize' | 'resize-form' | 'marquee';
  startClientX: number;
  startClientY: number;
  handle?: ResizeHandle;
  targetId?: string;
  initialRects?: Record<string, {left: number; top: number; width: number; height: number}>;
  initialForm?: {width: number; height: number};
  marqueeStart?: {x: number; y: number};
}

interface GuideLines {
  v: number | null;
  h: number | null;
}

const HANDLE_CURSORS: Record<ResizeHandle, string> = {
  nw: 'nwse-resize',
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize',
};

const HANDLE_POS: Record<ResizeHandle, React.CSSProperties> = {
  nw: {left: -4, top: -4},
  n: {left: '50%', top: -4, transform: 'translateX(-50%)'},
  ne: {right: -4, top: -4},
  e: {right: -4, top: '50%', transform: 'translateY(-50%)'},
  se: {right: -4, bottom: -4},
  s: {left: '50%', bottom: -4, transform: 'translateX(-50%)'},
  sw: {left: -4, bottom: -4},
  w: {left: -4, top: '50%', transform: 'translateY(-50%)'},
};

export const FormCanvas: React.FC<FormCanvasProps> = ({
  form,
  controls,
  assets,
  selectedIds,
  activeTool,
  zoom,
  onZoomChange,
  onSelect,
  onPlaceControl,
  onMoveControls,
  onResizeControl,
  onResizeForm,
  onUpdateControlText,
  onEditHtmlBlock,
  onToggleGrid,
  onToggleSnap,
}) => {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{x: number; y: number} | null>(null);
  const [marqueeBox, setMarqueeBox] = useState<{x: number; y: number; w: number; h: number} | null>(
    null,
  );
  const [guides, setGuides] = useState<GuideLines>({v: null, h: null});
  const [isDragOver, setIsDragOver] = useState(false);

  const snap = (val: number) =>
    form.snapToGrid ? Math.round(val / form.gridSize) * form.gridSize : Math.round(val);

  const toSurfaceCoords = (clientX: number, clientY: number) => {
    const rect = surfaceRef.current?.getBoundingClientRect();
    if (!rect) return {x: 0, y: 0};
    return {
      x: Math.round((clientX - rect.left) / zoom),
      y: Math.round((clientY - rect.top) / zoom),
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      const dx = (e.clientX - drag.startClientX) / zoom;
      const dy = (e.clientY - drag.startClientY) / zoom;

      if (drag.mode === 'move' && drag.initialRects) {
        const ids = Object.keys(drag.initialRects);
        let nextGuides: GuideLines = {v: null, h: null};

        if (ids.length === 1) {
          const orig = drag.initialRects[ids[0]];
          let candLeft = orig.left + dx;
          let candTop = orig.top + dy;

          // Center smart guide snap within 5px
          const centerX = form.width / 2;
          const centerY = form.height / 2;
          if (Math.abs(candLeft + orig.width / 2 - centerX) <= 5) {
            candLeft = Math.round(centerX - orig.width / 2);
            nextGuides.v = centerX;
          } else {
            candLeft = snap(candLeft);
          }
          if (Math.abs(candTop + orig.height / 2 - centerY) <= 5) {
            candTop = Math.round(centerY - orig.height / 2);
            nextGuides.h = centerY;
          } else {
            candTop = snap(candTop);
          }

          // Align with other controls
          for (const other of controls) {
            if (ids.includes(other.id) || !other.visible) continue;
            if (nextGuides.v === null && Math.abs(candLeft - other.left) <= 4) {
              candLeft = other.left;
              nextGuides.v = other.left;
            }
            if (nextGuides.h === null && Math.abs(candTop - other.top) <= 4) {
              candTop = other.top;
              nextGuides.h = other.top;
            }
          }

          setGuides(nextGuides);
          onMoveControls([{id: ids[0], left: candLeft, top: candTop}], false);
        } else {
          setGuides({v: null, h: null});
          const updates = ids.map((id) => {
            const orig = drag.initialRects![id];
            return {
              id,
              left: snap(orig.left + dx),
              top: snap(orig.top + dy),
            };
          });
          onMoveControls(updates, false);
        }
      } else if (drag.mode === 'resize' && drag.targetId && drag.handle && drag.initialRects) {
        const orig = drag.initialRects[drag.targetId];
        if (!orig) return;
        let {left, top, width, height} = orig;
        const h = drag.handle;

        if (h.includes('e')) width = Math.max(16, snap(orig.width + dx));
        if (h.includes('s')) height = Math.max(10, snap(orig.height + dy));
        if (h.includes('w')) {
          const newLeft = snap(orig.left + dx);
          const diff = orig.left - newLeft;
          if (orig.width + diff >= 16) {
            left = newLeft;
            width = orig.width + diff;
          }
        }
        if (h.includes('n')) {
          const newTop = snap(orig.top + dy);
          const diff = orig.top - newTop;
          if (orig.height + diff >= 10) {
            top = newTop;
            height = orig.height + diff;
          }
        }
        onResizeControl(drag.targetId, {left, top, width, height}, false);
      } else if (drag.mode === 'resize-form' && drag.initialForm) {
        let w = drag.initialForm.width;
        let h = drag.initialForm.height;
        if (drag.handle?.includes('e')) {
          w = Math.max(260, Math.min(1600, snap(drag.initialForm.width + dx)));
        }
        if (drag.handle?.includes('s')) {
          h = Math.max(200, Math.min(1400, snap(drag.initialForm.height + dy)));
        }
        onResizeForm(w, h, false);
      } else if (drag.mode === 'marquee' && drag.marqueeStart) {
        const curr = toSurfaceCoords(e.clientX, e.clientY);
        const x = Math.min(drag.marqueeStart.x, curr.x);
        const y = Math.min(drag.marqueeStart.y, curr.y);
        const w = Math.abs(curr.x - drag.marqueeStart.x);
        const h = Math.abs(curr.y - drag.marqueeStart.y);
        setMarqueeBox({x, y, w, h});
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      setGuides({v: null, h: null});

      if (drag.mode === 'move' && drag.initialRects) {
        const dx = (e.clientX - drag.startClientX) / zoom;
        const dy = (e.clientY - drag.startClientY) / zoom;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          onMoveControls([], true);
        }
      } else if (drag.mode === 'resize' && drag.targetId) {
        onResizeControl(drag.targetId, {left: 0, top: 0, width: 0, height: 0}, true);
      } else if (drag.mode === 'resize-form') {
        onResizeForm(form.width, form.height, true);
      } else if (drag.mode === 'marquee' && drag.marqueeStart) {
        const curr = toSurfaceCoords(e.clientX, e.clientY);
        const x = Math.min(drag.marqueeStart.x, curr.x);
        const y = Math.min(drag.marqueeStart.y, curr.y);
        const w = Math.abs(curr.x - drag.marqueeStart.x);
        const h = Math.abs(curr.y - drag.marqueeStart.y);
        setMarqueeBox(null);
        if (w > 6 || h > 6) {
          const hit = controls
            .filter(
              (c) =>
                c.visible &&
                c.left < x + w &&
                c.left + c.width > x &&
                c.top < y + h &&
                c.top + c.height > y,
            )
            .map((c) => c.id);
          onSelect(hit);
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [controls, form.gridSize, form.height, form.snapToGrid, form.width, onMoveControls, onResizeControl, onResizeForm, onSelect, zoom]);

  const handleSurfaceMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setEditingId(null);

    const coords = toSurfaceCoords(e.clientX, e.clientY);
    if (activeTool !== 'select') {
      onPlaceControl(activeTool, snap(coords.x), snap(coords.y));
      return;
    }

    onSelect([]);
    dragRef.current = {
      mode: 'marquee',
      startClientX: e.clientX,
      startClientY: e.clientY,
      marqueeStart: coords,
    };
  };

  const handleControlMouseDown = (e: React.MouseEvent, ctl: ControlItem) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    if (editingId && editingId !== ctl.id) setEditingId(null);
    if (activeTool !== 'select') {
      const coords = toSurfaceCoords(e.clientX, e.clientY);
      onPlaceControl(activeTool, snap(coords.x), snap(coords.y));
      return;
    }

    let nextSelected: string[];
    if (e.shiftKey) {
      nextSelected = selectedIds.includes(ctl.id)
        ? selectedIds.filter((id) => id !== ctl.id)
        : [...selectedIds, ctl.id];
      onSelect(nextSelected);
    } else if (!selectedIds.includes(ctl.id)) {
      nextSelected = [ctl.id];
      onSelect(nextSelected);
    } else {
      nextSelected = selectedIds;
    }

    if (ctl.locked) return;

    const initialRects: Record<string, {left: number; top: number; width: number; height: number}> =
      {};
    controls.forEach((c) => {
      if (nextSelected.includes(c.id) && !c.locked) {
        initialRects[c.id] = {left: c.left, top: c.top, width: c.width, height: c.height};
      }
    });

    dragRef.current = {
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialRects,
    };
  };

  const handleResizeMouseDown = (
    e: React.MouseEvent,
    ctl: ControlItem,
    handle: ResizeHandle,
  ) => {
    e.stopPropagation();
    if (ctl.locked) return;
    dragRef.current = {
      mode: 'resize',
      handle,
      targetId: ctl.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialRects: {
        [ctl.id]: {left: ctl.left, top: ctl.top, width: ctl.width, height: ctl.height},
      },
    };
  };

  const handleFormResizeDown = (e: React.MouseEvent, handle: 'e' | 's' | 'se') => {
    e.stopPropagation();
    dragRef.current = {
      mode: 'resize-form',
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialForm: {width: form.width, height: form.height},
    };
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const type = e.dataTransfer.getData('application/x-vf-control') as ControlType;
    if (!type) return;
    const coords = toSurfaceCoords(e.clientX, e.clientY);
    onPlaceControl(type, snap(Math.max(0, coords.x - 40)), snap(Math.max(0, coords.y - 16)));
  };

  const sortedControls = [...controls].sort((a, b) => a.zIndex - b.zIndex);
  const singleSelected =
    selectedIds.length === 1 ? controls.find((c) => c.id === selectedIds[0]) : undefined;

  const gridBgStyle: React.CSSProperties = form.showGrid
    ? {
        backgroundImage: 'radial-gradient(circle, rgba(15, 23, 42, 0.36) 1px, transparent 1px)',
        backgroundSize: `${form.gridSize}px ${form.gridSize}px`,
        backgroundPosition: '0 0',
      }
    : {};

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#d8dee7]">
      {/* MDI Canvas Scroll Area */}
      <div
        className="flex-1 overflow-auto ide-scroll p-8 flex items-start justify-center"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) {
            onSelect([]);
            setEditingId(null);
          }
        }}
      >
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            transition: 'transform 0.12s ease',
          }}
        >
          {/* Simulated Visual Basic 6 Form Window */}
          <div
            className="relative shadow-[0_14px_38px_rgba(15,23,42,0.18)]"
            style={{
              width: `${form.width}px`,
              border: `1px solid ${form.borderColor}`,
              borderRadius: `${form.borderRadius}px`,
              backgroundColor: form.backColor,
            }}
          >
            {/* Optional Header for PantallaCompleta forms */}
            {form.fullScreen && form.showHeader && (
              <div
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onSelect([]);
                  setEditingId(null);
                }}
                className="px-6 py-3 flex items-center gap-3.5 select-none"
                style={{
                  minHeight: `${form.headerHeight}px`,
                  backgroundColor: form.headerBgColor,
                  color: form.headerTextColor,
                  borderTopLeftRadius: `${Math.max(0, form.borderRadius - 1)}px`,
                  borderTopRightRadius: `${Math.max(0, form.borderRadius - 1)}px`,
                }}
              >
                {resolveAssetSrc(form.headerImage, assets, true) && (
                  <img
                    src={resolveAssetSrc(form.headerImage, assets, true)}
                    alt={form.headerTitle || form.caption}
                    referrerPolicy="no-referrer"
                    style={{
                      height: `${Math.max(28, form.headerHeight - 24)}px`,
                      maxWidth: '160px',
                      objectFit: 'contain',
                      borderRadius: '4px',
                    }}
                    className="shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[18px] font-bold leading-tight truncate">
                    {form.headerTitle || form.caption}
                  </div>
                  {form.headerSubtitle && (
                    <div className="text-[12px] opacity-80 truncate mt-0.5">
                      {form.headerSubtitle}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Title bar */}
            {!form.fullScreen && form.showTitleBar && (
              <div
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onSelect([]);
                  setEditingId(null);
                }}
                className="h-9 px-3 flex items-center justify-between select-none cursor-default"
                style={{
                  backgroundColor: form.titleBarColor,
                  color: form.titleTextColor,
                  borderTopLeftRadius: `${Math.max(0, form.borderRadius - 1)}px`,
                  borderTopRightRadius: `${Math.max(0, form.borderRadius - 1)}px`,
                }}
              >
                <div className="flex items-center gap-2 text-[13px] font-semibold truncate">
                  <i className="fa-solid fa-window-maximize opacity-90 text-xs" aria-hidden="true" />
                  <span className="truncate">{form.caption}</span>
                </div>
                {form.showWindowButtons && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-5 h-5 rounded-[3px] bg-white/15 flex items-center justify-center text-[10px]">
                      <Minus className="w-3 h-3" />
                    </span>
                    <span className="w-5 h-5 rounded-[3px] bg-white/15 flex items-center justify-center text-[10px]">
                      <Square className="w-2.5 h-2.5" />
                    </span>
                    <span className="w-5 h-5 rounded-[3px] bg-white/25 flex items-center justify-center text-[10px]">
                      <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Dotted Snap-Grid Form Surface */}
            <div
              ref={surfaceRef}
              onMouseDown={handleSurfaceMouseDown}
              onMouseMove={(e) => setCursorCoords(toSurfaceCoords(e.clientX, e.clientY))}
              onMouseLeave={() => setCursorCoords(null)}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className={`relative overflow-hidden ${
                activeTool !== 'select' ? 'cursor-crosshair' : 'cursor-default'
              } ${isDragOver ? 'ring-2 ring-inset ring-blue-500' : ''}`}
              style={{
                width: `${form.width}px`,
                height: `${form.height}px`,
                backgroundColor: form.backColor,
                borderBottomLeftRadius: form.showStatusBar ? 0 : `${Math.max(0, form.borderRadius - 1)}px`,
                borderBottomRightRadius: form.showStatusBar ? 0 : `${Math.max(0, form.borderRadius - 1)}px`,
                ...gridBgStyle,
              }}
            >
              {/* Smart alignment guides */}
              {guides.v !== null && (
                <div
                  className="absolute top-0 bottom-0 w-px bg-blue-600/80 pointer-events-none z-[9998]"
                  style={{left: `${guides.v}px`}}
                />
              )}
              {guides.h !== null && (
                <div
                  className="absolute left-0 right-0 h-px bg-blue-600/80 pointer-events-none z-[9998]"
                  style={{top: `${guides.h}px`}}
                />
              )}

              {sortedControls.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-400">
                  <p className="text-sm font-medium text-slate-500">Formulario vacío</p>
                  <p className="text-xs mt-1">
                    Arrastra controles desde la izquierda o haz clic en un componente y pulsa aquí.
                  </p>
                </div>
              )}

              {controls.some(
                (c) =>
                  c.customCss?.trim() ||
                  c.customHoverCss?.trim() ||
                  c.listUlCss?.trim() ||
                  c.listOlCss?.trim() ||
                  c.tableHeaderCss?.trim() ||
                  c.tableOddRowCss?.trim() ||
                  c.tableEvenRowCss?.trim(),
              ) && (
                <style>
                  {controls
                    .map((c) => {
                      const safeKey = c.id.replace(/[^a-zA-Z0-9_-]/g, '');
                      const rules: string[] = [];
                      const normalCss = sanitizeCssDeclarations(c.customCss, true);
                      const hoverCss = sanitizeCssDeclarations(c.customHoverCss, true);
                      if (normalCss) {
                        rules.push(`[data-vf-canvas-ctl="${safeKey}"] > * { ${normalCss} }`);
                      }
                      if (hoverCss) {
                        rules.push(`[data-vf-canvas-ctl="${safeKey}"]:hover > * { ${hoverCss} }`);
                      }
                      if (c.type === 'ListBox') {
                        const ulCss = sanitizeCssDeclarations(c.listUlCss, true);
                        const olCss = sanitizeCssDeclarations(c.listOlCss, true);
                        if (ulCss) {
                          rules.push(`[data-vf-canvas-ctl="${safeKey}"] ul { ${ulCss} }`);
                        }
                        if (olCss) {
                          rules.push(`[data-vf-canvas-ctl="${safeKey}"] ol { ${olCss} }`);
                        }
                      }
                      if (c.type === 'SimpleTable') {
                        const thCss = sanitizeCssDeclarations(c.tableHeaderCss, true);
                        const oddCss = sanitizeCssDeclarations(c.tableOddRowCss, true);
                        const evenCss = sanitizeCssDeclarations(c.tableEvenRowCss, true);
                        if (thCss) {
                          rules.push(`[data-vf-canvas-ctl="${safeKey}"] th { ${thCss} }`);
                        }
                        if (oddCss) {
                          rules.push(
                            `[data-vf-canvas-ctl="${safeKey}"] tbody tr:nth-child(odd) > td { ${oddCss} }`,
                          );
                        }
                        if (evenCss) {
                          rules.push(
                            `[data-vf-canvas-ctl="${safeKey}"] tbody tr:nth-child(even) > td { ${evenCss} }`,
                          );
                        }
                      }
                      return rules.join('\n');
                    })
                    .filter(Boolean)
                    .join('\n')}
                </style>
              )}

              {sortedControls.map((ctl) => {
                const isSelected = selectedIds.includes(ctl.id);
                const isEditing = editingId === ctl.id;

                return (
                  <div
                    key={ctl.id}
                    onMouseDown={(e) => handleControlMouseDown(e, ctl)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (ctl.locked) return;
                      if (ctl.type === 'HtmlBlock') {
                        onEditHtmlBlock?.(ctl.id);
                      } else if (canInlineEdit(ctl.type)) {
                        setEditingId(ctl.id);
                      }
                    }}
                    style={{
                      position: 'absolute',
                      left: `${ctl.left}px`,
                      top: `${ctl.top}px`,
                      width: `${ctl.width}px`,
                      height: `${ctl.height}px`,
                      zIndex: ctl.zIndex,
                      opacity: ctl.visible ? ctl.opacity : 0.35,
                      cursor: ctl.locked
                        ? 'not-allowed'
                        : activeTool !== 'select'
                          ? 'crosshair'
                          : isEditing
                            ? 'text'
                            : 'move',
                    }}
                    className={`group ${
                      isSelected
                        ? 'outline outline-1 outline-dashed outline-blue-700'
                        : 'hover:outline hover:outline-1 hover:outline-blue-400/70'
                    }`}
                  >
                    <div
                      data-vf-canvas-ctl={ctl.id.replace(/[^a-zA-Z0-9_-]/g, '')}
                      className="w-full h-full"
                    >
                      <ControlRenderer
                        control={ctl}
                        assets={assets}
                        isEditingText={isEditing}
                        onCommitText={(txt) => {
                          onUpdateControlText(ctl.id, txt);
                          setEditingId(null);
                        }}
                        onCancelEdit={() => setEditingId(null)}
                      />
                    </div>

                    {/* VB6-style 8 grab handles */}
                    {isSelected && !isEditing && !ctl.locked && (
                      <>
                        {(['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as ResizeHandle[]).map(
                          (handle) => (
                            <div
                              key={handle}
                              onMouseDown={(e) => handleResizeMouseDown(e, ctl, handle)}
                              style={{
                                ...HANDLE_POS[handle],
                                cursor: HANDLE_CURSORS[handle],
                              }}
                              className="w-[7px] h-[7px] bg-blue-700 border border-white absolute z-50"
                            />
                          ),
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              {/* Marquee drag selection box */}
              {marqueeBox && (
                <div
                  className="absolute border border-blue-600 bg-blue-500/10 pointer-events-none z-[9999]"
                  style={{
                    left: `${marqueeBox.x}px`,
                    top: `${marqueeBox.y}px`,
                    width: `${marqueeBox.w}px`,
                    height: `${marqueeBox.h}px`,
                  }}
                />
              )}
            </div>

            {/* Optional status bar inside the simulated form */}
            {form.showStatusBar && (
              <div
                className="min-h-7 px-3 py-1 flex items-center text-[11px] text-slate-600 bg-slate-100 border-t border-slate-300 select-none"
                style={{
                  borderBottomLeftRadius: `${Math.max(0, form.borderRadius - 1)}px`,
                  borderBottomRightRadius: `${Math.max(0, form.borderRadius - 1)}px`,
                }}
              >
                {form.statusBarText}
              </div>
            )}

            {/* VB6 Form resize handles on right, bottom, corner */}
            <div
              onMouseDown={(e) => handleFormResizeDown(e, 'e')}
              title="Redimensionar ancho del formulario"
              className="absolute top-1/2 -right-2 -translate-y-1/2 w-2 h-10 bg-slate-800 hover:bg-blue-700 rounded-sm cursor-ew-resize"
            />
            <div
              onMouseDown={(e) => handleFormResizeDown(e, 's')}
              title="Redimensionar alto del formulario"
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-10 h-2 bg-slate-800 hover:bg-blue-700 rounded-sm cursor-ns-resize"
            />
            <div
              onMouseDown={(e) => handleFormResizeDown(e, 'se')}
              title="Redimensionar formulario"
              className="absolute -right-2 -bottom-2 w-3 h-3 bg-slate-800 hover:bg-blue-700 border border-white cursor-nwse-resize"
            />
          </div>
        </div>
      </div>

      {/* Bottom compact canvas bar — strictly real geometry & view controls */}
      <div className="h-8 shrink-0 bg-white border-t border-slate-300 px-3 flex items-center justify-between gap-4 text-[11px] text-slate-600 select-none">
        <div className="flex items-center gap-3 min-w-0 truncate">
          <span className="font-medium text-slate-800 whitespace-nowrap">{form.name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums whitespace-nowrap">
            {form.width} × {form.height} px
          </span>
          {form.fullScreen && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-blue-800 whitespace-nowrap">Pantalla completa</span>
            </>
          )}
          {singleSelected ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-blue-800 whitespace-nowrap">
                {singleSelected.name} ({singleSelected.left}, {singleSelected.top}) {singleSelected.width} × {singleSelected.height}
              </span>
            </>
          ) : selectedIds.length > 1 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-blue-800 whitespace-nowrap">
                {selectedIds.length} seleccionados
              </span>
            </>
          ) : cursorCoords ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {cursorCoords.x}, {cursorCoords.y}
              </span>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleGrid}
            className={`px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap transition-colors ${
              form.showGrid
                ? 'bg-slate-100 text-slate-900 font-medium'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Grid3x3 className="w-3 h-3" />
            <span>Cuadrícula</span>
          </button>
          <button
            type="button"
            onClick={onToggleSnap}
            className={`px-2 py-0.5 rounded whitespace-nowrap transition-colors ${
              form.snapToGrid
                ? 'bg-blue-50 text-blue-800 font-medium'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            Ajustar ({form.gridSize}px)
          </button>
          <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(0.5, Number((zoom - 0.1).toFixed(2))))}
              aria-label="Alejar"
              className="p-0.5 rounded hover:bg-slate-100 text-slate-600"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="font-mono tabular-nums w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(1.5, Number((zoom + 0.1).toFixed(2))))}
              aria-label="Acercar"
              className="p-0.5 rounded hover:bg-slate-100 text-slate-600"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
