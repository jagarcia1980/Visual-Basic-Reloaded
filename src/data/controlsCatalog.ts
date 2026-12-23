import {ControlItem, ControlType, SimpleTableStyle, VariantStyle} from '../types/ui';

export interface ToolboxItem {
  type: ControlType;
  label: string;
  prefix: string;
  category: 'Básicos' | 'Campos formateados' | 'Entrada y selección' | 'Contenedores y datos';
  defaultWidth: number;
  defaultHeight: number;
  faIcon: string;
}

export const TOOLBOX_ITEMS: ToolboxItem[] = [
  // Básicos
  {
    type: 'Label',
    label: 'Etiqueta',
    prefix: 'lbl',
    category: 'Básicos',
    defaultWidth: 140,
    defaultHeight: 26,
    faIcon: 'fa-solid fa-font',
  },
  {
    type: 'TextBox',
    label: 'Texto',
    prefix: 'txt',
    category: 'Básicos',
    defaultWidth: 200,
    defaultHeight: 38,
    faIcon: 'fa-solid fa-i-cursor',
  },
  {
    type: 'TextArea',
    label: 'Área texto',
    prefix: 'txa',
    category: 'Básicos',
    defaultWidth: 260,
    defaultHeight: 92,
    faIcon: 'fa-solid fa-align-left',
  },
  {
    type: 'CommandButton',
    label: 'Botón',
    prefix: 'cmd',
    category: 'Básicos',
    defaultWidth: 140,
    defaultHeight: 40,
    faIcon: 'fa-regular fa-square',
  },
  {
    type: 'Link',
    label: 'Enlace',
    prefix: 'lnk',
    category: 'Básicos',
    defaultWidth: 140,
    defaultHeight: 26,
    faIcon: 'fa-solid fa-link',
  },
  {
    type: 'Image',
    label: 'Imagen',
    prefix: 'img',
    category: 'Básicos',
    defaultWidth: 180,
    defaultHeight: 120,
    faIcon: 'fa-regular fa-image',
  },
  {
    type: 'Icon',
    label: 'Icono',
    prefix: 'ico',
    category: 'Básicos',
    defaultWidth: 44,
    defaultHeight: 44,
    faIcon: 'fa-solid fa-icons',
  },
  {
    type: 'Anchor',
    label: 'Marcador',
    prefix: 'mrc',
    category: 'Básicos',
    defaultWidth: 200,
    defaultHeight: 28,
    faIcon: 'fa-solid fa-bookmark',
  },
  {
    type: 'SimpleTable',
    label: 'Tabla',
    prefix: 'tba',
    category: 'Básicos',
    defaultWidth: 380,
    defaultHeight: 170,
    faIcon: 'fa-solid fa-table-cells',
  },
  {
    type: 'HtmlBlock',
    label: 'HTML5',
    prefix: 'htm',
    category: 'Básicos',
    defaultWidth: 320,
    defaultHeight: 160,
    faIcon: 'fa-solid fa-code',
  },
  // Campos formateados
  {
    type: 'PhoneInput',
    label: 'Teléfono',
    prefix: 'tel',
    category: 'Campos formateados',
    defaultWidth: 200,
    defaultHeight: 38,
    faIcon: 'fa-solid fa-phone',
  },
  {
    type: 'EmailInput',
    label: 'Email',
    prefix: 'ema',
    category: 'Campos formateados',
    defaultWidth: 220,
    defaultHeight: 38,
    faIcon: 'fa-regular fa-envelope',
  },
  {
    type: 'AccountInput',
    label: 'Cuenta / IBAN',
    prefix: 'iba',
    category: 'Campos formateados',
    defaultWidth: 260,
    defaultHeight: 38,
    faIcon: 'fa-solid fa-credit-card',
  },
  {
    type: 'AgeInput',
    label: 'Edad',
    prefix: 'eda',
    category: 'Campos formateados',
    defaultWidth: 110,
    defaultHeight: 38,
    faIcon: 'fa-solid fa-cake-candles',
  },
  // Entrada y selección
  {
    type: 'CheckBox',
    label: 'Casilla',
    prefix: 'chk',
    category: 'Entrada y selección',
    defaultWidth: 180,
    defaultHeight: 28,
    faIcon: 'fa-regular fa-square-check',
  },
  {
    type: 'RadioButton',
    label: 'Opción',
    prefix: 'opt',
    category: 'Entrada y selección',
    defaultWidth: 160,
    defaultHeight: 28,
    faIcon: 'fa-regular fa-circle-dot',
  },
  {
    type: 'ComboBox',
    label: 'Desplegable',
    prefix: 'cbo',
    category: 'Entrada y selección',
    defaultWidth: 200,
    defaultHeight: 38,
    faIcon: 'fa-solid fa-caret-down',
  },
  {
    type: 'ListBox',
    label: 'Lista',
    prefix: 'lst',
    category: 'Entrada y selección',
    defaultWidth: 200,
    defaultHeight: 112,
    faIcon: 'fa-solid fa-list',
  },
  {
    type: 'DateInput',
    label: 'Fecha',
    prefix: 'dat',
    category: 'Entrada y selección',
    defaultWidth: 180,
    defaultHeight: 38,
    faIcon: 'fa-regular fa-calendar',
  },
  {
    type: 'TimePicker',
    label: 'Hora 24h',
    prefix: 'hor',
    category: 'Entrada y selección',
    defaultWidth: 140,
    defaultHeight: 38,
    faIcon: 'fa-regular fa-clock',
  },
  {
    type: 'ColorPicker',
    label: 'Color',
    prefix: 'clr',
    category: 'Entrada y selección',
    defaultWidth: 150,
    defaultHeight: 38,
    faIcon: 'fa-solid fa-palette',
  },
  {
    type: 'Range',
    label: 'Deslizador',
    prefix: 'rng',
    category: 'Entrada y selección',
    defaultWidth: 200,
    defaultHeight: 34,
    faIcon: 'fa-solid fa-sliders',
  },
  {
    type: 'Toggle',
    label: 'Interruptor',
    prefix: 'tgl',
    category: 'Entrada y selección',
    defaultWidth: 170,
    defaultHeight: 30,
    faIcon: 'fa-solid fa-toggle-on',
  },
  // Contenedores y datos
  {
    type: 'Frame',
    label: 'Marco',
    prefix: 'fra',
    category: 'Contenedores y datos',
    defaultWidth: 320,
    defaultHeight: 190,
    faIcon: 'fa-regular fa-object-group',
  },
  {
    type: 'Card',
    label: 'Tarjeta',
    prefix: 'crd',
    category: 'Contenedores y datos',
    defaultWidth: 260,
    defaultHeight: 130,
    faIcon: 'fa-solid fa-window-maximize',
  },
  {
    type: 'Product',
    label: 'Producto',
    prefix: 'prd',
    category: 'Contenedores y datos',
    defaultWidth: 320,
    defaultHeight: 510,
    faIcon: 'fa-solid fa-box-open',
  },
  {
    type: 'Alert',
    label: 'Aviso',
    prefix: 'alr',
    category: 'Contenedores y datos',
    defaultWidth: 320,
    defaultHeight: 54,
    faIcon: 'fa-solid fa-circle-info',
  },
  {
    type: 'Badge',
    label: 'Insignia',
    prefix: 'bdg',
    category: 'Contenedores y datos',
    defaultWidth: 96,
    defaultHeight: 26,
    faIcon: 'fa-solid fa-tag',
  },
  {
    type: 'ProgressBar',
    label: 'Progreso',
    prefix: 'prg',
    category: 'Contenedores y datos',
    defaultWidth: 240,
    defaultHeight: 24,
    faIcon: 'fa-solid fa-bars-progress',
  },
  {
    type: 'Table',
    label: 'DataGrid',
    prefix: 'tbl',
    category: 'Contenedores y datos',
    defaultWidth: 460,
    defaultHeight: 180,
    faIcon: 'fa-solid fa-table',
  },
  {
    type: 'Divider',
    label: 'Separador',
    prefix: 'div',
    category: 'Contenedores y datos',
    defaultWidth: 300,
    defaultHeight: 12,
    faIcon: 'fa-solid fa-minus',
  },
];

