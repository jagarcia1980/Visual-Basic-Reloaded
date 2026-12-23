import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  Lock,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  FONT_OPTIONS,
  POPULAR_FA_ICONS,
  SIMPLE_TABLE_PRESETS,
  VARIANT_COLORS,
  getTimeOptions,
  normalizeHexColor,
} from '../data/controlsCatalog';
import {
  ControlItem,
  ExportMode,
  FormConfig,
  FormEntry,
  LibraryConfig,
  OnClickAction,
  PropertySortMode,
  SimpleTableStyle,
  StorageConfig,
  StorageMode,
  VariantStyle,
} from '../types/ui';
import {
  INPUT_CONTROL_TYPES,
  fetchCollectionRecords,
  getFormHtmlFilename,
  getFormSchema,
  inferEntityName,
  inferFieldName,
  inferFieldType,
} from '../utils/entityInference';
import type {FtpSessionOverride} from './PublishModal';

interface PropertiesPanelProps {
  projectName: string;
  forms: FormEntry[];
  activeFormId: string;
  form: FormConfig;
  libraries: LibraryConfig;
  storage: StorageConfig;
  ftpOverride?: FtpSessionOverride | null;
  assets: Record<string, string>;
  controls: ControlItem[];
  selectedIds: string[];
  onChangeProjectName: (name: string) => void;
  onSelectForm: (formId: string) => void;
  onAddForm: () => void;
  onDuplicateForm: (formId: string) => void;
  onDeleteForm: (formId: string) => void;
  onExportAllForms: () => void;
  onSelect: (ids: string[]) => void;
  onUpdateForm: (patch: Partial<FormConfig>) => void;
  onUpdateLibraries: (patch: Partial<LibraryConfig>) => void;
  onUpdateStorage: (patch: Partial<StorageConfig>) => void;
  onAddAsset: (filename: string, dataUrl: string) => void;
  onUpdateControl: (id: string, patch: Partial<ControlItem>) => void;
  onDeleteControl: (id: string) => void;
  onMoveZOrder: (id: string, direction: 'up' | 'down') => void;
  onApplyVariantColors: (id: string, variant: VariantStyle) => void;
  onEditHtmlBlock?: (id: string) => void;
  onDuplicateSelected?: () => void;
  onDeleteSelected?: () => void;
}

interface PropRow {
  key: string;
  label: string;
  category: string;
  render: () => React.ReactNode;
}

const VARIANT_OPTIONS: Array<{value: VariantStyle; label: string}> = [
  {value: 'primary', label: 'Primario'},
  {value: 'secondary', label: 'Secundario'},
  {value: 'success', label: 'Éxito'},
  {value: 'danger', label: 'Peligro'},
  {value: 'warning', label: 'Advertencia'},
  {value: 'info', label: 'Información'},
  {value: 'light', label: 'Claro'},
  {value: 'dark', label: 'Oscuro'},
  {value: 'outline', label: 'Contorno'},
];

const ACTION_OPTIONS: Array<{value: OnClickAction; label: string}> = [
  {value: 'none', label: 'Ninguna'},
  {value: 'saveRecord', label: 'Guardar en JsonStorage'},
  {value: 'loadRecords', label: 'Cargar DataGrid'},
  {value: 'openForm', label: 'Abrir otro formulario'},
  {value: 'alert', label: 'Mostrar aviso (Toast)'},
  {value: 'validateForm', label: 'Validar obligatorios'},
  {value: 'resetForm', label: 'Limpiar campos'},
  {value: 'toggleVisible', label: 'Mostrar/ocultar control'},
  {value: 'openUrl', label: 'Abrir enlace URL'},
  {value: 'sendEmail', label: 'Enviar email (mailto)'},
  {value: 'customJs', label: 'Código JS / jQuery'},
];

const EXPORT_MODES: Array<{value: ExportMode; label: string}> = [
  {value: 'responsive-scaled', label: 'Fiel escalable'},
  {value: 'fixed', label: 'Fijo centrado'},
  {value: 'bootstrap-flow', label: 'Flujo responsivo'},
];

const ColorCell: React.FC<{
  value: string;
  onChange: (val: string) => void;
  allowTransparent?: boolean;
  clearValue?: string;
  clearTitle?: string;
}> = ({value, onChange, allowTransparent, clearValue = 'transparent', clearTitle = 'Hacer transparente'}) => {
  const pickerVal = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#ffffff';
  return (
    <div className="flex items-center gap-1.5 w-full min-w-0">
      <input
        type="color"
        value={pickerVal}
        onChange={(e) => onChange(e.target.value)}
        className="w-5 h-5 shrink-0 border border-slate-300 rounded-[3px] p-0 cursor-pointer bg-white"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 min-w-0 font-mono text-[11px] text-slate-800 bg-transparent outline-none"
      />
      {allowTransparent && value !== clearValue && (
        <button
          type="button"
          onClick={() => onChange(clearValue)}
          title={clearTitle}
          className="text-[10px] text-slate-400 hover:text-slate-700 shrink-0"
        >
          Ø
        </button>
      )}
    </div>
  );
};

