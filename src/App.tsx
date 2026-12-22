import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {CodePane} from './components/CodePane';
import {FormCanvas} from './components/FormCanvas';
import {HtmlBlockEditorModal} from './components/HtmlBlockEditorModal';
import {HtmlSplitPane} from './components/HtmlSplitPane';
import {PreviewPane} from './components/PreviewPane';
import {PropertiesPanel} from './components/PropertiesPanel';
import {FtpSessionOverride, PublishModal} from './components/PublishModal';
import {TemplatesModal, TemplatesModalMode} from './components/TemplatesModal';
import {ToastStack} from './components/Toast';
import {Toolbox} from './components/Toolbox';
import {Toolbar} from './components/Toolbar';
import {TutorialPane} from './components/TutorialPane';
import {
  VARIANT_COLORS,
  createDefaultControl,
  generateControlName,
  generateFormName,
} from './data/controlsCatalog';
import {
  TEMPLATES,
  TemplatePreset,
  createBlankFormEntry,
  createBlankFullScreenFormEntry,
  generateDefaultProjectName,
} from './data/templates';
import {
  ControlItem,
  ControlType,
  FormConfig,
  FormEntry,
  IdeViewMode,
  LibraryConfig,
  StorageConfig,
  ToastMessage,
  UiDocument,
  VariantStyle,
} from './types/ui';
import {getFormHtmlFilename} from './utils/entityInference';
import {
  downloadTextFile,
  generateHtml5,
  generateHtml5ForForm,
  parseUiDocument,
  serializeUiDocument,
} from './utils/htmlExporter';
import {exportProjectZip} from './utils/zipExporter';

const STORAGE_KEY = 'visualform_workspace_v3';

function loadInitialDoc(): UiDocument {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const result = parseUiDocument(saved);
      if (result.ok) {
        if (
          result.doc.projectName === 'MiAplicacion' ||
          result.doc.projectName === 'NuevoProyecto'
        ) {
          return {...result.doc, projectName: generateDefaultProjectName()};
        }
        return result.doc;
      }
    }
  } catch {
    // ignore storage errors
  }
  return TEMPLATES[0].create();
}

function getActiveEntry(doc: UiDocument): FormEntry {
  return doc.forms.find((f) => f.id === doc.activeFormId) || doc.forms[0];
}

function updateActiveEntry(
  doc: UiDocument,
  updater: (entry: FormEntry) => FormEntry,
): UiDocument {
  const activeId = getActiveEntry(doc).id;
  return {
    ...doc,
    forms: doc.forms.map((entry) => (entry.id === activeId ? updater(entry) : entry)),
  };
}