export const TOOLBOX_CATEGORIES: ToolboxItem['category'][] = [
  'Básicos',
  'Campos formateados',
  'Entrada y selección',
  'Contenedores y datos',
];

export const SIMPLE_TABLE_PRESETS: Record<
  SimpleTableStyle,
  {
    label: string;
    headerBg: string;
    headerText: string;
    oddBg: string;
    evenBg: string;
    cellText: string;
    border: string;
    outerBorder: string;
  }
> = {
  classic: {
    label: 'Clásico gris',
    headerBg: '#f1f5f9',
    headerText: '#1e293b',
    oddBg: '#ffffff',
    evenBg: '#f8fafc',
    cellText: '#334155',
    border: '#e2e8f0',
    outerBorder: '#cbd5e1',
  },
  'modern-blue': {
    label: 'Azul moderno',
    headerBg: '#1d4ed8',
    headerText: '#ffffff',
    oddBg: '#ffffff',
    evenBg: '#eff6ff',
    cellText: '#1e293b',
    border: '#bfdbfe',
    outerBorder: '#93c5fd',
  },
  'slate-dark': {
    label: 'Pizarra oscuro',
    headerBg: '#0f172a',
    headerText: '#f8fafc',
    oddBg: '#ffffff',
    evenBg: '#f1f5f9',
    cellText: '#0f172a',
    border: '#cbd5e1',
    outerBorder: '#64748b',
  },
  emerald: {
    label: 'Verde esmeralda',
    headerBg: '#047857',
    headerText: '#ffffff',
    oddBg: '#ffffff',
    evenBg: '#ecfdf5',
    cellText: '#064e3b',
    border: '#a7f3d0',
    outerBorder: '#6ee7b7',
  },
  amber: {
    label: 'Ámbar cálido',
    headerBg: '#b45309',
    headerText: '#ffffff',
    oddBg: '#ffffff',
    evenBg: '#fffbeb',
    cellText: '#451a03',
    border: '#fde68a',
    outerBorder: '#fcd34d',
  },
  rose: {
    label: 'Rosa coral',
    headerBg: '#be123c',
    headerText: '#ffffff',
    oddBg: '#ffffff',
    evenBg: '#fff1f2',
    cellText: '#4c0519',
    border: '#fecdd3',
    outerBorder: '#fda4af',
  },
  minimal: {
    label: 'Minimalista',
    headerBg: '#ffffff',
    headerText: '#0f172a',
    oddBg: '#ffffff',
    evenBg: '#ffffff',
    cellText: '#334155',
    border: '#e2e8f0',
    outerBorder: 'transparent',
  },
  bordered: {
    label: 'Cuadrícula marcada',
    headerBg: '#e2e8f0',
    headerText: '#0f172a',
    oddBg: '#ffffff',
    evenBg: '#f8fafc',
    cellText: '#1e293b',
    border: '#94a3b8',
    outerBorder: '#64748b',
  },
};