const ImageFieldCell: React.FC<{
  value: string;
  placeholder?: string;
  onChange: (val: string) => void;
  onUpload: (filename: string, dataUrl: string) => void;
}> = ({value, placeholder = 'logo.png o https://...', onChange, onUpload}) => {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const cleanName = file.name.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
        onUpload(cleanName, reader.result);
        onChange(cleanName);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex items-center gap-1 w-full min-w-0">
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 min-w-0 font-mono text-[11px] text-slate-800 bg-transparent outline-none"
      />
      <label className="text-[10px] px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-slate-700 shrink-0 cursor-pointer">
        Subir
        <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
      </label>
    </div>
  );
};

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  projectName,
  forms,
  activeFormId,
  form,
  libraries,
  storage,
  ftpOverride,
  assets,
  controls,
  selectedIds,
  onChangeProjectName,
  onSelectForm,
  onAddForm,
  onDuplicateForm,
  onDeleteForm,
  onExportAllForms,
  onSelect,
  onUpdateForm,
  onUpdateLibraries,
  onUpdateStorage,
  onAddAsset,
  onUpdateControl,
  onDeleteControl,
  onMoveZOrder,
  onApplyVariantColors,
  onEditHtmlBlock,
  onDuplicateSelected,
  onDeleteSelected,
}) => {
  const [explorerTab, setExplorerTab] = useState<'forms' | 'controls' | 'data' | 'cdn'>('forms');
  const [sortMode, setSortMode] = useState<PropertySortMode>('category');
  const [filterQuery, setFilterQuery] = useState('');
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [detectingCols, setDetectingCols] = useState(false);
  const [detectColsMsg, setDetectColsMsg] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [controlFocused, setControlFocused] = useState(false);
  const [jsonbinConfigured, setJsonbinConfigured] = useState<boolean | null>(null);
  const [jsonbinKeyValid, setJsonbinKeyValid] = useState<boolean | null>(null);
  const [ftpConfigured, setFtpConfigured] = useState<boolean | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const pointerInsideRef = useRef(false);

  const isNativeFieldFocused = (): boolean => {
    const active = document.activeElement;
    if (!active || !panelRef.current || !panelRef.current.contains(active)) return false;
    const tag = active.tagName;
    return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
  };

  const isExpanded = pinned || hovered || controlFocused;

  const cancelClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    if (pinned) return;
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      if (!pointerInsideRef.current && !isNativeFieldFocused()) {
        setHovered(false);
        setControlFocused(false);
      }
      closeTimerRef.current = null;
    }, 240);
  };

  const handleMouseEnter = () => {
    pointerInsideRef.current = true;
    cancelClose();
    setHovered(true);
  };

  const handleMouseLeave = () => {
    pointerInsideRef.current = false;
    if (pinned) return;
    if (isNativeFieldFocused()) {
      setControlFocused(true);
      return;
    }
    scheduleClose();
  };

  const handleFocusCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      cancelClose();
      setControlFocused(true);
    }
  };

  const handleBlurCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && panelRef.current?.contains(next)) return;
    // Allow OS popups (e.g. native color picker) that blur the window while keeping activeElement on the input
    window.setTimeout(() => {
      if (!isNativeFieldFocused()) {
        setControlFocused(false);
        if (!pointerInsideRef.current) {
          scheduleClose();
        }
      }
    }, 0);
  };

  useEffect(() => {
    return () => cancelClose();
  }, []);

  useEffect(() => {
    if (explorerTab !== 'data') return;
    let active = true;
    fetch('/api/storage/status', {
      headers: {'X-Requested-With': 'VisualBasicReloaded'},
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            jsonbinConfigured?: boolean;
            jsonbinKeyLooksValid?: boolean;
            ftpConfigured?: boolean;
          } | null,
        ) => {
          if (active && data && typeof data.jsonbinConfigured === 'boolean') {
            setJsonbinConfigured(data.jsonbinConfigured);
            setJsonbinKeyValid(
              typeof data.jsonbinKeyLooksValid === 'boolean' ? data.jsonbinKeyLooksValid : null,
            );
            setFtpConfigured(
              typeof data.ftpConfigured === 'boolean' ? data.ftpConfigured : null,
            );
          }
        },
      )
      .catch(() => {
        if (active) {
          setJsonbinConfigured(null);
          setJsonbinKeyValid(null);
          setFtpConfigured(null);
        }
      });
    return () => {
      active = false;
    };
  }, [explorerTab]);

  const activeEntry = forms.find((f) => f.id === activeFormId) || forms[0];
  const entityName = inferEntityName(form.name);
  const inferredSchema = getFormSchema(activeEntry);
  const availableEntities = Array.from(new Set(forms.map((f) => inferEntityName(f.form.name))));

  const selectedControl =
    selectedIds.length === 1 ? controls.find((c) => c.id === selectedIds[0]) : undefined;

  const sortedList = [...controls].sort((a, b) => b.zIndex - a.zIndex);

  const inputCls =
    'w-full h-full px-1.5 py-0.5 text-[12px] text-slate-900 bg-transparent focus:bg-blue-50/40 outline-none';
  const numCls = `${inputCls} font-mono tabular-nums`;
  const selectCls =
    'w-full h-full px-1 py-0.5 text-[12px] text-slate-900 bg-transparent focus:bg-blue-50/40 outline-none cursor-pointer';

  const handleTestStorage = async () => {
    const col = storage.collections[entityName];
    let localUri = '';
    let localBinId = '';
    let localJsCom: {id?: string; url?: string; key?: string} | null = null;
    try {
      localUri = localStorage.getItem(`vf_js_uri_${entityName}`) || '';
      localBinId = localStorage.getItem(`vf_jb_id_${entityName}`) || '';
      const rawJsc = localStorage.getItem(`vf_jsc_ref_${entityName}`);
      if (rawJsc) localJsCom = JSON.parse(rawJsc) as {id?: string; url?: string; key?: string};
    } catch {
      // ignore
    }
    const refToUse = {
      uri: col?.uri || localUri || '',
      fallbackBinId: col?.fallbackBinId || localBinId || undefined,
      fallbackUri: col?.fallbackUri || undefined,
      jsComId: col?.jsComId || localJsCom?.id || undefined,
      jsComUrl: col?.jsComUrl || localJsCom?.url || undefined,
      jsComKey: col?.jsComKey || localJsCom?.key || undefined,
      ftpFile: col?.ftpFile || undefined,
      ftpUrl: col?.ftpUrl || undefined,
    };
    const mode = storage.mode || 'auto';
    if (
      mode !== 'ftp' &&
      !refToUse.uri &&
      !refToUse.fallbackBinId &&
      !refToUse.fallbackUri &&
      !refToUse.jsComId &&
      !refToUse.jsComUrl &&
      !refToUse.ftpFile &&
      !ftpConfigured &&
      !ftpOverride?.host?.trim()
    ) {
      setTestResult(`Aún no se ha guardado ningún registro para «${entityName}».`);
      return;
    }
    setTesting(true);
    const res = await fetchCollectionRecords(refToUse, storage.apiKey, {
      mode,
      fallbackApiKey: storage.fallbackApiKey,
      entity: entityName,
      ftpOverride,
    });
    setTesting(false);
    if (res.ok) {
      const originLabel =
        res.provider === 'ftp'
          ? res.fallbackUsed
            ? 'FTP respaldo'
            : 'FTP'
          : res.provider === 'jsonstorage_com'
            ? res.fallbackUsed
              ? 'JsonStorage.com respaldo'
              : 'JsonStorage.com'
            : res.provider === 'jsonstorage'
              ? res.fallbackUsed
                ? 'JsonStorage.net respaldo'
                : 'JsonStorage.net'
              : res.fallbackUsed
                ? 'JSONBin.io respaldo'
                : 'JSONBin.io';
      setTestResult(`OK (${originLabel}): ${res.records.length} registro(s) en «${entityName}».`);
    } else {
      setTestResult(res.error);
    }
  };

  const buildFormRows = (): PropRow[] => [
    {
      key: 'name',
      label: 'Name',
      category: 'Identidad',
      render: () => (
        <input
          type="text"
          value={form.name}
          onChange={(e) => onUpdateForm({name: e.target.value.replace(/\s+/g, '')})}
          className={`${inputCls} font-mono`}
        />
      ),
    },
    {
      key: 'entityPreview',
      label: 'Entidad JSON',
      category: 'Identidad',
      render: () => (
        <span className="px-1.5 text-[11px] font-mono text-blue-800 truncate">
          {entityName}
        </span>
      ),
    },
    {
      key: 'htmlFile',
      label: 'Archivo HTML',
      category: 'Identidad',
      render: () => (
        <span className="px-1.5 text-[11px] font-mono text-slate-500 truncate">
          {getFormHtmlFilename(form.name)}
        </span>
      ),
    },
    {
      key: 'caption',
      label: 'Caption',
      category: 'Identidad',
      render: () => (
        <input
          type="text"
          value={form.caption}
          onChange={(e) => onUpdateForm({caption: e.target.value})}
          className={inputCls}
        />
      ),
    },
    {
      key: 'pageTitle',
      label: 'Título HTML',
      category: 'Identidad',
      render: () => (
        <input
          type="text"
          value={form.pageTitle}
          onChange={(e) => onUpdateForm({pageTitle: e.target.value})}
          className={inputCls}
        />
      ),
    },
    {
      key: 'fullScreen',
      label: 'PantallaCompleta',
      category: 'Ventana',
      render: () => (
        <select
          value={form.fullScreen ? 'true' : 'false'}
          onChange={(e) => onUpdateForm({fullScreen: e.target.value === 'true'})}
          className={selectCls}
        >
          <option value="false">No (ventana)</option>
          <option value="true">Sí (web completa)</option>
        </select>
      ),
    },
    ...(form.fullScreen
      ? [
          {
            key: 'showHeader',
            label: 'Mostrar header',
            category: 'Header (Web)',
            render: () => (
              <select
                value={form.showHeader ? 'true' : 'false'}
                onChange={(e) => onUpdateForm({showHeader: e.target.value === 'true'})}
                className={selectCls}
              >
                <option value="false">No</option>
                <option value="true">Sí</option>
              </select>
            ),
          },
          {
            key: 'headerTitle',
            label: 'Título header',
            category: 'Header (Web)',
            render: () => (
              <input
                type="text"
                value={form.headerTitle}
                onChange={(e) => onUpdateForm({headerTitle: e.target.value})}
                className={inputCls}
              />
            ),
          },
          {
            key: 'headerSubtitle',
            label: 'Subtítulo header',
            category: 'Header (Web)',
            render: () => (
              <input
                type="text"
                value={form.headerSubtitle}
                onChange={(e) => onUpdateForm({headerSubtitle: e.target.value})}
                className={inputCls}
              />
            ),
          },
          {
            key: 'headerImage',
            label: 'Imagen header',
            category: 'Header (Web)',
            render: () => (
              <ImageFieldCell
                value={form.headerImage}
                placeholder="logo.png o https://..."
                onChange={(v) => onUpdateForm({headerImage: v})}
                onUpload={onAddAsset}
              />
            ),
          },
          {
            key: 'headerBgColor',
            label: 'Fondo header',
            category: 'Header (Web)',
            render: () => (
              <ColorCell
                value={form.headerBgColor}
                onChange={(v) => onUpdateForm({headerBgColor: v})}
              />
            ),
          },
          {
            key: 'headerTextColor',
            label: 'Texto header',
            category: 'Header (Web)',
            render: () => (
              <ColorCell
                value={form.headerTextColor}
                onChange={(v) => onUpdateForm({headerTextColor: v})}
              />
            ),
          },
          {
            key: 'headerHeight',
            label: 'Alto header (px)',
            category: 'Header (Web)',
            render: () => (
              <input
                type="number"
                min={44}
                max={240}
                value={form.headerHeight}
                onChange={(e) =>
                  onUpdateForm({
                    headerHeight: Math.max(44, Math.min(240, Number(e.target.value) || 68)),
                  })
                }
                className={numCls}
              />
            ),
          },
        ]
      : []),
    {
      key: 'showTitleBar',
      label: 'Barra de título',
      category: 'Ventana',
      render: () => (
        <select
          value={form.showTitleBar ? 'true' : 'false'}
          onChange={(e) => onUpdateForm({showTitleBar: e.target.value === 'true'})}
          className={selectCls}
        >
          <option value="true">Visible</option>
          <option value="false">Oculta</option>
        </select>
      ),
    },
    {
      key: 'showWindowButtons',
      label: 'Botones ventana',
      category: 'Ventana',
      render: () => (
        <select
          value={form.showWindowButtons ? 'true' : 'false'}
          onChange={(e) => onUpdateForm({showWindowButtons: e.target.value === 'true'})}
          className={selectCls}
        >
          <option value="true">Visibles</option>
          <option value="false">Ocultos</option>
        </select>
      ),
    },
    {
      key: 'showStatusBar',
      label: 'Barra inferior',
      category: 'Ventana',
      render: () => (
        <select
          value={form.showStatusBar ? 'true' : 'false'}
          onChange={(e) => onUpdateForm({showStatusBar: e.target.value === 'true'})}
          className={selectCls}
        >
          <option value="true">Visible</option>
          <option value="false">Oculta</option>
        </select>
      ),
    },
    {
      key: 'statusBarText',
      label: 'Texto barra inf.',
      category: 'Ventana',
      render: () => (
        <input
          type="text"
          value={form.statusBarText}
          onChange={(e) => onUpdateForm({statusBarText: e.target.value})}
          className={inputCls}
        />
      ),
    },
    {
      key: 'width',
      label: 'Width (px)',
      category: 'Diseño',
      render: () => (
        <input
          type="number"
          min={240}
          max={1800}
          value={form.width}
          onChange={(e) =>
            onUpdateForm({width: Math.max(240, Math.min(1800, Number(e.target.value) || 640))})
          }
          className={numCls}
        />
      ),
    },
    {
      key: 'height',
      label: 'Height (px)',
      category: 'Diseño',
      render: () => (
        <input
          type="number"
          min={180}
          max={1800}
          value={form.height}
          onChange={(e) =>
            onUpdateForm({height: Math.max(180, Math.min(1800, Number(e.target.value) || 440))})
          }
          className={numCls}
        />
      ),
    },
    {
      key: 'exportMode',
      label: 'Modo exportación',
      category: 'Diseño',
      render: () => (
        <select
          value={form.exportMode}
          onChange={(e) => onUpdateForm({exportMode: e.target.value as ExportMode})}
          className={selectCls}
        >
          {EXPORT_MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'gridSize',
      label: 'Cuadrícula (px)',
      category: 'Diseño',
      render: () => (
        <select
          value={form.gridSize}
          onChange={(e) => onUpdateForm({gridSize: Number(e.target.value)})}
          className={`${selectCls} font-mono tabular-nums`}
        >
          {[4, 8, 10, 12, 16, 20].map((g) => (
            <option key={g} value={g}>
              {g} px
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'showGrid',
      label: 'Mostrar grid',
      category: 'Diseño',
      render: () => (
        <select
          value={form.showGrid ? 'true' : 'false'}
          onChange={(e) => onUpdateForm({showGrid: e.target.value === 'true'})}
          className={selectCls}
        >
          <option value="true">Sí</option>
          <option value="false">No</option>
        </select>
      ),
    },
    {
      key: 'snapToGrid',
      label: 'Ajustar al grid',
      category: 'Diseño',
      render: () => (
        <select
          value={form.snapToGrid ? 'true' : 'false'}
          onChange={(e) => onUpdateForm({snapToGrid: e.target.value === 'true'})}
          className={selectCls}
        >
          <option value="true">Sí</option>
          <option value="false">No</option>
        </select>
      ),
    },
    {
      key: 'backColor',
      label: 'BackColor',
      category: 'Apariencia',
      render: () => (
        <ColorCell value={form.backColor} onChange={(v) => onUpdateForm({backColor: v})} />
      ),
    },
    {
      key: 'pageBackground',
      label: 'Fondo página',
      category: 'Apariencia',
      render: () => (
        <ColorCell
          value={form.pageBackground}
          onChange={(v) => onUpdateForm({pageBackground: v})}
        />
      ),
    },
    {
      key: 'titleBarColor',
      label: 'Color barra título',
      category: 'Apariencia',
      render: () => (
        <ColorCell
          value={form.titleBarColor}
          onChange={(v) => onUpdateForm({titleBarColor: v})}
        />
      ),
    },
    {
      key: 'titleTextColor',
      label: 'Texto barra título',
      category: 'Apariencia',
      render: () => (
        <ColorCell
          value={form.titleTextColor}
          onChange={(v) => onUpdateForm({titleTextColor: v})}
        />
      ),
    },
    {
      key: 'borderColor',
      label: 'BorderColor',
      category: 'Apariencia',
      render: () => (
        <ColorCell value={form.borderColor} onChange={(v) => onUpdateForm({borderColor: v})} />
      ),
    },
    {
      key: 'borderRadius',
      label: 'Radio borde',
      category: 'Apariencia',
      render: () => (
        <input
          type="number"
          min={0}
          max={24}
          value={form.borderRadius}
          onChange={(e) => onUpdateForm({borderRadius: Math.max(0, Number(e.target.value) || 0)})}
          className={numCls}
        />
      ),
    },
    {
      key: 'fontFamily',
      label: 'Fuente base',
      category: 'Apariencia',
      render: () => (
        <select
          value={form.fontFamily}
          onChange={(e) => onUpdateForm({fontFamily: e.target.value})}
          className={selectCls}
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      ),
    },
  ];

  const buildControlRows = (ctl: ControlItem): PropRow[] => {
    const update = (patch: Partial<ControlItem>) => onUpdateControl(ctl.id, patch);

    const rows: PropRow[] = [
      {
        key: 'name',
        label: 'Name (id)',
        category: 'Identidad',
        render: () => (
          <input
            type="text"
            value={ctl.name}
            onChange={(e) => update({name: e.target.value.replace(/\s+/g, '')})}
            className={`${inputCls} font-mono`}
          />
        ),
      },
    ];

    if (INPUT_CONTROL_TYPES.has(ctl.type)) {
      rows.push({
        key: 'jsonField',
        label: 'Campo JSON',
        category: 'Identidad',
        render: () => (
          <span className="px-1.5 text-[11px] font-mono text-blue-800 truncate">
            {inferFieldName(ctl.name)} · {inferFieldType(ctl)}
          </span>
        ),
      });
    }

    rows.push(
      {
        key: 'text',
        label:
          ctl.type === 'TextBox' ||
          ctl.type === 'PhoneInput' ||
          ctl.type === 'EmailInput' ||
          ctl.type === 'AccountInput' ||
          ctl.type === 'AgeInput' ||
          ctl.type === 'TextArea'
            ? 'Text (valor)'
            : ctl.type === 'TimePicker'
              ? 'Hora por defecto'
              : ctl.type === 'ColorPicker'
                ? 'Color por defecto'
                : ctl.type === 'Product'
                  ? 'Título producto'
                  : ctl.type === 'Anchor'
                    ? 'Nota (solo diseño)'
                    : 'Caption / Text',
        category: 'Contenido',
        render: () => {
          if (ctl.type === 'TimePicker') {
            const step = ctl.step === 10 || ctl.step === 30 ? ctl.step : 15;
            const options = getTimeOptions(step);
            const current = options.includes(ctl.text) ? ctl.text : options[0] || '00:00';
            return (
              <select
                value={current}
                onChange={(e) => update({text: e.target.value})}
                className={`${selectCls} font-mono tabular-nums`}
              >
                {options.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            );
          }
          if (ctl.type === 'ColorPicker') {
            const hex = normalizeHexColor(ctl.text, '#1d4ed8');
            return (
              <div className="flex items-center gap-1.5 w-full">
                <input
                  type="color"
                  value={hex}
                  onChange={(e) => update({text: e.target.value.toLowerCase()})}
                  className="w-6 h-5 p-0 border border-slate-300 rounded cursor-pointer shrink-0 bg-transparent"
                  aria-label="Color por defecto"
                />
                <input
                  type="text"
                  value={ctl.text || hex}
                  onChange={(e) => update({text: e.target.value})}
                  placeholder="#1d4ed8"
                  className={`${inputCls} font-mono text-[11px] uppercase`}
                />
              </div>
            );
          }
          return (
            <input
              type="text"
              value={ctl.text}
              onChange={(e) => update({text: e.target.value})}
              className={inputCls}
            />
          );
        },
      },
      {
        key: 'left',
        label: 'Left (X)',
        category: 'Posición',
        render: () => (
          <input
            type="number"
            value={ctl.left}
            onChange={(e) => update({left: Number(e.target.value) || 0})}
            className={numCls}
          />
        ),
      },
      {
        key: 'top',
        label: 'Top (Y)',
        category: 'Posición',
        render: () => (
          <input
            type="number"
            value={ctl.top}
            onChange={(e) => update({top: Number(e.target.value) || 0})}
            className={numCls}
          />
        ),
      },
      {
        key: 'width',
        label: 'Width',
        category: 'Posición',
        render: () => (
          <input
            type="number"
            min={12}
            value={ctl.width}
            onChange={(e) => update({width: Math.max(12, Number(e.target.value) || 12)})}
            className={numCls}
          />
        ),
      },
      {
        key: 'height',
        label: 'Height',
        category: 'Posición',
        render: () => (
          <input
            type="number"
            min={8}
            value={ctl.height}
            onChange={(e) => update({height: Math.max(8, Number(e.target.value) || 8)})}
            className={numCls}
          />
        ),
      },
      {
        key: 'zIndex',
        label: 'ZIndex',
        category: 'Posición',
        render: () => (
          <input
            type="number"
            value={ctl.zIndex}
            onChange={(e) => update({zIndex: Number(e.target.value) || 0})}
            className={numCls}
          />
        ),
      },
    );

    if (ctl.type === 'Card') {
      rows.push({
        key: 'subText',
        label: 'Valor métrica',
        category: 'Contenido',
        render: () => (
          <input
            type="text"
            value={ctl.subText || ''}
            onChange={(e) => update({subText: e.target.value})}
            className={inputCls}
          />
        ),
      });
    }

    if (ctl.type === 'Product') {
      rows.push(
        {
          key: 'subText',
          label: 'Categoría / Subt.',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={ctl.subText || ''}
              onChange={(e) => update({subText: e.target.value})}
              className={inputCls}
            />
          ),
        },
        {
          key: 'src',
          label: 'Imagen / URL',
          category: 'Contenido',
          render: () => (
            <ImageFieldCell
              value={ctl.src || ''}
              placeholder="https://thanosweb.eu/recursos/producto.webp"
              onChange={(v) => update({src: v})}
              onUpload={onAddAsset}
            />
          ),
        },
        {
          key: 'alt',
          label: 'Texto alt',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={ctl.alt || ''}
              onChange={(e) => update({alt: e.target.value})}
              className={inputCls}
            />
          ),
        },
        {
          key: 'productImageId',
          label: 'ID imagen',
          category: 'Identidad',
          render: () => (
            <input
              type="text"
              value={ctl.productImageId ?? 'prod_img'}
              placeholder="prod_img"
              onChange={(e) => update({productImageId: e.target.value.replace(/\s+/g, '')})}
              className={`${inputCls} font-mono`}
            />
          ),
        },
        {
          key: 'productDescription',
          label: 'Descripción',
          category: 'Contenido',
          render: () => (
            <textarea
              rows={2}
              value={ctl.productDescription ?? ''}
              onChange={(e) => update({productDescription: e.target.value})}
              className={`${inputCls} resize-y py-1 leading-snug`}
            />
          ),
        },
        {
          key: 'productItems',
          label: 'Lista (1 por línea)',
          category: 'Contenido',
          render: () => (
            <textarea
              rows={3}
              value={(ctl.items || []).join('\n')}
              onChange={(e) =>
                update({
                  items: e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className={`${inputCls} resize-y py-1 leading-snug`}
            />
          ),
        },
        {
          key: 'productPrimaryBtn',
          label: 'Botón principal',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={ctl.productPrimaryBtn ?? 'Añadir al Carrito'}
              onChange={(e) => update({productPrimaryBtn: e.target.value})}
              className={inputCls}
            />
          ),
        },
        {
          key: 'productPrimaryBtnId',
          label: 'ID botón principal',
          category: 'Identidad',
          render: () => (
            <input
              type="text"
              value={ctl.productPrimaryBtnId ?? 'add'}
              placeholder="add"
              onChange={(e) => update({productPrimaryBtnId: e.target.value.replace(/\s+/g, '')})}
              className={`${inputCls} font-mono`}
            />
          ),
        },
        {
          key: 'productDetailsBtn',
          label: 'Botón detalles',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={ctl.productDetailsBtn ?? 'Ver Detalles'}
              onChange={(e) => update({productDetailsBtn: e.target.value})}
              className={inputCls}
            />
          ),
        },
        {
          key: 'productDetailsBtnId',
          label: 'ID botón detalles',
          category: 'Identidad',
          render: () => (
            <input
              type="text"
              value={ctl.productDetailsBtnId ?? 'info'}
              placeholder="info"
              onChange={(e) => update({productDetailsBtnId: e.target.value.replace(/\s+/g, '')})}
              className={`${inputCls} font-mono`}
            />
          ),
        },
        {
          key: 'productDetailsTitle',
          label: 'Título detalles',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={ctl.productDetailsTitle ?? 'Detalles técnicos:'}
              onChange={(e) => update({productDetailsTitle: e.target.value})}
              className={inputCls}
            />
          ),
        },
        {
          key: 'productDetailsText',
          label: 'Detalles técnicos',
          category: 'Contenido',
          render: () => (
            <textarea
              rows={2}
              value={ctl.productDetailsText ?? ''}
              onChange={(e) => update({productDetailsText: e.target.value})}
              className={`${inputCls} resize-y py-1 leading-snug`}
            />
          ),
        },
      );
    }

    if (
      ctl.type === 'TextBox' ||
      ctl.type === 'PhoneInput' ||
      ctl.type === 'EmailInput' ||
      ctl.type === 'AccountInput' ||
      ctl.type === 'AgeInput' ||
      ctl.type === 'TextArea'
    ) {
      rows.push({
        key: 'placeholder',
        label: 'Placeholder',
        category: 'Contenido',
        render: () => (
          <input
            type="text"
            value={ctl.placeholder || ''}
            onChange={(e) => update({placeholder: e.target.value})}
            className={inputCls}
          />
        ),
      });
    }

    if (ctl.type === 'TextBox') {
      rows.push({
        key: 'inputType',
        label: 'Tipo entrada',
        category: 'Contenido',
        render: () => (
          <select
            value={ctl.inputType || 'text'}
            onChange={(e) => update({inputType: e.target.value as ControlItem['inputType']})}
            className={selectCls}
          >
            <option value="text">Texto</option>
            <option value="email">Correo</option>
            <option value="password">Contraseña</option>
            <option value="number">Número</option>
            <option value="tel">Teléfono</option>
            <option value="url">URL</option>
          </select>
        ),
      });
    }

    if (ctl.type === 'ComboBox' || ctl.type === 'ListBox') {
      rows.push({
        key: 'items',
        label: 'Opciones (coma)',
        category: 'Contenido',
        render: () => (
          <input
            type="text"
            value={(ctl.items || []).join(', ')}
            onChange={(e) =>
              update({
                items: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className={inputCls}
          />
        ),
      });
    }

    if (ctl.type === 'ListBox') {
      rows.push(
        {
          key: 'listKind',
          label: 'Tipo de lista',
          category: 'Contenido',
          render: () => (
            <select
              value={ctl.listKind || 'select'}
              onChange={(e) =>
                update({listKind: e.target.value as 'select' | 'ul' | 'ol'})
              }
              className={selectCls}
            >
              <option value="select">Lista seleccionable</option>
              <option value="ul">Viñetas (&lt;ul&gt;)</option>
              <option value="ol">Numerada (&lt;ol&gt;)</option>
            </select>
          ),
        },
        {
          key: 'listUlCss',
          label: 'CSS para ul',
          category: 'Estilos web',
          render: () => (
            <textarea
              rows={2}
              value={ctl.listUlCss || ''}
              placeholder="list-style-type: square; color: #1e293b;"
              onChange={(e) => update({listUlCss: e.target.value})}
              spellCheck={false}
              className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
            />
          ),
        },
        {
          key: 'listOlCss',
          label: 'CSS para ol',
          category: 'Estilos web',
          render: () => (
            <textarea
              rows={2}
              value={ctl.listOlCss || ''}
              placeholder="list-style-type: upper-roman; padding-left: 24px;"
              onChange={(e) => update({listOlCss: e.target.value})}
              spellCheck={false}
              className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
            />
          ),
        },
      );
    }

    if (ctl.type === 'SimpleTable') {
      const curCols = ctl.columns && ctl.columns.length > 0 ? ctl.columns : ['Columna 1', 'Columna 2', 'Columna 3'];
      const curRows = ctl.rows || [];
      const resizeSimpleTable = (nextRowCount: number, nextColCount: number) => {
        const rCount = Math.max(1, Math.min(50, nextRowCount));
        const cCount = Math.max(1, Math.min(20, nextColCount));
        const nextCols = Array.from({length: cCount}, (_, i) => curCols[i] ?? `Columna ${i + 1}`);
        const nextRows = Array.from({length: rCount}, (_, ri) =>
          Array.from({length: cCount}, (_, ci) => curRows[ri]?.[ci] ?? ''),
        );
        update({columns: nextCols, rows: nextRows});
      };
      rows.push(
        {
          key: 'simpleTableRows',
          label: 'Filas',
          category: 'Contenido',
          render: () => (
            <input
              type="number"
              min={1}
              max={50}
              value={curRows.length || 1}
              onChange={(e) => resizeSimpleTable(Number(e.target.value) || 1, curCols.length)}
              className={numCls}
            />
          ),
        },
        {
          key: 'simpleTableCols',
          label: 'Columnas',
          category: 'Contenido',
          render: () => (
            <input
              type="number"
              min={1}
              max={20}
              value={curCols.length}
              onChange={(e) => resizeSimpleTable(curRows.length || 1, Number(e.target.value) || 1)}
              className={numCls}
            />
          ),
        },
        {
          key: 'simpleTableHeaders',
          label: 'Cabeceras (coma)',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={curCols.join(', ')}
              onChange={(e) => {
                const parsedCols = e.target.value.split(',').map((s) => s.trim());
                const nextCols = parsedCols.length > 0 ? parsedCols : ['Columna 1'];
                const nextRows = curRows.map((row) =>
                  Array.from({length: nextCols.length}, (_, ci) => row[ci] ?? ''),
                );
                update({columns: nextCols, rows: nextRows});
              }}
              className={inputCls}
            />
          ),
        },
        {
          key: 'simpleTableData',
          label: 'Celdas (| y líneas)',
          category: 'Contenido',
          render: () => (
            <textarea
              rows={3}
              value={curRows.map((r) => r.join(' | ')).join('\n')}
              title="Una fila por línea; separa columnas con |"
              onChange={(e) => {
                const lines = e.target.value.split('\n');
                const nextRows = lines.map((line) => {
                  const cells = line.split('|').map((c) => c.trim());
                  return Array.from({length: curCols.length}, (_, ci) => cells[ci] ?? '');
                });
                update({rows: nextRows});
              }}
              className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
            />
          ),
        },
        {
          key: 'tableStyle',
          label: 'Estilo de tabla',
          category: 'Apariencia',
          render: () => (
            <select
              value={ctl.tableStyle || 'classic'}
              onChange={(e) => update({tableStyle: e.target.value as SimpleTableStyle})}
              className={selectCls}
            >
              {(Object.keys(SIMPLE_TABLE_PRESETS) as SimpleTableStyle[]).map((styleKey) => (
                <option key={styleKey} value={styleKey}>
                  {SIMPLE_TABLE_PRESETS[styleKey].label}
                </option>
              ))}
            </select>
          ),
        },
        {
          key: 'tableHeaderCss',
          label: 'CSS cabecera (th)',
          category: 'Estilos web',
          render: () => (
            <textarea
              rows={2}
              value={ctl.tableHeaderCss || ''}
              placeholder="background: #0f172a; color: #ffffff;"
              onChange={(e) => update({tableHeaderCss: e.target.value})}
              spellCheck={false}
              className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
            />
          ),
        },
        {
          key: 'tableOddRowCss',
          label: 'CSS filas impares',
          category: 'Estilos web',
          render: () => (
            <textarea
              rows={2}
              value={ctl.tableOddRowCss || ''}
              placeholder="background: #ffffff; color: #0f172a;"
              onChange={(e) => update({tableOddRowCss: e.target.value})}
              spellCheck={false}
              className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
            />
          ),
        },
        {
          key: 'tableEvenRowCss',
          label: 'CSS filas pares',
          category: 'Estilos web',
          render: () => (
            <textarea
              rows={2}
              value={ctl.tableEvenRowCss || ''}
              placeholder="background: #f1f5f9; color: #1e293b;"
              onChange={(e) => update({tableEvenRowCss: e.target.value})}
              spellCheck={false}
              className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
            />
          ),
        },
      );
    }

    if (ctl.type === 'Table') {
      const targetEntity = (ctl.dataEntity || '').trim() || entityName;
      const handleDetectFromJson = async () => {
        const savedRef = storage.collections[targetEntity];
        let localUri = '';
        let localBinId = '';
        let localJsCom: {id?: string; url?: string; key?: string} | null = null;
        try {
          localUri = localStorage.getItem(`vf_js_uri_${targetEntity}`) || '';
          localBinId = localStorage.getItem(`vf_jb_id_${targetEntity}`) || '';
          const rawJsc = localStorage.getItem(`vf_jsc_ref_${targetEntity}`);
          if (rawJsc) localJsCom = JSON.parse(rawJsc) as {id?: string; url?: string; key?: string};
        } catch {
          // ignore
        }
        const refToUse = {
          ...(savedRef || {uri: ''}),
          uri: savedRef?.uri || localUri || '',
          fallbackBinId: savedRef?.fallbackBinId || localBinId || undefined,
          jsComId: savedRef?.jsComId || localJsCom?.id || undefined,
          jsComUrl: savedRef?.jsComUrl || localJsCom?.url || undefined,
          jsComKey: savedRef?.jsComKey || localJsCom?.key || undefined,
        };
        const mode = storage.mode || 'auto';
        if (
          mode !== 'ftp' &&
          !refToUse.uri &&
          !refToUse.fallbackBinId &&
          !refToUse.fallbackUri &&
          !refToUse.jsComId &&
          !refToUse.jsComUrl &&
          !refToUse.ftpFile
        ) {
          setDetectColsMsg(`Sin datos guardados aún para «${targetEntity}».`);
          return;
        }
        setDetectingCols(true);
        setDetectColsMsg(null);
        const res = await fetchCollectionRecords(refToUse, storage.apiKey, {
          mode,
          fallbackApiKey: storage.fallbackApiKey,
          entity: targetEntity,
          ftpOverride,
        });
        setDetectingCols(false);
        if (!res.ok) {
          setDetectColsMsg(res.error);
          return;
        }
        const keys: string[] = [];
        res.records.forEach((rec) => {
          Object.keys(rec).forEach((k) => {
            if (!k.startsWith('_') && !keys.includes(k)) keys.push(k);
          });
        });
        if (keys.length === 0) {
          setDetectColsMsg('El origen JSON está vacío; prueba leyendo de un formulario.');
          return;
        }
        update({columns: keys});
        const srcTag =
          res.provider === 'ftp'
            ? res.fallbackUsed
              ? ' (FTP respaldo)'
              : ' (FTP)'
            : res.provider === 'jsonstorage_com'
              ? res.fallbackUsed
                ? ' (JsonStorage.com respaldo)'
                : ' (JsonStorage.com)'
              : res.provider === 'jsonstorage'
                ? res.fallbackUsed
                  ? ' (JsonStorage.net respaldo)'
                  : ' (JsonStorage.net)'
                : res.fallbackUsed
                  ? ' (JSONBin.io respaldo)'
                  : ' (JSONBin.io)';
        setDetectColsMsg(`OK: ${keys.length} columna(s) desde «${targetEntity}»${srcTag}.`);
      };

      const handleDetectFromForm = (formId: string) => {
        const src = forms.find((f) => f.id === formId);
        if (!src) return;
        const fields = getFormSchema(src).map((f) => f.fieldName);
        if (fields.length === 0) {
          setDetectColsMsg(`«${src.form.name}» no tiene campos de entrada.`);
          return;
        }
        update({
          columns: fields,
          dataEntity: ctl.dataEntity || inferEntityName(src.form.name),
          editFormTarget: ctl.editFormTarget || src.form.name,
        });
        setDetectColsMsg(`OK: ${fields.length} campo(s) desde ${src.form.name}.`);
      };

      rows.push(
        {
          key: 'dataEntity',
          label: 'Entidad JSON',
          category: 'Datos (JsonStorage)',
          render: () => (
            <input
              type="text"
              list="vf-entity-list"
              value={ctl.dataEntity || ''}
              placeholder="Ej. Clientes"
              onChange={(e) => update({dataEntity: e.target.value.trim()})}
              className={`${inputCls} font-mono`}
            />
          ),
        },
        {
          key: 'dataRefreshOnLoad',
          label: 'Cargar al abrir',
          category: 'Datos (JsonStorage)',
          render: () => (
            <select
              value={ctl.dataRefreshOnLoad ? 'true' : 'false'}
              onChange={(e) => update({dataRefreshOnLoad: e.target.value === 'true'})}
              className={selectCls}
            >
              <option value="true">Sí</option>
              <option value="false">No</option>
            </select>
          ),
        },
        {
          key: 'editFormTarget',
          label: 'Form. edición',
          category: 'Datos (JsonStorage)',
          render: () => (
            <select
              value={ctl.editFormTarget || ''}
              onChange={(e) => update({editFormTarget: e.target.value})}
              className={`${selectCls} font-mono`}
            >
              <option value="">Auto (misma entidad)</option>
              {forms.map((f) => (
                <option key={f.id} value={f.form.name}>
                  {f.form.name}
                </option>
              ))}
            </select>
          ),
        },
        {
          key: 'showRowActions',
          label: 'Botón eliminar',
          category: 'Datos (JsonStorage)',
          render: () => (
            <select
              value={ctl.showRowActions ? 'true' : 'false'}
              onChange={(e) => update({showRowActions: e.target.value === 'true'})}
              className={selectCls}
            >
              <option value="true">Sí</option>
              <option value="false">No</option>
            </select>
          ),
        },
        {
          key: 'detectFromJson',
          label: 'Leer de JSON',
          category: 'Contenido',
          render: () => (
            <div className="w-full py-0.5 space-y-0.5">
              <button
                type="button"
                onClick={handleDetectFromJson}
                disabled={detectingCols}
                className="w-full px-1.5 py-0.5 text-[10px] font-semibold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded flex items-center justify-center gap-1 disabled:opacity-60"
              >
                <RefreshCw className={`w-2.5 h-2.5 ${detectingCols ? 'animate-spin' : ''}`} />
                <span>{detectingCols ? 'Leyendo...' : 'Detectar desde JsonStorage'}</span>
              </button>
              {detectColsMsg && (
                <div className="text-[10px] text-slate-600 leading-tight px-0.5">
                  {detectColsMsg}
                </div>
              )}
            </div>
          ),
        },
        {
          key: 'detectFromForm',
          label: 'Leer de form.',
          category: 'Contenido',
          render: () => (
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) handleDetectFromForm(e.target.value);
              }}
              className={selectCls}
            >
              <option value="">Elegir formulario...</option>
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.form.name} ({getFormSchema(f).length} campos)
                </option>
              ))}
            </select>
          ),
        },
        {
          key: 'columns',
          label: 'Columnas (coma)',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={(ctl.columns || []).join(', ')}
              placeholder="Vacío = auto desde JSON"
              onChange={(e) =>
                update({
                  columns: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className={inputCls}
            />
          ),
        },
        {
          key: 'rows',
          label: 'Filas fijas',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={(ctl.rows || []).map((r) => r.join('|')).join('; ')}
              title="Separa columnas con | y filas con ;"
              onChange={(e) =>
                update({
                  rows: e.target.value
                    .split(';')
                    .map((row) => row.trim())
                    .filter(Boolean)
                    .map((row) => row.split('|').map((cell) => cell.trim())),
                })
              }
              className={inputCls}
            />
          ),
        },
      );
    }

    if (ctl.type === 'HtmlBlock') {
      rows.push({
        key: 'htmlContent',
        label: 'Código HTML5',
        category: 'Contenido',
        render: () => (
          <div className="w-full py-0.5 space-y-1">
            <button
              type="button"
              onClick={() => onEditHtmlBlock?.(ctl.id)}
              className="w-full px-2 py-1 text-[11px] font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded flex items-center justify-center gap-1.5"
            >
              <i className="fa-solid fa-code text-[10px]" />
              <span>Abrir editor HTML5...</span>
            </button>
            <div className="text-[10px] text-slate-500 px-0.5">
              {(ctl.htmlContent || '').length} caracteres · o doble clic en el lienzo
            </div>
          </div>
        ),
      });
    }

    if (ctl.type === 'Image') {
      const anchors = controls.filter((c) => c.type === 'Anchor');
      const currentAnchor =
        (ctl.href || '').startsWith('#') &&
        anchors.some((a) => `#${a.name}` === (ctl.href || '').trim())
          ? (ctl.href || '').trim().slice(1)
          : '';
      rows.push(
        {
          key: 'src',
          label: 'Imagen / URL',
          category: 'Contenido',
          render: () => (
            <ImageFieldCell
              value={ctl.src || ''}
              placeholder="foto.png o https://..."
              onChange={(v) => update({src: v})}
              onUpload={onAddAsset}
            />
          ),
        },
        {
          key: 'alt',
          label: 'Texto alt',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={ctl.alt || ''}
              onChange={(e) => update({alt: e.target.value})}
              className={inputCls}
            />
          ),
        },
        {
          key: 'imageHref',
          label: 'Enlace / URL',
          category: 'Comportamiento',
          render: () => (
            <input
              type="text"
              value={ctl.href || ''}
              placeholder="pagina.html, #marcador o https://..."
              onChange={(e) => update({href: e.target.value, actionTarget: e.target.value ? '' : ctl.actionTarget})}
              className={`${inputCls} font-mono text-[11px]`}
            />
          ),
        },
        {
          key: 'imageFormTarget',
          label: 'Ir a formulario',
          category: 'Comportamiento',
          render: () => (
            <select
              value={ctl.actionTarget || ''}
              onChange={(e) =>
                update({
                  actionTarget: e.target.value,
                  href: e.target.value ? '' : ctl.href,
                })
              }
              className={selectCls}
            >
              <option value="">(Ninguno)</option>
              {forms
                .filter((f) => f.id !== activeFormId)
                .map((f) => (
                  <option key={f.id} value={f.form.name}>
                    {f.form.name} — {f.form.caption}
                  </option>
                ))}
            </select>
          ),
        },
        {
          key: 'imageAnchorTarget',
          label: 'Marcador (scroll)',
          category: 'Comportamiento',
          render: () =>
            anchors.length > 0 ? (
              <select
                value={currentAnchor}
                onChange={(e) => {
                  const chosen = e.target.value;
                  if (chosen) {
                    update({href: `#${chosen}`, actionTarget: ''});
                  } else if (currentAnchor) {
                    update({href: ''});
                  }
                }}
                className={selectCls}
              >
                <option value="">(Ninguno)</option>
                {anchors.map((a) => (
                  <option key={a.id} value={a.name}>
                    #{a.name}
                    {a.text ? ` — ${a.text}` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <span className="px-1 text-[10px] text-slate-400 italic truncate">
                Añade un Marcador en Básicos
              </span>
            ),
        },
      );
    }

    if (ctl.type === 'CommandButton') {
      rows.push({
        key: 'bgImage',
        label: 'Imagen fondo',
        category: 'Apariencia',
        render: () => (
          <ImageFieldCell
            value={ctl.bgImage || ''}
            placeholder="boton.png o https://..."
            onChange={(v) => update({bgImage: v})}
            onUpload={onAddAsset}
          />
        ),
      });
    }

    if (ctl.type === 'Link') {
      const anchors = controls.filter((c) => c.type === 'Anchor');
      const currentAnchor =
        (ctl.href || '').startsWith('#') &&
        anchors.some((a) => `#${a.name}` === (ctl.href || '').trim())
          ? (ctl.href || '').trim().slice(1)
          : '';
      rows.push(
        {
          key: 'href',
          label: 'URL / página local',
          category: 'Contenido',
          render: () => (
            <input
              type="text"
              value={ctl.href || ''}
              placeholder="ayuda.html, #marcador o https://..."
              onChange={(e) => update({href: e.target.value})}
              className={`${inputCls} font-mono text-[11px]`}
            />
          ),
        },
        {
          key: 'anchorTarget',
          label: 'Marcador (scroll)',
          category: 'Contenido',
          render: () =>
            anchors.length > 0 ? (
              <select
                value={currentAnchor}
                onChange={(e) => {
                  const chosen = e.target.value;
                  if (chosen) {
                    update({href: `#${chosen}`});
                  } else if (currentAnchor) {
                    update({href: ''});
                  }
                }}
                className={selectCls}
              >
                <option value="">(Ninguno / usar URL)</option>
                {anchors.map((a) => (
                  <option key={a.id} value={a.name}>
                    #{a.name}
                    {a.text ? ` — ${a.text}` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <span className="px-1 text-[10px] text-slate-400 italic truncate">
                Añade un Marcador en Básicos
              </span>
            ),
        },
        {
          key: 'underline',
          label: 'Subrayado',
          category: 'Apariencia',
          render: () => (
            <select
              value={ctl.underline === false ? 'false' : 'true'}
              onChange={(e) => update({underline: e.target.value === 'true'})}
              className={selectCls}
            >
              <option value="true">Sí</option>
              <option value="false">No</option>
            </select>
          ),
        },
        {
          key: 'hoverForeColor',
          label: 'Texto hover',
          category: 'Apariencia',
          render: () => (
            <ColorCell
              value={ctl.hoverForeColor || ''}
              allowTransparent
              clearValue=""
              clearTitle="Sin cambio en hover"
              onChange={(v) => update({hoverForeColor: v})}
            />
          ),
        },
        {
          key: 'hoverBackColor',
          label: 'Fondo hover',
          category: 'Apariencia',
          render: () => (
            <ColorCell
              value={ctl.hoverBackColor || ''}
              allowTransparent
              clearValue=""
              clearTitle="Sin cambio en hover"
              onChange={(v) => update({hoverBackColor: v})}
            />
          ),
        },
      );
    }

    if (ctl.type === 'RadioButton') {
      rows.push({
        key: 'groupName',
        label: 'Grupo radio',
        category: 'Contenido',
        render: () => (
          <input
            type="text"
            value={ctl.groupName || 'grupo1'}
            onChange={(e) => update({groupName: e.target.value})}
            className={`${inputCls} font-mono`}
          />
        ),
      });
    }

    if (
      ctl.type === 'CommandButton' ||
      ctl.type === 'Icon' ||
      ctl.type === 'Card' ||
      ctl.type === 'Alert' ||
      ctl.type === 'Link' ||
      ctl.type === 'PhoneInput' ||
      ctl.type === 'EmailInput' ||
      ctl.type === 'AccountInput'
    ) {
      rows.push({
        key: 'iconClass',
        label: 'Icono FA',
        category: 'Apariencia',
        render: () => (
          <div className="flex items-center gap-1 w-full min-w-0">
            {ctl.iconClass && (
              <i className={`${ctl.iconClass} text-[11px] text-slate-600 shrink-0`} />
            )}
            <input
              type="text"
              value={ctl.iconClass || ''}
              placeholder="fa-solid fa-check"
              onChange={(e) => update({iconClass: e.target.value})}
              className="flex-1 min-w-0 font-mono text-[11px] text-slate-800 bg-transparent outline-none"
            />
            <button
              type="button"
              onClick={() => setIconPickerOpen((o) => !o)}
              className="text-[10px] px-1 py-0.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 shrink-0"
            >
              Elegir
            </button>
          </div>
        ),
      });
    }

    if (ctl.type === 'CheckBox' || ctl.type === 'RadioButton' || ctl.type === 'Toggle') {
      rows.push({
        key: 'checked',
        label: 'Checked',
        category: 'Comportamiento',
        render: () => (
          <select
            value={ctl.checked ? 'true' : 'false'}
            onChange={(e) => update({checked: e.target.value === 'true'})}
            className={selectCls}
          >
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        ),
      });
    }

    if (ctl.type === 'TimePicker') {
      const currentStep = ctl.step === 10 || ctl.step === 30 ? ctl.step : 15;
      rows.push({
        key: 'timeStep',
        label: 'Intervalo (min)',
        category: 'Contenido',
        render: () => (
          <select
            value={String(currentStep)}
            onChange={(e) => {
              const nextStep = Number(e.target.value);
              const validOpts = getTimeOptions(nextStep);
              const nextText = validOpts.includes(ctl.text) ? ctl.text : validOpts[0] || '00:00';
              update({step: nextStep, text: nextText});
            }}
            className={selectCls}
          >
            <option value="10">10 minutos</option>
            <option value="15">15 minutos</option>
            <option value="30">30 minutos</option>
          </select>
        ),
      });
    }

    if (ctl.type === 'Range' || ctl.type === 'ProgressBar' || ctl.type === 'AgeInput') {
      rows.push(
        {
          key: 'min',
          label: 'Min',
          category: 'Contenido',
          render: () => (
            <input
              type="number"
              value={ctl.min ?? 0}
              onChange={(e) => update({min: Number(e.target.value) || 0})}
              className={numCls}
            />
          ),
        },
        {
          key: 'max',
          label: 'Max',
          category: 'Contenido',
          render: () => (
            <input
              type="number"
              value={ctl.max ?? 100}
              onChange={(e) => update({max: Number(e.target.value) || 100})}
              className={numCls}
            />
          ),
        },
      );
      if (ctl.type !== 'AgeInput') {
        rows.push({
          key: 'value',
          label: 'Value',
          category: 'Contenido',
          render: () => (
            <input
              type="number"
              value={ctl.value ?? 50}
              onChange={(e) => update({value: Number(e.target.value) || 0})}
              className={numCls}
            />
          ),
        });
      }
    }

    if (
      ctl.type === 'CommandButton' ||
      ctl.type === 'Alert' ||
      ctl.type === 'Badge' ||
      ctl.type === 'ProgressBar' ||
      ctl.type === 'Card'
    ) {
      rows.push({
        key: 'variant',
        label: 'Variante',
        category: 'Apariencia',
        render: () => (
          <select
            value={ctl.variant}
            onChange={(e) => {
              const v = e.target.value as VariantStyle;
              if (ctl.type === 'CommandButton') {
                onApplyVariantColors(ctl.id, v);
              } else {
                update({variant: v});
              }
            }}
            className={selectCls}
          >
            {VARIANT_OPTIONS.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
        ),
      });
    }

    rows.push(
      {
        key: 'backColor',
        label: 'BackColor',
        category: 'Apariencia',
        render: () => (
          <ColorCell
            value={ctl.backColor}
            allowTransparent
            onChange={(v) => update({backColor: v})}
          />
        ),
      },
      {
        key: 'foreColor',
        label: 'ForeColor',
        category: 'Apariencia',
        render: () => (
          <ColorCell value={ctl.foreColor} onChange={(v) => update({foreColor: v})} />
        ),
      },
      {
        key: 'borderColor',
        label: 'BorderColor',
        category: 'Apariencia',
        render: () => (
          <ColorCell
            value={ctl.borderColor}
            allowTransparent
            onChange={(v) => update({borderColor: v})}
          />
        ),
      },
      {
        key: 'borderWidth',
        label: 'Grosor borde',
        category: 'Apariencia',
        render: () => (
          <input
            type="number"
            min={0}
            max={8}
            value={ctl.borderWidth}
            onChange={(e) => update({borderWidth: Math.max(0, Number(e.target.value) || 0)})}
            className={numCls}
          />
        ),
      },
      {
        key: 'borderRadius',
        label: 'Radio borde',
        category: 'Apariencia',
        render: () => (
          <input
            type="number"
            min={0}
            max={40}
            value={ctl.borderRadius}
            onChange={(e) => update({borderRadius: Math.max(0, Number(e.target.value) || 0)})}
            className={numCls}
          />
        ),
      },
      {
        key: 'shadow',
        label: 'Sombra',
        category: 'Apariencia',
        render: () => (
          <select
            value={ctl.shadow}
            onChange={(e) => update({shadow: e.target.value as ControlItem['shadow']})}
            className={selectCls}
          >
            <option value="none">Ninguna</option>
            <option value="sm">Suave</option>
            <option value="md">Media</option>
            <option value="lg">Marcada</option>
          </select>
        ),
      },
      {
        key: 'opacity',
        label: 'Opacidad',
        category: 'Apariencia',
        render: () => (
          <input
            type="number"
            min={0.1}
            max={1}
            step={0.1}
            value={ctl.opacity}
            onChange={(e) =>
              update({opacity: Math.max(0.1, Math.min(1, Number(e.target.value) || 1))})
            }
            className={numCls}
          />
        ),
      },
      {
        key: 'fontFamily',
        label: 'Font',
        category: 'Tipografía',
        render: () => (
          <select
            value={ctl.fontFamily}
            onChange={(e) => update({fontFamily: e.target.value})}
            className={selectCls}
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        ),
      },
      {
        key: 'fontSize',
        label: 'Tamaño (px)',
        category: 'Tipografía',
        render: () => (
          <input
            type="number"
            min={9}
            max={72}
            value={ctl.fontSize}
            onChange={(e) => update({fontSize: Math.max(9, Number(e.target.value) || 13)})}
            className={numCls}
          />
        ),
      },
      {
        key: 'fontWeight',
        label: 'Peso fuente',
        category: 'Tipografía',
        render: () => (
          <select
            value={ctl.fontWeight}
            onChange={(e) => update({fontWeight: e.target.value as ControlItem['fontWeight']})}
            className={selectCls}
          >
            <option value="400">Regular (400)</option>
            <option value="500">Medio (500)</option>
            <option value="600">Seminegrita (600)</option>
            <option value="700">Negrita (700)</option>
          </select>
        ),
      },
      {
        key: 'textAlign',
        label: 'Alineación',
        category: 'Tipografía',
        render: () => (
          <select
            value={ctl.textAlign}
            onChange={(e) => update({textAlign: e.target.value as ControlItem['textAlign']})}
            className={selectCls}
          >
            <option value="left">Izquierda</option>
            <option value="center">Centro</option>
            <option value="right">Derecha</option>
          </select>
        ),
      },
      {
        key: 'visible',
        label: 'Visible',
        category: 'Comportamiento',
        render: () => (
          <select
            value={ctl.visible ? 'true' : 'false'}
            onChange={(e) => update({visible: e.target.value === 'true'})}
            className={selectCls}
          >
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        ),
      },
      {
        key: 'enabled',
        label: 'Enabled (activo)',
        category: 'Comportamiento',
        render: () => (
          <select
            value={ctl.enabled ? 'true' : 'false'}
            onChange={(e) => update({enabled: e.target.value === 'true'})}
            className={selectCls}
          >
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        ),
      },
      {
        key: 'locked',
        label: 'Bloqueado (diseño)',
        category: 'Comportamiento',
        render: () => (
          <select
            value={ctl.locked ? 'true' : 'false'}
            onChange={(e) => update({locked: e.target.value === 'true'})}
            className={selectCls}
          >
            <option value="false">No</option>
            <option value="true">Sí</option>
          </select>
        ),
      },
      {
        key: 'customClass',
        label: 'Clases CSS',
        category: 'Estilos web',
        render: () => (
          <input
            type="text"
            value={ctl.customClass || ''}
            placeholder="Tailwind / Bootstrap"
            onChange={(e) => update({customClass: e.target.value})}
            className={`${inputCls} font-mono text-[11px]`}
          />
        ),
      },
      {
        key: 'customCss',
        label: 'CSS (normal)',
        category: 'Estilos web',
        render: () => (
          <textarea
            rows={2}
            value={ctl.customCss || ''}
            placeholder="transition: transform 0.3s;"
            onChange={(e) => update({customCss: e.target.value})}
            spellCheck={false}
            className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
          />
        ),
      },
      {
        key: 'customHoverCss',
        label: 'CSS (hover)',
        category: 'Estilos web',
        render: () => (
          <textarea
            rows={2}
            value={ctl.customHoverCss || ''}
            placeholder="transform: scale(1.2);"
            onChange={(e) => update({customHoverCss: e.target.value})}
            spellCheck={false}
            className={`${inputCls} font-mono text-[10px] py-1 leading-snug resize-y`}
          />
        ),
      },
    );

    if (
      ctl.type === 'TextBox' ||
      ctl.type === 'PhoneInput' ||
      ctl.type === 'EmailInput' ||
      ctl.type === 'AccountInput' ||
      ctl.type === 'AgeInput' ||
      ctl.type === 'TextArea' ||
      ctl.type === 'ComboBox' ||
      ctl.type === 'DateInput' ||
      ctl.type === 'TimePicker'
    ) {
      rows.push({
        key: 'required',
        label: 'Obligatorio',
        category: 'Comportamiento',
        render: () => (
          <select
            value={ctl.required ? 'true' : 'false'}
            onChange={(e) => update({required: e.target.value === 'true'})}
            className={selectCls}
          >
            <option value="false">No</option>
            <option value="true">Sí</option>
          </select>
        ),
      });
    }

    if (ctl.type === 'CommandButton') {
      rows.push({
        key: 'onClickAction',
        label: 'Evento Click',
        category: 'Interacción',
        render: () => (
          <select
            value={ctl.onClickAction}
            onChange={(e) => update({onClickAction: e.target.value as OnClickAction})}
            className={selectCls}
          >
            {ACTION_OPTIONS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        ),
      });
      if (
        ctl.onClickAction === 'alert' ||
        ctl.onClickAction === 'validateForm' ||
        ctl.onClickAction === 'saveRecord'
      ) {
        rows.push({
          key: 'actionMessage',
          label: 'Mensaje aviso',
          category: 'Interacción',
          render: () => (
            <input
              type="text"
              value={ctl.actionMessage || ''}
              onChange={(e) => update({actionMessage: e.target.value})}
              className={inputCls}
            />
          ),
        });
      }
      if (ctl.onClickAction === 'openUrl') {
        rows.push({
          key: 'href',
          label: 'URL destino',
          category: 'Interacción',
          render: () => (
            <input
              type="text"
              value={ctl.href || ''}
              placeholder="https://... o ayuda.html"
              onChange={(e) => update({href: e.target.value})}
              className={`${inputCls} font-mono text-[11px]`}
            />
          ),
        });
      }
      if (ctl.onClickAction === 'openForm') {
        rows.push({
          key: 'actionTarget',
          label: 'Formulario destino',
          category: 'Interacción',
          render: () => (
            <select
              value={ctl.actionTarget || ''}
              onChange={(e) => update({actionTarget: e.target.value})}
              className={`${selectCls} font-mono`}
            >
              <option value="">Seleccionar...</option>
              {forms.map((f) => (
                <option key={f.id} value={f.form.name}>
                  {f.form.name} ({getFormHtmlFilename(f.form.name)})
                </option>
              ))}
            </select>
          ),
        });
      }
      if (ctl.onClickAction === 'toggleVisible' || ctl.onClickAction === 'loadRecords') {
        const list =
          ctl.onClickAction === 'loadRecords'
            ? controls.filter((c) => c.type === 'Table')
            : controls;
        rows.push({
          key: 'actionTarget',
          label: ctl.onClickAction === 'loadRecords' ? 'DataGrid destino' : 'Control destino',
          category: 'Interacción',
          render: () => (
            <select
              value={ctl.actionTarget || ''}
              onChange={(e) => update({actionTarget: e.target.value})}
              className={`${selectCls} font-mono`}
            >
              <option value="">
                {ctl.onClickAction === 'loadRecords' ? 'Todos los DataGrid' : 'Seleccionar...'}
              </option>
              {list.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          ),
        });
      }
      if (ctl.onClickAction === 'sendEmail') {
        rows.push(
          {
            key: 'emailTo',
            label: 'Para (email)',
            category: 'Interacción',
            render: () => (
              <input
                type="email"
                value={ctl.emailTo || ''}
                placeholder="contacto@empresa.com"
                onChange={(e) => update({emailTo: e.target.value})}
                className={`${inputCls} font-mono text-[11px]`}
              />
            ),
          },
          {
            key: 'emailSubject',
            label: 'Asunto',
            category: 'Interacción',
            render: () => (
              <input
                type="text"
                value={ctl.emailSubject || ''}
                placeholder="Consulta desde el formulario"
                onChange={(e) => update({emailSubject: e.target.value})}
                className={inputCls}
              />
            ),
          },
          {
            key: 'emailBody',
            label: 'Mensaje inicial',
            category: 'Interacción',
            render: () => (
              <textarea
                value={ctl.emailBody || ''}
                onChange={(e) => update({emailBody: e.target.value})}
                placeholder="Se añadirán los datos del formulario automáticamente"
                rows={2}
                className="w-full p-1 text-[11px] bg-transparent outline-none resize-y"
              />
            ),
          },
        );
      }
      if (ctl.onClickAction === 'customJs') {
        rows.push({
          key: 'customJs',
          label: 'Script JS',
          category: 'Interacción',
          render: () => (
            <textarea
              value={ctl.customJs || ''}
              onChange={(e) => update({customJs: e.target.value})}
              placeholder='$("#txtNombre").val("Hola");'
              rows={2}
              className="w-full p-1 font-mono text-[11px] bg-transparent outline-none resize-y"
            />
          ),
        });
      }
    }

    return rows;
  };

  const rawRows = selectedControl ? buildControlRows(selectedControl) : buildFormRows();
  const normalizedFilter = filterQuery.trim().toLowerCase();
  const filteredRows = normalizedFilter
    ? rawRows.filter(
        (r) =>
          r.label.toLowerCase().includes(normalizedFilter) ||
          r.key.toLowerCase().includes(normalizedFilter) ||
          r.category.toLowerCase().includes(normalizedFilter),
      )
    : rawRows;

  const groupedCategories = Array.from(new Set(filteredRows.map((r) => r.category)));
  const alphaRows = [...filteredRows].sort((a, b) => a.label.localeCompare(b.label, 'es'));

  const cdnItems: Array<{key: keyof LibraryConfig; name: string; detail: string}> = [
    {key: 'tailwind', name: 'Tailwind CSS', detail: 'Utilidades CSS por CDN'},
    {key: 'bootstrap', name: 'Bootstrap 5.3', detail: 'Ventanas, formularios y tablas'},
    {key: 'jquery', name: 'jQuery 3.7', detail: 'Interactividad y eventos'},
    {key: 'fontawesome', name: 'Font Awesome 6.5', detail: 'Iconos vectoriales por CDN'},
  ];

  return (
    <div
      ref={panelRef}
      className={`relative shrink-0 h-full min-h-0 transition-[width] duration-200 ${
        pinned ? 'w-[312px]' : 'w-[36px]'
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
    >
      {/* Collapsed right-edge trigger rail */}
      {!pinned && (
        <div
          aria-hidden={isExpanded}
          className="h-full w-[36px] bg-white border-l border-slate-300 flex flex-col items-center py-3 gap-3 cursor-pointer select-none hover:bg-slate-50 transition-colors"
          title="Pasa el ratón para abrir Propiedades y Formularios"
        >
          <SlidersHorizontal className="w-4 h-4 text-blue-700 shrink-0" />
          <span
            className="text-[11px] font-semibold tracking-wider uppercase text-slate-600 whitespace-nowrap"
            style={{writingMode: 'vertical-rl'}}
          >
            Propiedades y Formularios
          </span>
          <div className="mt-auto text-[10px] font-mono tabular-nums text-slate-400">
            {forms.length}
          </div>
        </div>
      )}

      <aside
        aria-label="Explorador y propiedades"
        className={`w-[312px] bg-white border-l border-slate-300 flex flex-col min-h-0 transition-all duration-200 ${
          pinned
            ? 'relative h-full'
            : `absolute right-0 top-0 bottom-0 z-40 shadow-2xl ${
                isExpanded
                  ? 'translate-x-0 opacity-100 pointer-events-auto'
                  : 'translate-x-[320px] opacity-0 pointer-events-none'
              }`
        }`}
      >
        <datalist id="vf-entity-list">
          {availableEntities.map((ent) => (
            <option key={ent} value={ent} />
          ))}
        </datalist>

        {/* Upper mini-panel: Project Forms / Controls / JsonStorage / CDN */}
        <div className="h-[240px] shrink-0 flex flex-col border-b border-slate-300 min-h-0">
          <div className="h-8 px-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5 overflow-x-auto ide-scroll min-w-0">
              {[
                {id: 'forms', label: `Forms (${forms.length})`},
                {id: 'controls', label: `Controles`},
                {id: 'data', label: 'Datos'},
                {id: 'cdn', label: 'CDN'},
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExplorerTab(tab.id as typeof explorerTab)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                    explorerTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                cancelClose();
                setPinned((p) => !p);
                if (!pinned) setHovered(true);
              }}
              title={pinned ? 'Desfijar (ocultar automáticamente)' : 'Fijar panel abierto'}
              aria-label={pinned ? 'Desfijar panel' : 'Fijar panel'}
              className={`p-1 rounded shrink-0 transition-colors ${
                pinned
                  ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                  : 'text-slate-500 hover:bg-slate-200 hover:text-slate-800'
              }`}
            >
              {pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
            </button>
          </div>

        {explorerTab === 'forms' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-2 py-1.5 border-b border-slate-200 flex items-center gap-1.5 bg-slate-50/70">
              <input
                type="text"
                value={projectName}
                onChange={(e) => onChangeProjectName(e.target.value)}
                aria-label="Nombre del proyecto"
                className="flex-1 min-w-0 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800 bg-white border border-slate-200 rounded focus:border-blue-600 outline-none"
              />
              <button
                type="button"
                onClick={onAddForm}
                title="Añadir nuevo formulario"
                className="px-1.5 py-0.5 text-[11px] font-medium bg-blue-700 hover:bg-blue-800 text-white rounded flex items-center gap-0.5 shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>Nuevo</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto ide-scroll divide-y divide-slate-100">
              {forms.map((entry) => {
                const active = entry.id === activeFormId;
                return (
                  <div
                    key={entry.id}
                    onClick={() => onSelectForm(entry.id)}
                    className={`px-2.5 py-1.5 flex items-center justify-between gap-1 text-xs cursor-pointer group ${
                      active
                        ? 'bg-blue-50 text-blue-900 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 truncate">
                      <div className="flex items-center gap-1.5">
                        <i
                          className={`fa-solid fa-window-maximize text-[10px] ${
                            active ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <span className="font-mono text-[11px] truncate">{entry.form.name}</span>
                      </div>
                      <div className="text-[10px] font-normal text-slate-500 pl-4 truncate">
                        Entidad: {inferEntityName(entry.form.name)} · {entry.controls.length} ctrls
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateForm(entry.id);
                        }}
                        title="Duplicar formulario"
                        className="p-0.5 rounded hover:bg-slate-200 text-slate-500"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {forms.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteForm(entry.id);
                          }}
                          title="Eliminar formulario"
                          className="p-0.5 rounded hover:bg-red-100 text-slate-500 hover:text-red-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-2 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-500 truncate">
                <strong className="font-mono">{getFormHtmlFilename(form.name)}</strong>
                {Object.keys(assets || {}).length > 0 && ` · ${Object.keys(assets).length} img`}
              </span>
              <button
                type="button"
                onClick={onExportAllForms}
                className="px-1.5 py-0.5 text-[10px] font-semibold text-blue-800 hover:bg-blue-100 rounded flex items-center gap-1 shrink-0"
              >
                <Download className="w-3 h-3" />
                <span>ZIP</span>
              </button>
            </div>
          </div>
        )}

        {explorerTab === 'controls' && (
          <div className="flex-1 overflow-y-auto ide-scroll divide-y divide-slate-100">
            <button
              type="button"
              onClick={() => onSelect([])}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left text-xs transition-colors ${
                selectedIds.length === 0
                  ? 'bg-blue-50 text-blue-900 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate flex items-center gap-2">
                <i className="fa-solid fa-window-maximize text-[11px] text-blue-700" />
                <span className="font-mono">{form.name}</span>
              </span>
              <span className="text-[11px] text-slate-400">Form</span>
            </button>

            {sortedList.map((ctl) => {
              const isSel = selectedIds.includes(ctl.id);
              return (
                <div
                  key={ctl.id}
                  onClick={() => onSelect([ctl.id])}
                  className={`px-3 py-1 flex items-center justify-between gap-1 text-xs cursor-pointer group ${
                    isSel
                      ? 'bg-blue-50 text-blue-900 font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 truncate flex items-center gap-1.5">
                    <span className="font-mono text-[11px] truncate">{ctl.name}</span>
                    <span className="text-[10px] text-slate-400 truncate">{ctl.type}</span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveZOrder(ctl.id, 'up');
                      }}
                      title="Traer adelante"
                      className="p-0.5 hover:bg-slate-200 rounded text-slate-500"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveZOrder(ctl.id, 'down');
                      }}
                      title="Enviar atrás"
                      className="p-0.5 hover:bg-slate-200 rounded text-slate-500"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateControl(ctl.id, {visible: !ctl.visible});
                      }}
                      title={ctl.visible ? 'Ocultar' : 'Mostrar'}
                      className="p-0.5 hover:bg-slate-200 rounded text-slate-500"
                    >
                      {ctl.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateControl(ctl.id, {locked: !ctl.locked});
                      }}
                      title={ctl.locked ? 'Desbloquear' : 'Bloquear'}
                      className="p-0.5 hover:bg-slate-200 rounded text-slate-500"
                    >
                      {ctl.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteControl(ctl.id);
                      }}
                      title="Eliminar"
                      className="p-0.5 hover:bg-red-100 rounded text-slate-500 hover:text-red-700"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {explorerTab === 'data' && (
          <div className="flex-1 overflow-y-auto ide-scroll p-2.5 space-y-2.5 text-[11px]">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Database className="w-3.5 h-3.5 text-blue-700" />
              <span>JSONBin → JS.net → JS.com → FTP</span>
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Modo de almacenamiento</label>
              <select
                value={storage.mode || 'auto'}
                onChange={(e) =>
                  onUpdateStorage({
                    mode: e.target.value as StorageMode,
                    fallbackProvider: 'jsonbin',
                  })
                }
                className="w-full px-1.5 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded focus:bg-white focus:border-blue-600 outline-none cursor-pointer"
              >
                <option value="auto">Auto (JSONBin.io → JsonStorage.net → JsonStorage.com → FTP)</option>
                <option value="jsonbin">Solo JSONBin.io</option>
                <option value="jsonstorage">Solo JsonStorage.net</option>
                <option value="jsonstorage_com">Solo JsonStorage.com</option>
                <option value="ftp">Solo FTP (.json en raíz)</option>
              </select>
            </div>

            <div className="p-2 bg-amber-50/60 border border-amber-200/80 rounded space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-slate-800">1º · JSONBin.io (Principal)</span>
                {jsonbinConfigured !== null && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                      jsonbinConfigured && jsonbinKeyValid !== false
                        ? 'bg-emerald-100 text-emerald-800'
                        : jsonbinConfigured && jsonbinKeyValid === false
                          ? 'bg-amber-200 text-amber-900'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {jsonbinConfigured && jsonbinKeyValid !== false
                      ? 'Configurado en servidor'
                      : jsonbinConfigured && jsonbinKeyValid === false
                        ? 'Revisa formato en Secrets'
                        : 'Sin clave en Secrets'}
                  </span>
                )}
              </div>
              <div>
                <label className="block text-[10px] text-slate-600 mb-0.5">
                  X-Master-Key / Access Key (exportación HTML5)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder={jsonbinConfigured ? 'Usando clave del servidor' : 'Pega tu X-Master-Key'}
                  value={storage.fallbackApiKey || ''}
                  onChange={(e) =>
                    onUpdateStorage({
                      fallbackProvider: 'jsonbin',
                      fallbackApiKey: e.target.value.trim(),
                    })
                  }
                  className="w-full px-1.5 py-1 font-mono text-[10px] bg-white border border-slate-200 rounded focus:border-blue-600 outline-none"
                />
              </div>
              <p className="text-[9.5px] text-slate-500 leading-snug">
                Servicio principal en modo automático. Los archivos HTML5 exportados/FTP necesitan
                la clave aquí para conectar directamente.
              </p>
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">
                2º · JsonStorage.net (respaldo) — Key ID (x-api-key)
              </label>
              <input
                type="text"
                value={storage.apiKey}
                onChange={(e) => onUpdateStorage({apiKey: e.target.value.trim()})}
                className="w-full px-1.5 py-1 font-mono text-[10px] bg-slate-50 border border-slate-200 rounded focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>

            <div className="p-2 bg-emerald-50/60 border border-emerald-200/80 rounded space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-slate-800">3º · JsonStorage.com</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded font-medium bg-emerald-100 text-emerald-800">
                  Sin API key
                </span>
              </div>
              <p className="text-[9.5px] text-slate-500 leading-snug">
                Servicio independiente gratuito (máx. 100 KB, caduca a los 30 días sin escritura).
                No requiere registro ni clave; guarda la URL y clave de edición por entidad.
              </p>
            </div>

            <div className="p-2 bg-sky-50/70 border border-sky-200/80 rounded space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-slate-800">4º · Respaldo FTP (.json)</span>
                {(ftpOverride?.host?.trim() || ftpConfigured !== null) && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                      ftpOverride?.host?.trim()
                        ? 'bg-blue-100 text-blue-800'
                        : ftpConfigured
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {ftpOverride?.host?.trim()
                      ? 'FTP temporal activo'
                      : ftpConfigured
                        ? 'Listo en servidor'
                        : 'Sin configurar'}
                  </span>
                )}
              </div>
              <p className="text-[9.5px] text-slate-500 leading-snug">
                Solo si fallan JSONBin.io, JsonStorage.net y JsonStorage.com, guarda y lee{' '}
                <strong className="font-mono text-slate-700">{entityName}.json</strong> en la raíz
                del servidor FTP usando el proxy interno.
              </p>
            </div>

            <div className="p-2 bg-slate-50 border border-slate-200 rounded space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  Entidad: <strong className="font-mono text-slate-900">{entityName}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleTestStorage}
                  disabled={testing}
                  className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-medium hover:bg-slate-100 flex items-center gap-1"
                >
                  <RefreshCw className={`w-2.5 h-2.5 ${testing ? 'animate-spin' : ''}`} />
                  <span>Probar</span>
                </button>
              </div>
              {testResult && <div className="text-[10px] text-blue-800">{testResult}</div>}
              {(storage.collections[entityName]?.fallbackUri ||
                storage.collections[entityName]?.fallbackBinId) && (
                <div className="text-[10px] font-mono text-amber-800 break-all">
                  <span className="font-sans font-semibold text-amber-900">JB: </span>
                  {storage.collections[entityName].fallbackUri ||
                    storage.collections[entityName].fallbackBinId}
                </div>
              )}
              {storage.collections[entityName]?.uri && (
                <div className="text-[10px] font-mono text-slate-500 break-all">
                  <span className="font-sans font-semibold text-slate-600">JS.net: </span>
                  {storage.collections[entityName].uri}
                </div>
              )}
              {(storage.collections[entityName]?.jsComUrl ||
                storage.collections[entityName]?.jsComId) && (
                <div className="text-[10px] font-mono text-emerald-800 break-all">
                  <span className="font-sans font-semibold text-emerald-900">JS.com: </span>
                  {storage.collections[entityName].jsComUrl ||
                    storage.collections[entityName].jsComId}
                </div>
              )}
              {storage.collections[entityName]?.ftpFile && (
                <div className="text-[10px] font-mono text-sky-800 break-all">
                  <span className="font-sans font-semibold text-sky-900">FTP: </span>
                  {storage.collections[entityName].ftpUrl ||
                    storage.collections[entityName].ftpFile}
                </div>
              )}
            </div>

            <div>
              <div className="text-[10px] font-semibold text-slate-500 mb-1">
                Esquema deducido ({inferredSchema.length} campos)
              </div>
              {inferredSchema.length === 0 ? (
                <p className="text-[10px] text-slate-400">Añade controles de entrada al formulario.</p>
              ) : (
                <div className="border border-slate-200 rounded divide-y divide-slate-100">
                  {inferredSchema.map((f) => (
                    <div key={f.controlId} className="px-2 py-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-slate-800 truncate">{f.fieldName}</span>
                      <span className="text-[10px] text-slate-500 shrink-0">{f.fieldType}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {explorerTab === 'cdn' && (
          <div className="flex-1 overflow-y-auto ide-scroll p-2.5 space-y-2">
            <p className="text-[11px] text-slate-500 leading-snug">
              Librerías CDN incluidas al exportar a HTML5:
            </p>
            {cdnItems.map((lib) => (
              <label
                key={lib.key}
                className="flex items-start gap-2 p-1.5 rounded border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={libraries[lib.key]}
                  onChange={(e) => onUpdateLibraries({[lib.key]: e.target.checked})}
                  className="mt-0.5 accent-blue-700"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800">{lib.name}</div>
                  <div className="text-[11px] text-slate-500">{lib.detail}</div>
                </div>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Lower main panel: Classic VB6 Properties Grid */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="h-8 px-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
          <span className="text-[12px] font-semibold text-slate-700">Propiedades</span>
          <div className="flex items-center gap-0.5 bg-slate-200/70 p-0.5 rounded">
            <button
              type="button"
              onClick={() => setSortMode('category')}
              className={`px-1.5 py-0.5 text-[10px] font-medium rounded transition-colors ${
                sortMode === 'category' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Categorías
            </button>
            <button
              type="button"
              onClick={() => setSortMode('alpha')}
              className={`px-1.5 py-0.5 text-[10px] font-medium rounded transition-colors ${
                sortMode === 'alpha' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              A–Z
            </button>
          </div>
        </div>

        <div className="p-2 border-b border-slate-200 space-y-1.5 bg-slate-50/60">
          <select
            value={selectedControl?.id || '__form__'}
            onChange={(e) => onSelect(e.target.value === '__form__' ? [] : [e.target.value])}
            aria-label="Objeto seleccionado"
            className="w-full px-2 py-1 text-xs font-medium bg-white border border-slate-300 rounded focus:border-blue-600 focus:outline-none text-slate-900"
          >
            <option value="__form__">{form.name} (Formulario)</option>
            {controls.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Buscar propiedad..."
              aria-label="Buscar propiedad"
              className="w-full pl-7 pr-2 py-1 text-[11px] bg-white border border-slate-200 rounded focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {iconPickerOpen && selectedControl && (
          <div className="p-2 bg-slate-50 border-b border-slate-200">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-700">
                Iconos Font Awesome ({POPULAR_FA_ICONS.length})
              </span>
              <button
                type="button"
                onClick={() => setIconPickerOpen(false)}
                className="text-[11px] text-slate-500 hover:text-slate-900"
              >
                Cerrar
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1 max-h-56 overflow-y-auto ide-scroll pr-1">
              {POPULAR_FA_ICONS.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  title={cls}
                  onClick={() => {
                    onUpdateControl(selectedControl.id, {iconClass: cls});
                    setIconPickerOpen(false);
                  }}
                  className={`h-7 rounded border flex items-center justify-center text-xs transition-colors ${
                    selectedControl.iconClass === cls
                      ? 'bg-blue-700 text-white border-blue-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50 hover:border-blue-400'
                  }`}
                >
                  <i className={cls} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto ide-scroll">
          {selectedIds.length > 1 ? (
            <div className="p-4 text-xs text-slate-600 space-y-3">
              <div>
                <p className="font-semibold text-slate-800 mb-1">
                  {selectedIds.length} controles seleccionados
                </p>
                <p className="leading-relaxed">
                  Puedes arrastrarlos juntos, alinearlos o duplicarlos para crear copias con el mismo estilo.
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                {onDuplicateSelected && (
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    className="w-full px-3 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar selección ({selectedIds.length})</span>
                  </button>
                )}
                {onDeleteSelected && (
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    className="w-full px-3 py-1.5 rounded bg-white hover:bg-red-50 text-red-700 border border-red-200 font-medium flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar selección</span>
                  </button>
                )}
              </div>
            </div>
          ) : sortMode === 'category' ? (
            groupedCategories.map((cat) => (
              <div key={cat}>
                <div className="px-2.5 py-1 bg-slate-100 border-y border-slate-200 text-[11px] font-semibold text-slate-700 sticky top-0 z-10">
                  {cat}
                </div>
                <div className="divide-y divide-slate-200">
                  {filteredRows
                    .filter((r) => r.category === cat)
                    .map((row) => (
                      <div key={row.key} className="grid grid-cols-[120px_1fr] min-h-[28px] bg-white">
                        <div className="px-2 py-1 text-[11px] text-slate-700 bg-slate-50/70 border-r border-slate-200 flex items-center truncate">
                          {row.label}
                        </div>
                        <div className="flex items-center px-1 min-w-0">{row.render()}</div>
                      </div>
                    ))}
                </div>
              </div>
            ))
          ) : (
            <div className="divide-y divide-slate-200">
              {alphaRows.map((row) => (
                <div key={row.key} className="grid grid-cols-[120px_1fr] min-h-[28px] bg-white">
                  <div className="px-2 py-1 text-[11px] text-slate-700 bg-slate-50/70 border-r border-slate-200 flex items-center truncate">
                    {row.label}
                  </div>
                  <div className="flex items-center px-1 min-w-0">{row.render()}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedControl &&
          (selectedControl.type === 'CommandButton' || selectedControl.type === 'Alert') && (
            <div className="px-2.5 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
              <span>Estilos rápidos</span>
              <div className="flex items-center gap-1">
                {(['primary', 'success', 'danger', 'warning', 'dark'] as VariantStyle[]).map(
                  (v) => (
                    <button
                      key={v}
                      type="button"
                      title={v}
                      onClick={() => onApplyVariantColors(selectedControl.id, v)}
                      className="w-4 h-4 rounded-[3px] border border-black/15"
                      style={{backgroundColor: VARIANT_COLORS[v].bg}}
                    />
                  ),
                )}
              </div>
            </div>
          )}
      </div>
      </aside>
    </div>
  );
};