export default function App() {
  const [doc, setDoc] = useState<UiDocument>(loadInitialDoc);
  const [history, setHistory] = useState<UiDocument[]>([]);
  const [future, setFuture] = useState<UiDocument[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<ControlType | 'select'>('select');
  const [viewMode, setViewMode] = useState<IdeViewMode>('design');
  const [zoom, setZoom] = useState<number>(1);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [templatesMode, setTemplatesMode] = useState<TemplatesModalMode>('add-form');
  const [publishOpen, setPublishOpen] = useState(false);
  const [ftpOverride, setFtpOverride] = useState<FtpSessionOverride | null>(null);
  const [editingHtmlBlockId, setEditingHtmlBlockId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const clipboardRef = useRef<ControlItem[]>([]);
  const docSnapshotRef = useRef<UiDocument | null>(null);
  const docRef = useRef<UiDocument>(doc);
  docRef.current = doc;

  const activeEntry = useMemo(() => getActiveEntry(doc), [doc]);

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, {id, type, message}]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serializeUiDocument(doc));
    } catch {
      // ignore quota errors
    }
  }, [doc]);

  const commitDoc = useCallback((updater: (prev: UiDocument) => UiDocument) => {
    setDoc((prev) => {
      const next = updater(prev);
      setHistory((h) => [...h.slice(-49), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [docRef.current, ...f.slice(0, 49)]);
      setDoc(previous);
      setSelectedIds([]);
      return h.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setHistory((h) => [...h.slice(-49), docRef.current]);
      setDoc(next);
      setSelectedIds([]);
      return f.slice(1);
    });
  }, []);

  // Multi-form management
  const handleSelectForm = useCallback((formId: string) => {
    setDoc((prev) => ({...prev, activeFormId: formId}));
    setSelectedIds([]);
  }, []);

  const handleAddForm = useCallback(() => {
    setTemplatesMode('add-form');
    setTemplatesOpen(true);
  }, []);

  const handleNewProject = useCallback(() => {
    const freshDoc = TEMPLATES[0].create();
    commitDoc(() => freshDoc);
    setSelectedIds([]);
    setActiveTool('select');
    setViewMode('design');
    pushToast('success', `Nuevo proyecto «${freshDoc.projectName}» creado.`);
  }, [commitDoc, pushToast]);

  const handleLoadTutorialExample = useCallback(
    (openPreview = false) => {
      const preset = TEMPLATES.find((t) => t.id === 'contador-jquery');
      if (!preset) return;
      const exampleDoc = preset.create();
      commitDoc(() => exampleDoc);
      setSelectedIds([]);
      setActiveTool('select');
      setViewMode(openPreview ? 'preview' : 'design');
      pushToast(
        'success',
        `Ejemplo «${preset.title}» cargado como proyecto nuevo.`,
      );
    },
    [commitDoc, pushToast],
  );

  const handleCreateBlankWindow = useCallback(() => {
    commitDoc((prev) => {
      const name = generateFormName(prev.forms.map((f) => f.form.name));
      const entry = createBlankFormEntry(name, name);
      setSelectedIds([]);
      return {
        ...prev,
        activeFormId: entry.id,
        forms: [...prev.forms, entry],
      };
    });
    setViewMode('design');
    pushToast('success', 'Nuevo formulario (ventana) añadido al proyecto.');
  }, [commitDoc, pushToast]);

  const handleCreateBlankFullScreen = useCallback(() => {
    commitDoc((prev) => {
      const name = generateFormName(prev.forms.map((f) => f.form.name));
      const entry = createBlankFullScreenFormEntry(name, name);
      setSelectedIds([]);
      return {
        ...prev,
        activeFormId: entry.id,
        forms: [...prev.forms, entry],
      };
    });
    setViewMode('design');
    pushToast('success', 'Nueva página a pantalla completa añadida al proyecto.');
  }, [commitDoc, pushToast]);

  const handleDuplicateForm = useCallback(
    (formId: string) => {
      commitDoc((prev) => {
        const src = prev.forms.find((f) => f.id === formId);
        if (!src) return prev;
        const name = generateFormName(prev.forms.map((f) => f.form.name));
        const copy: FormEntry = {
          id: `frm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          form: {...src.form, name, caption: `${src.form.caption} (copia)`},
          controls: src.controls.map((c, i) => ({
            ...c,
            id: `ctl_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          })),
        };
        setSelectedIds([]);
        return {
          ...prev,
          activeFormId: copy.id,
          forms: [...prev.forms, copy],
        };
      });
    },
    [commitDoc],
  );

  const handleDeleteForm = useCallback(
    (formId: string) => {
      commitDoc((prev) => {
        if (prev.forms.length <= 1) return prev;
        const nextForms = prev.forms.filter((f) => f.id !== formId);
        const nextActive =
          prev.activeFormId === formId ? nextForms[0].id : prev.activeFormId;
        setSelectedIds([]);
        return {...prev, forms: nextForms, activeFormId: nextActive};
      });
    },
    [commitDoc],
  );

  const handlePlaceControl = useCallback(
    (type: ControlType, left: number, top: number) => {
      commitDoc((prev) =>
        updateActiveEntry(prev, (entry) => {
          const ctl = createDefaultControl(
            type,
            left,
            top,
            entry.controls,
            entry.form.fontFamily,
          );
          setSelectedIds([ctl.id]);
          return {...entry, controls: [...entry.controls, ctl]};
        }),
      );
      setActiveTool('select');
    },
    [commitDoc],
  );

  const handleQuickAdd = useCallback(
    (type: ControlType) => {
      const entry = getActiveEntry(docRef.current);
      const offset = (entry.controls.length % 6) * 20;
      handlePlaceControl(type, 30 + offset, 30 + offset);
    },
    [handlePlaceControl],
  );

  const handleMoveControls = useCallback(
    (updates: Array<{id: string; left: number; top: number}>, commit: boolean) => {
      if (commit) {
        if (docSnapshotRef.current) {
          const snap = docSnapshotRef.current;
          docSnapshotRef.current = null;
          setHistory((h) => [...h.slice(-49), snap]);
          setFuture([]);
        }
        return;
      }
      if (!docSnapshotRef.current) {
        docSnapshotRef.current = docRef.current;
      }
      const map = new Map(updates.map((u) => [u.id, u]));
      setDoc((prev) =>
        updateActiveEntry(prev, (entry) => ({
          ...entry,
          controls: entry.controls.map((c) => {
            const u = map.get(c.id);
            return u ? {...c, left: u.left, top: u.top} : c;
          }),
        })),
      );
    },
    [],
  );

  const handleResizeControl = useCallback(
    (
      id: string,
      rect: {left: number; top: number; width: number; height: number},
      commit: boolean,
    ) => {
      if (commit) {
        if (docSnapshotRef.current) {
          const snap = docSnapshotRef.current;
          docSnapshotRef.current = null;
          setHistory((h) => [...h.slice(-49), snap]);
          setFuture([]);
        }
        return;
      }
      if (!docSnapshotRef.current) {
        docSnapshotRef.current = docRef.current;
      }
      setDoc((prev) =>
        updateActiveEntry(prev, (entry) => ({
          ...entry,
          controls: entry.controls.map((c) => (c.id === id ? {...c, ...rect} : c)),
        })),
      );
    },
    [],
  );

  const handleResizeForm = useCallback((width: number, height: number, commit: boolean) => {
    if (commit) {
      if (docSnapshotRef.current) {
        const snap = docSnapshotRef.current;
        docSnapshotRef.current = null;
        setHistory((h) => [...h.slice(-49), snap]);
        setFuture([]);
      }
      return;
    }
    if (!docSnapshotRef.current) {
      docSnapshotRef.current = docRef.current;
    }
    setDoc((prev) =>
      updateActiveEntry(prev, (entry) => ({
        ...entry,
        form: {...entry.form, width, height},
      })),
    );
  }, []);

  const handleUpdateForm = useCallback(
    (patch: Partial<FormConfig>) => {
      commitDoc((prev) =>
        updateActiveEntry(prev, (entry) => ({
          ...entry,
          form: {...entry.form, ...patch},
        })),
      );
    },
    [commitDoc],
  );

  const handleUpdateLibraries = useCallback(
    (patch: Partial<LibraryConfig>) => {
      commitDoc((prev) => ({...prev, libraries: {...prev.libraries, ...patch}}));
    },
    [commitDoc],
  );

  const handleUpdateStorage = useCallback(
    (patch: Partial<StorageConfig>) => {
      commitDoc((prev) => ({...prev, storage: {...prev.storage, ...patch}}));
    },
    [commitDoc],
  );

  const handleAddAsset = useCallback(
    (filename: string, dataUrl: string) => {
      commitDoc((prev) => ({
        ...prev,
        assets: {...(prev.assets || {}), [filename]: dataUrl},
      }));
      pushToast('success', `Imagen «${filename}» añadida al proyecto y al ZIP de exportación.`);
    },
    [commitDoc, pushToast],
  );

  const handleSaveStorageUri = useCallback((entity: string, uri: string) => {
    setDoc((prev) => {
      if (prev.storage.collections[entity]?.uri === uri) return prev;
      const parts = uri.split('/').filter(Boolean);
      const existing = prev.storage.collections[entity];
      return {
        ...prev,
        storage: {
          ...prev.storage,
          collections: {
            ...prev.storage.collections,
            [entity]: {
              ...existing,
              uri,
              userId: parts.length >= 2 ? parts[parts.length - 2] : undefined,
              itemId: parts.length >= 1 ? parts[parts.length - 1] : undefined,
              lastProvider: 'jsonstorage',
              updatedAt: new Date().toISOString(),
            },
          },
        },
      };
    });
  }, []);

  const handleSaveStorageFallback = useCallback(
    (entity: string, fallbackBinId: string, fallbackUri: string) => {
      setDoc((prev) => {
        const existing = prev.storage.collections[entity];
        if (
          existing?.fallbackBinId === fallbackBinId &&
          existing?.fallbackUri === fallbackUri &&
          existing?.lastProvider === 'jsonbin'
        ) {
          return prev;
        }
        return {
          ...prev,
          storage: {
            ...prev.storage,
            collections: {
              ...prev.storage.collections,
              [entity]: {
                ...existing,
                uri: existing?.uri || '',
                fallbackBinId,
                fallbackUri,
                lastProvider: 'jsonbin',
                updatedAt: new Date().toISOString(),
              },
            },
          },
        };
      });
    },
    [],
  );

  const handleSaveStorageJsCom = useCallback(
    (entity: string, jsComId: string, jsComUrl: string, jsComKey: string) => {
      setDoc((prev) => {
        const existing = prev.storage.collections[entity];
        if (
          existing?.jsComId === jsComId &&
          existing?.jsComUrl === jsComUrl &&
          existing?.jsComKey === jsComKey &&
          existing?.lastProvider === 'jsonstorage_com'
        ) {
          return prev;
        }
        return {
          ...prev,
          storage: {
            ...prev.storage,
            collections: {
              ...prev.storage.collections,
              [entity]: {
                ...existing,
                uri: existing?.uri || '',
                jsComId,
                jsComUrl,
                jsComKey,
                lastProvider: 'jsonstorage_com',
                updatedAt: new Date().toISOString(),
              },
            },
          },
        };
      });
    },
    [],
  );

  const handleSaveStorageFtp = useCallback(
    (entity: string, ftpFile: string, ftpUrl: string) => {
      setDoc((prev) => {
        const existing = prev.storage.collections[entity];
        if (
          existing?.ftpFile === ftpFile &&
          existing?.ftpUrl === ftpUrl &&
          existing?.lastProvider === 'ftp'
        ) {
          return prev;
        }
        return {
          ...prev,
          storage: {
            ...prev.storage,
            collections: {
              ...prev.storage.collections,
              [entity]: {
                ...existing,
                uri: existing?.uri || '',
                ftpFile,
                ftpUrl: ftpUrl || undefined,
                lastProvider: 'ftp',
                updatedAt: new Date().toISOString(),
              },
            },
          },
        };
      });
    },
    [],
  );

  const handleUpdateControl = useCallback(
    (id: string, patch: Partial<ControlItem>) => {
      commitDoc((prev) =>
        updateActiveEntry(prev, (entry) => ({
          ...entry,
          controls: entry.controls.map((c) => (c.id === id ? {...c, ...patch} : c)),
        })),
      );
    },
    [commitDoc],
  );

  const handleApplyVariantColors = useCallback(
    (id: string, variant: VariantStyle) => {
      const palette = VARIANT_COLORS[variant];
      handleUpdateControl(id, {
        variant,
        backColor: palette.bg,
        foreColor: palette.text,
        borderColor: palette.border,
      });
    },
    [handleUpdateControl],
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    commitDoc((prev) =>
      updateActiveEntry(prev, (entry) => ({
        ...entry,
        controls: entry.controls.filter((c) => !selectedIds.includes(c.id)),
      })),
    );
    setSelectedIds([]);
  }, [commitDoc, selectedIds]);

  const handleDeleteSingle = useCallback(
    (id: string) => {
      commitDoc((prev) =>
        updateActiveEntry(prev, (entry) => ({
          ...entry,
          controls: entry.controls.filter((c) => c.id !== id),
        })),
      );
      setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    },
    [commitDoc],
  );

  const handleDuplicate = useCallback(() => {
    if (selectedIds.length === 0) return;
    const curEntry = getActiveEntry(docRef.current);
    const maxZ = curEntry.controls.reduce((m, c) => Math.max(m, c.zIndex), 0);
    const running = [...curEntry.controls];
    const added: ControlItem[] = [];
    selectedIds.forEach((id, i) => {
      const src = curEntry.controls.find((c) => c.id === id);
      if (!src) return;
      const copy: ControlItem = {
        ...src,
        id: `ctl_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        name: generateControlName(src.type, running),
        left: src.left + 16,
        top: src.top + 16,
        zIndex: maxZ + i + 1,
        locked: false,
      };
      running.push(copy);
      added.push(copy);
    });
    if (added.length === 0) return;
    commitDoc((prev) =>
      updateActiveEntry(prev, (entry) => ({
        ...entry,
        controls: [...entry.controls, ...added],
      })),
    );
    setSelectedIds(added.map((c) => c.id));
  }, [commitDoc, selectedIds]);

  const handleMoveZOrder = useCallback(
    (id: string, direction: 'up' | 'down') => {
      commitDoc((prev) =>
        updateActiveEntry(prev, (entry) => {
          const sorted = [...entry.controls].sort((a, b) => a.zIndex - b.zIndex);
          const idx = sorted.findIndex((c) => c.id === id);
          if (idx === -1) return entry;
          const swapIdx = direction === 'up' ? idx + 1 : idx - 1;
          if (swapIdx < 0 || swapIdx >= sorted.length) return entry;
          const tmp = sorted[idx];
          sorted[idx] = sorted[swapIdx];
          sorted[swapIdx] = tmp;
          return {...entry, controls: sorted.map((c, i) => ({...c, zIndex: i + 1}))};
        }),
      );
    },
    [commitDoc],
  );

  const handleAlign = useCallback(
    (mode: 'left' | 'right' | 'top' | 'center-h' | 'center-v') => {
      if (selectedIds.length === 0) return;
      commitDoc((prev) =>
        updateActiveEntry(prev, (entry) => {
          const targets = entry.controls.filter((c) => selectedIds.includes(c.id) && !c.locked);
          if (targets.length === 0) return entry;
          const minLeft = Math.min(...targets.map((c) => c.left));
          const maxRight = Math.max(...targets.map((c) => c.left + c.width));
          const minTop = Math.min(...targets.map((c) => c.top));
          return {
            ...entry,
            controls: entry.controls.map((c) => {
              if (!selectedIds.includes(c.id) || c.locked) return c;
              if (mode === 'left') return {...c, left: targets.length > 1 ? minLeft : 16};
              if (mode === 'right')
                return {
                  ...c,
                  left: targets.length > 1 ? maxRight - c.width : entry.form.width - c.width - 16,
                };
              if (mode === 'top') return {...c, top: targets.length > 1 ? minTop : 16};
              if (mode === 'center-h')
                return {...c, left: Math.round((entry.form.width - c.width) / 2)};
              return {...c, top: Math.round((entry.form.height - c.height) / 2)};
            }),
          };
        }),
      );
    },
    [commitDoc, selectedIds],
  );

  const handleSaveUi = useCallback(() => {
    const content = serializeUiDocument(docRef.current);
    const filename = `${(docRef.current.projectName || 'proyecto').trim().replace(/[^a-zA-Z0-9_-]/g, '_')}.ui`;
    downloadTextFile(filename, content, 'application/json');
    pushToast(
      'success',
      `Proyecto guardado en ${filename} (${docRef.current.forms.length} formulario(s)).`,
    );
  }, [pushToast]);

  const handleExportSingleHtml = useCallback(() => {
    const current = getActiveEntry(docRef.current);
    const filename = getFormHtmlFilename(current.form.name);
    const html = generateHtml5ForForm(docRef.current, current, {previewMode: false});
    downloadTextFile(filename, html, 'text/html;charset=utf-8');
    pushToast(
      'success',
      `Exportado ${filename}. Conserva este nombre para que los enlaces entre formularios funcionen.`,
    );
  }, [pushToast]);

  const handleExportZip = useCallback(async () => {
    try {
      const zipName = await exportProjectZip(docRef.current);
      const imgCount = Object.keys(docRef.current.assets || {}).length;
      pushToast(
        'success',
        `Generado ${zipName} con ${docRef.current.forms.length} HTML5${
          imgCount > 0 ? ` y ${imgCount} imagen(es)` : ''
        }.`,
      );
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo generar el archivo ZIP.',
      );
    }
  }, [pushToast]);

  const handleOpenUiClick = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseUiDocument(text);
      if (!result.ok) {
        pushToast('error', result.error);
        return;
      }
      commitDoc(() => result.doc);
      setSelectedIds([]);
      setViewMode('design');
      pushToast(
        'success',
        `Archivo ${file.name} cargado (${result.doc.forms.length} formulario(s)).`,
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyUiCode = (raw: string) => {
    const result = parseUiDocument(raw);
    if (!result.ok) {
      pushToast('error', result.error);
      return;
    }
    commitDoc(() => result.doc);
    setSelectedIds([]);
    pushToast('success', 'Cambios del proyecto .ui aplicados.');
  };

  const handleSelectTemplate = (preset: TemplatePreset, mode: TemplatesModalMode) => {
    if (mode === 'replace-project') {
      commitDoc(() => preset.create());
      setSelectedIds([]);
      setViewMode('design');
      pushToast('info', `Plantilla «${preset.title}» cargada.`);
      return;
    }

    const templateDoc = preset.create();
    const addedCount = templateDoc.forms.length;
    commitDoc((prev) => {
      const usedNames = prev.forms.map((f) => f.form.name);
      const nameMap = new Map<string, string>();
      const stamp = Date.now();

      const clonedForms: FormEntry[] = templateDoc.forms.map((src, idx) => {
        const lowerUsed = new Set(usedNames.map((n) => n.toLowerCase()));
        let nextName = src.form.name;
        if (lowerUsed.has(nextName.toLowerCase())) {
          let counter = 2;
          while (lowerUsed.has(`${src.form.name}${counter}`.toLowerCase())) {
            counter += 1;
          }
          nextName = `${src.form.name}${counter}`;
        }
        usedNames.push(nextName);
        nameMap.set(src.form.name, nextName);
        return {
          id: `frm_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          form: {...src.form, name: nextName},
          controls: src.controls.map((c, cIdx) => ({
            ...c,
            id: `ctl_${stamp}_${idx}_${cIdx}_${Math.random().toString(36).slice(2, 6)}`,
          })),
        };
      });

      const patchedForms = clonedForms.map((entry) => ({
        ...entry,
        controls: entry.controls.map((c) =>
          c.onClickAction === 'openForm' && c.actionTarget && nameMap.has(c.actionTarget)
            ? {...c, actionTarget: nameMap.get(c.actionTarget)}
            : c,
        ),
      }));

      return {
        ...prev,
        assets: {...(prev.assets || {}), ...(templateDoc.assets || {})},
        activeFormId: patchedForms[0]?.id || prev.activeFormId,
        forms: [...prev.forms, ...patchedForms],
      };
    });

    setSelectedIds([]);
    setViewMode('design');
    pushToast(
      'success',
      `Añadido${addedCount > 1 ? `n ${addedCount} formularios` : ''} desde «${preset.title}».`,
    );
  };

  // Global IDE shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveUi();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isTyping) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isTyping) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && !isTyping) {
        e.preventDefault();
        handleDuplicate();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'c' &&
        !isTyping &&
        selectedIds.length > 0
      ) {
        const entry = getActiveEntry(docRef.current);
        clipboardRef.current = entry.controls.filter((c) => selectedIds.includes(c.id));
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'v' &&
        !isTyping &&
        clipboardRef.current.length > 0
      ) {
        e.preventDefault();
        const copied = clipboardRef.current;
        const curEntry = getActiveEntry(docRef.current);
        const maxZ = curEntry.controls.reduce((m, c) => Math.max(m, c.zIndex), 0);
        const running = [...curEntry.controls];
        const added = copied.map((src, i) => {
          const c: ControlItem = {
            ...src,
            id: `ctl_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            name: generateControlName(src.type, running),
            left: src.left + 16,
            top: src.top + 16,
            zIndex: maxZ + i + 1,
            locked: false,
          };
          running.push(c);
          return c;
        });
        commitDoc((prev) =>
          updateActiveEntry(prev, (entry) => ({
            ...entry,
            controls: [...entry.controls, ...added],
          })),
        );
        setSelectedIds(added.map((c) => c.id));
        return;
      }

      if (isTyping || viewMode !== 'design') return;

      if (e.key === 'Escape') {
        setActiveTool('select');
        setSelectedIds([]);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
        selectedIds.length > 0
      ) {
        e.preventDefault();
        const entry = getActiveEntry(docRef.current);
        const step = e.shiftKey ? entry.form.gridSize : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        commitDoc((prev) =>
          updateActiveEntry(prev, (cur) => ({
            ...cur,
            controls: cur.controls.map((c) =>
              selectedIds.includes(c.id) && !c.locked
                ? {...c, left: c.left + dx, top: c.top + dy}
                : c,
            ),
          })),
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commitDoc,
    handleDeleteSelected,
    handleDuplicate,
    handleRedo,
    handleSaveUi,
    handleUndo,
    selectedIds,
    viewMode,
  ]);

  const uiJson = useMemo(() => serializeUiDocument(doc), [doc]);
  const htmlOutput = useMemo(
    () => generateHtml5(doc, activeEntry.id, false),
    [doc, activeEntry.id],
  );
  const activeHtmlFilename = getFormHtmlFilename(activeEntry.form.name);
  const projectUiFilename = `${(doc.projectName || 'proyecto').trim().replace(/[^a-zA-Z0-9_-]/g, '_')}.ui`;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#d8dee7]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".ui,.json"
        onChange={handleFileChange}
        className="hidden"
      />

      <Toolbar
        projectName={doc.projectName}
        onChangeProjectName={(projectName) =>
          setDoc((prev) => ({...prev, projectName}))
        }
        viewMode={viewMode}
        onChangeView={setViewMode}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        selectedCount={selectedIds.length}
        onNewProject={handleNewProject}
        onNewFromTemplate={() => {
          setTemplatesMode('replace-project');
          setTemplatesOpen(true);
        }}
        onOpenUi={handleOpenUiClick}
        onSaveUi={handleSaveUi}
        onExportHtml={handleExportZip}
        onPublish={() => setPublishOpen(true)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onDuplicate={handleDuplicate}
        onDelete={handleDeleteSelected}
        onAlign={handleAlign}
      />

      <main className="flex-1 flex min-h-0 overflow-hidden">
        {viewMode === 'design' && (
          <>
            <Toolbox
              activeTool={activeTool}
              onSelectTool={setActiveTool}
              onQuickAdd={handleQuickAdd}
            />
            <FormCanvas
              form={activeEntry.form}
              controls={activeEntry.controls}
              assets={doc.assets || {}}
              selectedIds={selectedIds}
              activeTool={activeTool}
              zoom={zoom}
              onZoomChange={setZoom}
              onSelect={setSelectedIds}
              onPlaceControl={handlePlaceControl}
              onMoveControls={handleMoveControls}
              onResizeControl={handleResizeControl}
              onResizeForm={handleResizeForm}
              onUpdateControlText={(id, text) => handleUpdateControl(id, {text})}
              onEditHtmlBlock={(id) => setEditingHtmlBlockId(id)}
              onToggleGrid={() => handleUpdateForm({showGrid: !activeEntry.form.showGrid})}
              onToggleSnap={() => handleUpdateForm({snapToGrid: !activeEntry.form.snapToGrid})}
            />
            <PropertiesPanel
              projectName={doc.projectName}
              forms={doc.forms}
              activeFormId={activeEntry.id}
              form={activeEntry.form}
              libraries={doc.libraries}
              storage={doc.storage}
              ftpOverride={ftpOverride}
              assets={doc.assets || {}}
              controls={activeEntry.controls}
              selectedIds={selectedIds}
              onChangeProjectName={(projectName) =>
                setDoc((prev) => ({...prev, projectName}))
              }
              onSelectForm={handleSelectForm}
              onAddForm={handleAddForm}
              onDuplicateForm={handleDuplicateForm}
              onDeleteForm={handleDeleteForm}
              onExportAllForms={handleExportZip}
              onSelect={setSelectedIds}
              onUpdateForm={handleUpdateForm}
              onUpdateLibraries={handleUpdateLibraries}
              onUpdateStorage={handleUpdateStorage}
              onAddAsset={handleAddAsset}
              onUpdateControl={handleUpdateControl}
              onDeleteControl={handleDeleteSingle}
              onMoveZOrder={handleMoveZOrder}
              onApplyVariantColors={handleApplyVariantColors}
              onEditHtmlBlock={(id) => setEditingHtmlBlockId(id)}
              onDuplicateSelected={handleDuplicate}
              onDeleteSelected={handleDeleteSelected}
            />
          </>
        )}

        {viewMode === 'preview' && (
          <PreviewPane
            doc={doc}
            ftpOverride={ftpOverride}
            onSelectForm={handleSelectForm}
            onSaveStorageUri={handleSaveStorageUri}
            onSaveStorageFallback={handleSaveStorageFallback}
            onSaveStorageJsCom={handleSaveStorageJsCom}
            onSaveStorageFtp={handleSaveStorageFtp}
          />
        )}

        {viewMode === 'ui-code' && (
          <CodePane
            title={`Proyecto .ui (${doc.forms.length} formularios)`}
            subtitle="Editable en JSON"
            filename={projectUiFilename}
            code={uiJson}
            editable
            onApplyCode={handleApplyUiCode}
            onDownload={handleSaveUi}
          />
        )}

        {viewMode === 'html-code' && (
          <HtmlSplitPane
            title="Editor HTML5 en vivo"
            subtitle={`Conserva el nombre ${activeHtmlFilename} para los enlaces entre formularios`}
            filename={activeHtmlFilename}
            fullHtml={htmlOutput}
            onDownload={(editedHtml) => {
              downloadTextFile(activeHtmlFilename, editedHtml, 'text/html;charset=utf-8');
              pushToast(
                'success',
                `Exportado ${activeHtmlFilename}. Conserva este nombre para que los enlaces entre formularios funcionen.`,
              );
            }}
          />
        )}

        {viewMode === 'tutorial' && (
          <TutorialPane
            onGoDesign={() => setViewMode('design')}
            onStartNewProject={handleNewProject}
            onLoadExample={handleLoadTutorialExample}
          />
        )}
      </main>

      <TemplatesModal
        open={templatesOpen}
        initialMode={templatesMode}
        onClose={() => setTemplatesOpen(false)}
        onCreateBlankWindow={handleCreateBlankWindow}
        onCreateBlankFullScreen={handleCreateBlankFullScreen}
        onSelectTemplate={handleSelectTemplate}
      />

      <PublishModal
        open={publishOpen}
        doc={doc}
        ftpOverride={ftpOverride}
        onChangeFtpOverride={setFtpOverride}
        onClose={() => setPublishOpen(false)}
        onPublished={(_url, folder, count) => {
          pushToast(
            'success',
            `Publicado en ${folder} (${count} archivo(s)).`,
          );
        }}
      />

      {(() => {
        const htmlCtl = editingHtmlBlockId
          ? activeEntry.controls.find((c) => c.id === editingHtmlBlockId)
          : undefined;
        if (!htmlCtl) return null;
        return (
          <HtmlBlockEditorModal
            open
            controlName={htmlCtl.name}
            width={htmlCtl.width}
            height={htmlCtl.height}
            backgroundColor={
              htmlCtl.backColor && htmlCtl.backColor !== 'transparent'
                ? htmlCtl.backColor
                : activeEntry.form.backColor
            }
            fontFamily={htmlCtl.fontFamily || activeEntry.form.fontFamily}
            initialHtml={htmlCtl.htmlContent || ''}
            libraries={doc.libraries}
            onClose={() => setEditingHtmlBlockId(null)}
            onSave={(nextHtml) => {
              handleUpdateControl(htmlCtl.id, {htmlContent: nextHtml});
              pushToast('success', `Contenido HTML5 actualizado en ${htmlCtl.name}.`);
            }}
          />
        );
      })()}

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