export const VARIANT_COLORS: Record<
  VariantStyle,
  {bg: string; text: string; border: string; softBg: string; softText: string; softBorder: string}
> = {
  primary: {
    bg: '#1d4ed8',
    text: '#ffffff',
    border: '#1e40af',
    softBg: '#eff6ff',
    softText: '#1e3a8a',
    softBorder: '#bfdbfe',
  },
  secondary: {
    bg: '#475569',
    text: '#ffffff',
    border: '#334155',
    softBg: '#f1f5f9',
    softText: '#334155',
    softBorder: '#cbd5e1',
  },
  success: {
    bg: '#15803d',
    text: '#ffffff',
    border: '#166534',
    softBg: '#f0fdf4',
    softText: '#14532d',
    softBorder: '#bbf7d0',
  },
  danger: {
    bg: '#b91c1c',
    text: '#ffffff',
    border: '#991b1b',
    softBg: '#fef2f2',
    softText: '#7f1d1d',
    softBorder: '#fecaca',
  },
  warning: {
    bg: '#b45309',
    text: '#ffffff',
    border: '#92400e',
    softBg: '#fffbeb',
    softText: '#78350f',
    softBorder: '#fde68a',
  },
  info: {
    bg: '#0369a1',
    text: '#ffffff',
    border: '#075985',
    softBg: '#f0f9ff',
    softText: '#0c4a6e',
    softBorder: '#bae6fd',
  },
  light: {
    bg: '#f8fafc',
    text: '#0f172a',
    border: '#cbd5e1',
    softBg: '#f8fafc',
    softText: '#334155',
    softBorder: '#e2e8f0',
  },
  dark: {
    bg: '#0f172a',
    text: '#ffffff',
    border: '#020617',
    softBg: '#e2e8f0',
    softText: '#0f172a',
    softBorder: '#94a3b8',
  },
  outline: {
    bg: 'transparent',
    text: '#1d4ed8',
    border: '#1d4ed8',
    softBg: '#ffffff',
    softText: '#1d4ed8',
    softBorder: '#93c5fd',
  },
};

export const FONT_OPTIONS = [
  'DM Sans',
  'Plus Jakarta Sans',
  'Lora',
  'JetBrains Mono',
  'Arial',
  'Georgia',
];

export const POPULAR_FA_ICONS = [
  // Acciones y edición
  'fa-solid fa-floppy-disk',
  'fa-solid fa-paper-plane',
  'fa-solid fa-check',
  'fa-solid fa-check-double',
  'fa-solid fa-xmark',
  'fa-solid fa-plus',
  'fa-solid fa-minus',
  'fa-solid fa-trash',
  'fa-solid fa-pen',
  'fa-solid fa-pen-to-square',
  'fa-solid fa-copy',
  'fa-solid fa-scissors',
  'fa-solid fa-rotate-left',
  'fa-solid fa-rotate-right',
  'fa-solid fa-rotate',
  'fa-solid fa-magnifying-glass',
  'fa-solid fa-filter',
  'fa-solid fa-sliders',
  'fa-solid fa-eye',
  'fa-solid fa-eye-slash',
  'fa-solid fa-print',
  'fa-solid fa-share-nodes',
  'fa-solid fa-link',
  'fa-solid fa-download',
  'fa-solid fa-upload',
  'fa-solid fa-cloud-arrow-up',
  'fa-solid fa-cloud-arrow-down',
  'fa-solid fa-ban',
  // Navegación y flechas
  'fa-solid fa-house',
  'fa-solid fa-arrow-left',
  'fa-solid fa-arrow-right',
  'fa-solid fa-arrow-up',
  'fa-solid fa-arrow-down',
  'fa-solid fa-arrows-up-down-left-right',
  'fa-solid fa-chevron-left',
  'fa-solid fa-chevron-right',
  'fa-solid fa-chevron-up',
  'fa-solid fa-chevron-down',
  'fa-solid fa-bars',
  'fa-solid fa-ellipsis-vertical',
  'fa-solid fa-expand',
  'fa-solid fa-compress',
  'fa-solid fa-right-to-bracket',
  'fa-solid fa-right-from-bracket',
  'fa-solid fa-power-off',
  // Usuarios y personas
  'fa-solid fa-user',
  'fa-solid fa-circle-user',
  'fa-solid fa-user-plus',
  'fa-solid fa-user-check',
  'fa-solid fa-user-gear',
  'fa-solid fa-user-tie',
  'fa-solid fa-user-graduate',
  'fa-solid fa-users',
  'fa-solid fa-address-card',
  'fa-solid fa-id-badge',
  // Comunicación y social
  'fa-solid fa-envelope',
  'fa-solid fa-envelope-open',
  'fa-solid fa-inbox',
  'fa-solid fa-comment',
  'fa-solid fa-comments',
  'fa-solid fa-phone',
  'fa-solid fa-mobile-screen',
  'fa-solid fa-globe',
  'fa-solid fa-wifi',
  'fa-solid fa-paperclip',
  'fa-solid fa-bullhorn',
  'fa-solid fa-bell',
  'fa-solid fa-bookmark',
  'fa-solid fa-flag',
  'fa-solid fa-star',
  'fa-solid fa-heart',
  'fa-solid fa-thumbs-up',
  'fa-solid fa-thumbs-down',
  // Comercio, empresa y finanzas
  'fa-solid fa-building',
  'fa-solid fa-briefcase',
  'fa-solid fa-store',
  'fa-solid fa-cart-shopping',
  'fa-solid fa-bag-shopping',
  'fa-solid fa-credit-card',
  'fa-solid fa-wallet',
  'fa-solid fa-money-bill-wave',
  'fa-solid fa-coins',
  'fa-solid fa-receipt',
  'fa-solid fa-tag',
  'fa-solid fa-tags',
  'fa-solid fa-ticket',
  'fa-solid fa-truck',
  'fa-solid fa-box',
  'fa-solid fa-chart-line',
  'fa-solid fa-chart-column',
  'fa-solid fa-chart-pie',
  'fa-solid fa-calculator',
  // Educación, ocio y multimedia
  'fa-solid fa-book',
  'fa-solid fa-book-open',
  'fa-solid fa-graduation-cap',
  'fa-solid fa-school',
  'fa-solid fa-film',
  'fa-solid fa-video',
  'fa-solid fa-camera',
  'fa-solid fa-image',
  'fa-solid fa-music',
  'fa-solid fa-headphones',
  'fa-solid fa-gamepad',
  'fa-solid fa-trophy',
  'fa-solid fa-award',
  'fa-solid fa-gift',
  'fa-solid fa-rocket',
  'fa-solid fa-lightbulb',
  // Datos, archivos y sistema
  'fa-solid fa-database',
  'fa-solid fa-server',
  'fa-solid fa-table',
  'fa-solid fa-list',
  'fa-solid fa-list-check',
  'fa-solid fa-folder',
  'fa-solid fa-folder-open',
  'fa-solid fa-file',
  'fa-solid fa-file-lines',
  'fa-solid fa-file-pdf',
  'fa-solid fa-file-excel',
  'fa-solid fa-file-code',
  'fa-solid fa-file-export',
  'fa-solid fa-file-import',
  'fa-solid fa-code',
  'fa-solid fa-terminal',
  'fa-solid fa-bug',
  'fa-solid fa-wrench',
  'fa-solid fa-screwdriver-wrench',
  'fa-solid fa-gear',
  'fa-solid fa-gears',
  'fa-solid fa-lock',
  'fa-solid fa-lock-open',
  'fa-solid fa-key',
  'fa-solid fa-shield-halved',
  // Tiempo, ubicación y estado
  'fa-solid fa-calendar-days',
  'fa-solid fa-clock',
  'fa-solid fa-hourglass-half',
  'fa-solid fa-location-dot',
  'fa-solid fa-map',
  'fa-solid fa-compass',
  'fa-solid fa-circle-info',
  'fa-solid fa-circle-question',
  'fa-solid fa-circle-check',
  'fa-solid fa-circle-exclamation',
  'fa-solid fa-triangle-exclamation',
  'fa-solid fa-bolt',
  'fa-solid fa-sun',
  'fa-solid fa-moon',
  'fa-solid fa-cloud',
  'fa-solid fa-fire',
  'fa-solid fa-leaf',
  'fa-solid fa-flask',
  'fa-solid fa-heart-pulse',
  'fa-solid fa-paw',
];

export function generateControlName(type: ControlType, existing: ControlItem[]): string {
  const def = TOOLBOX_ITEMS.find((t) => t.type === type);
  const prefix = def ? def.prefix : 'ctl';
  let idx = 1;
  const used = new Set(existing.map((c) => c.name.toLowerCase()));
  while (used.has(`${prefix}${idx}`.toLowerCase())) {
    idx += 1;
  }
  return `${prefix}${idx}`;
}

export function generateFormName(existingNames: string[]): string {
  let idx = 1;
  const used = new Set(existingNames.map((n) => n.toLowerCase()));
  while (used.has(`frmForm${idx}`.toLowerCase())) {
    idx += 1;
  }
  return `frmForm${idx}`;
}

export function getTimeOptions(stepMinutes = 15): string[] {
  const step = stepMinutes === 10 || stepMinutes === 30 ? stepMinutes : 15;
  const options: string[] = [];
  for (let h = 0; h < 24; h += 1) {
    for (let m = 0; m < 60; m += step) {
      options.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  return options;
}

export function normalizeHexColor(raw: string | undefined, fallback = '#1d4ed8'): string {
  const val = (raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(val)) return val.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(val)) {
    return `#${val[1]}${val[1]}${val[2]}${val[2]}${val[3]}${val[3]}`.toLowerCase();
  }
  return fallback;
}

export function createDefaultControl(
  type: ControlType,
  left: number,
  top: number,
  existing: ControlItem[],
  fontFamily = 'DM Sans',
): ControlItem {
  const def = TOOLBOX_ITEMS.find((t) => t.type === type)!;
  const maxZ = existing.reduce((m, c) => Math.max(m, c.zIndex), 0);
  const id = `ctl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const name = generateControlName(type, existing);

  const base: ControlItem = {
    id,
    name,
    type,
    left,
    top,
    width: def.defaultWidth,
    height: def.defaultHeight,
    zIndex: maxZ + 1,
    text: def.label,
    backColor: 'transparent',
    foreColor: '#0f172a',
    borderColor: '#cbd5e1',
    borderWidth: 0,
    borderRadius: 6,
    opacity: 1,
    shadow: 'none',
    fontFamily,
    fontSize: 13,
    fontWeight: '400',
    textAlign: 'left',
    variant: 'primary',
    enabled: true,
    visible: true,
    locked: false,
    onClickAction: 'none',
    customClass: '',
  };

  switch (type) {
    case 'Label':
      return {
        ...base,
        text: 'Etiqueta de texto',
        fontSize: 13,
        fontWeight: '500',
        foreColor: '#1e293b',
      };
    case 'TextBox':
      return {
        ...base,
        text: '',
        placeholder: 'Escribe aquí...',
        inputType: 'text',
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        required: false,
      };
    case 'PhoneInput':
      return {
        ...base,
        text: '',
        placeholder: '+34 600 123 456',
        inputType: 'tel',
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        iconClass: 'fa-solid fa-phone',
        required: false,
      };
    case 'EmailInput':
      return {
        ...base,
        text: '',
        placeholder: 'correo@empresa.es',
        inputType: 'email',
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        iconClass: 'fa-regular fa-envelope',
        required: false,
      };
    case 'AccountInput':
      return {
        ...base,
        text: '',
        placeholder: 'ES91 2100 0418 4502 0005 1332',
        inputType: 'text',
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        fontFamily: 'JetBrains Mono',
        fontSize: 12,
        iconClass: 'fa-solid fa-credit-card',
        required: false,
      };
    case 'AgeInput':
      return {
        ...base,
        text: '',
        placeholder: '0 - 120',
        inputType: 'number',
        min: 0,
        max: 120,
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        textAlign: 'right',
        required: false,
      };
    case 'TextArea':
      return {
        ...base,
        text: '',
        placeholder: 'Escribe un comentario o detalle...',
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        required: false,
      };
    case 'CommandButton':
      return {
        ...base,
        text: 'Guardar',
        backColor: '#1d4ed8',
        foreColor: '#ffffff',
        borderColor: '#1e40af',
        borderWidth: 1,
        fontWeight: '600',
        textAlign: 'center',
        variant: 'primary',
        iconClass: 'fa-solid fa-floppy-disk',
        onClickAction: 'saveRecord',
        actionMessage: 'Registro guardado en JsonStorage.',
      };
    case 'Link':
      return {
        ...base,
        text: 'Más información',
        foreColor: '#1d4ed8',
        href: 'https://example.com',
        fontWeight: '500',
        underline: true,
      };
    case 'Image':
      return {
        ...base,
        text: 'Imagen',
        alt: 'Imagen de muestra',
        src: '',
        backColor: '#e2e8f0',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 8,
      };
    case 'Icon':
      return {
        ...base,
        text: '',
        iconClass: 'fa-solid fa-shield-halved',
        foreColor: '#1d4ed8',
        fontSize: 28,
        textAlign: 'center',
      };
    case 'Anchor':
      return {
        ...base,
        text: 'Sección destino',
        backColor: 'transparent',
        foreColor: '#0f766e',
        borderColor: '#14b8a6',
        borderWidth: 1,
        borderRadius: 6,
        fontSize: 11,
        fontWeight: '600',
        iconClass: 'fa-solid fa-bookmark',
      };
    case 'CheckBox':
      return {
        ...base,
        text: 'Activo',
        checked: false,
        foreColor: '#1e293b',
      };
    case 'RadioButton':
      return {
        ...base,
        text: 'Opción seleccionada',
        groupName: 'grupo1',
        checked: false,
        foreColor: '#1e293b',
      };
    case 'ComboBox':
      return {
        ...base,
        text: 'Opción 1',
        items: ['Opción 1', 'Opción 2', 'Opción 3'],
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
      };
    case 'ListBox':
      return {
        ...base,
        text: 'Elemento A',
        items: ['Elemento A', 'Elemento B', 'Elemento C', 'Elemento D'],
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
      };
    case 'DateInput':
      return {
        ...base,
        text: '2026-12-19',
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
      };
    case 'TimePicker':
      return {
        ...base,
        text: '09:00',
        step: 15,
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
      };
    case 'ColorPicker':
      return {
        ...base,
        text: '#1d4ed8',
        backColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
      };
    case 'Range':
      return {
        ...base,
        text: 'Satisfacción',
        value: 70,
        min: 0,
        max: 100,
        step: 1,
        foreColor: '#1d4ed8',
      };
    case 'Toggle':
      return {
        ...base,
        text: 'Notificaciones activas',
        checked: true,
        foreColor: '#1e293b',
      };
    case 'Frame':
      return {
        ...base,
        text: 'Datos principales',
        zIndex: Math.max(0, existing.reduce((m, c) => Math.min(m, c.zIndex), 1) - 1),
        backColor: '#ffffff',
        foreColor: '#334155',
        borderColor: '#cbd5e1',
        borderWidth: 1,
        borderRadius: 6,
        fontWeight: '600',
      };
    case 'Card':
      return {
        ...base,
        text: 'Resumen mensual',
        subText: '€ 18.420',
        backColor: '#ffffff',
        foreColor: '#0f172a',
        borderColor: '#e2e8f0',
        borderWidth: 1,
        borderRadius: 8,
        shadow: 'sm',
        iconClass: 'fa-solid fa-chart-line',
        variant: 'primary',
      };
    case 'Product':
      return {
        ...base,
        text: 'Laptop Ultrabook Pro',
        subText: 'Portátiles',
        src: 'https://thanosweb.eu/recursos/producto.webp',
        alt: 'Laptop Ultrabook Pro',
        productImageId: 'prod_img',
        productDescription:
          'Ideal para profesionales, rendimiento excepcional y diseño ultra-ligero para máxima portabilidad.',
        items: [
          'Pantalla 14" OLED',
          'Procesador Intel i7 de 12ª Gen',
          '16GB RAM / 512GB SSD',
        ],
        productPrimaryBtn: 'Añadir al Carrito',
        productPrimaryBtnId: 'add',
        productDetailsBtn: 'Ver Detalles',
        productDetailsBtnId: 'info',
        productDetailsTitle: 'Detalles técnicos:',
        productDetailsText:
          'Color: Gris espacial | SO: Windows 11 Pro | Peso: 1.2 kg | Batería: 10h',
        backColor: '#ffffff',
        foreColor: '#0f172a',
        borderColor: '#dee2e6',
        borderWidth: 1,
        borderRadius: 6,
        shadow: 'none',
      };
    case 'Alert':
      return {
        ...base,
        text: 'Revisa los campos obligatorios antes de guardar.',
        variant: 'info',
        borderWidth: 1,
        borderRadius: 6,
        iconClass: 'fa-solid fa-circle-info',
        fontSize: 13,
      };
    case 'Badge':
      return {
        ...base,
        text: 'Activo',
        variant: 'success',
        borderRadius: 4,
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
      };
    case 'ProgressBar':
      return {
        ...base,
        text: 'Completado',
        value: 68,
        min: 0,
        max: 100,
        variant: 'primary',
        backColor: '#e2e8f0',
        borderRadius: 6,
      };
    case 'Table':
      return {
        ...base,
        text: 'Registros',
        columns: ['Nombre', 'Teléfono', 'Activo'],
        rows: [
          ['Comercial Norte', '600 112 233', 'Sí'],
          ['Estudio Sur', '611 445 566', 'No'],
        ],
        dataEntity: '',
        dataRefreshOnLoad: true,
        showRowActions: true,
        backColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderWidth: 1,
        borderRadius: 6,
      };
    case 'SimpleTable':
      return {
        ...base,
        text: 'Tabla básica',
        columns: ['Columna 1', 'Columna 2', 'Columna 3'],
        rows: [
          ['Dato 1.1', 'Dato 1.2', 'Dato 1.3'],
          ['Dato 2.1', 'Dato 2.2', 'Dato 2.3'],
          ['Dato 3.1', 'Dato 3.2', 'Dato 3.3'],
        ],
        tableStyle: 'classic',
        backColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderWidth: 1,
        borderRadius: 6,
      };
    case 'Divider':
      return {
        ...base,
        text: '',
        borderColor: '#cbd5e1',
        borderWidth: 1,
      };
    case 'HtmlBlock':
      return {
        ...base,
        text: 'HTML5',
        backColor: 'transparent',
        borderColor: 'transparent',
        borderWidth: 0,
        borderRadius: 0,
        shadow: 'none',
        zIndex: Math.max(maxZ + 1, 20),
        htmlContent:
          '<h2 style="margin:0 0 6px;font-size:20px;font-weight:700;color:#0f172a;">Título HTML5</h2>\n<p style="margin:0;font-size:14px;color:#334155;">Doble clic para editar este bloque con etiquetas HTML5.</p>',
      };
  }
}
