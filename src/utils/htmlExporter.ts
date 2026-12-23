import {
  SIMPLE_TABLE_PRESETS,
  VARIANT_COLORS,
  getTimeOptions,
  normalizeHexColor,
} from '../data/controlsCatalog';
import {ControlItem, FormConfig, FormEntry, UiDocument} from '../types/ui';
import {
  DEFAULT_JSONSTORAGE_API_KEY,
  INPUT_CONTROL_TYPES,
  JSONBIN_BASE_URL,
  JSONSTORAGE_BASE_URL,
  JSONSTORAGE_COM_BASE_URL,
  getFormHtmlFilename,
  inferEntityName,
  inferFieldName,
  inferFieldType,
} from './entityInference';

function escapeHtml(raw: string | undefined | null): string {
  if (raw == null) return '';
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsString(raw: string | undefined | null): string {
  if (raw == null) return '';
  return String(raw)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

function safeId(name: string, fallback: string): string {
  const cleaned = (name || fallback).trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned || fallback;
}

/**
 * Allows public URLs, mailto/tel, anchors, and relative local paths (e.g. "ayuda.html", "./docs/guia.html").
 * Blocks unsafe executable schemes such as javascript:, vbscript:, or data:.
 */
export function safeHref(url: string | undefined): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^\s*(javascript|vbscript|data):/i.test(trimmed)) {
    return '#';
  }
  return trimmed;
}

/**
 * Sanitizes free-form CSS declaration lists (e.g. "transition: transform 0.3s;")
 * and optionally adds !important so user normal/hover rules cleanly override inline styles.
 */
export function sanitizeCssDeclarations(raw?: string, forceImportant = false): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/[{}`<>]/g, '')
    .replace(/expression\s*\(|javascript\s*:|vbscript\s*:|@import|behavior\s*:/gi, '')
    .replace(/\r?\n/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (!forceImportant) return cleaned;
  const parts = cleaned
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.includes(':'))
    .map((part) => (/!important\s*$/i.test(part) ? part : `${part} !important`));
  return parts.length ? `${parts.join('; ')};` : '';
}

/**
 * Resolves local image filenames against doc.assets when rendering inside the IDE preview/canvas.
 * When exporting to ZIP HTML5, keeps the relative filename (e.g. "logo.png") untouched so it loads from the ZIP folder.
 */
export function resolveAssetSrc(
  src: string | undefined,
  assets: Record<string, string> | undefined,
  previewMode: boolean,
): string {
  if (!src) return '';
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (/^\s*(javascript|vbscript):/i.test(trimmed)) return '';
  if (previewMode && assets && assets[trimmed]) {
    return assets[trimmed];
  }
  return trimmed;
}

function shadowCss(shadow: ControlItem['shadow']): string {
  switch (shadow) {
    case 'sm':
      return '0 1px 3px rgba(15,23,42,0.10)';
    case 'md':
      return '0 4px 12px rgba(15,23,42,0.12)';
    case 'lg':
      return '0 10px 25px rgba(15,23,42,0.16)';
    default:
      return 'none';
  }
}

function normalizeForm(f: Partial<FormConfig> | undefined, fallbackName: string): FormConfig {
  return {
    name: f?.name || fallbackName,
    caption: f?.caption || f?.name || fallbackName,
    pageTitle: f?.pageTitle || f?.caption || f?.name || 'Formulario Web',
    width: Math.max(240, Math.min(2000, Number(f?.width) || 680)),
    height: Math.max(180, Math.min(2000, Number(f?.height) || 460)),
    backColor: f?.backColor || '#f8fafc',
    pageBackground: f?.pageBackground || '#dde2e9',
    titleBarColor: f?.titleBarColor || '#1e3a8a',
    titleTextColor: f?.titleTextColor || '#ffffff',
    borderColor: f?.borderColor || '#94a3b8',
    borderRadius: f?.borderRadius != null ? Number(f.borderRadius) : 6,
    fullScreen: f?.fullScreen ?? false,
    showHeader: f?.showHeader ?? false,
    headerTitle: f?.headerTitle ?? f?.caption ?? f?.name ?? fallbackName,
    headerSubtitle: f?.headerSubtitle ?? '',
    headerImage: f?.headerImage ?? '',
    headerBgColor: f?.headerBgColor || '#0f172a',
    headerTextColor: f?.headerTextColor || '#ffffff',
    headerHeight: Math.max(44, Math.min(240, Number(f?.headerHeight) || 68)),
    showTitleBar: f?.showTitleBar ?? true,
    showWindowButtons: f?.showWindowButtons ?? true,
    showStatusBar: f?.showStatusBar ?? false,
    statusBarText: f?.statusBarText || '',
    gridSize: Math.max(4, Math.min(40, Number(f?.gridSize) || 10)),
    snapToGrid: f?.snapToGrid ?? true,
    showGrid: f?.showGrid ?? true,
    exportMode: f?.exportMode || 'responsive-scaled',
    fontFamily: f?.fontFamily || 'DM Sans',
  };
}

function normalizeControls(controls: unknown, defaultFont: string): ControlItem[] {
  if (!Array.isArray(controls)) return [];
  return controls.map((raw, idx) => {
    const c = (raw || {}) as Partial<ControlItem>;
    return {
      ...c,
      id: c.id || `ctl_imp_${idx}_${Date.now()}`,
      name: c.name || `ctl${idx + 1}`,
      type: c.type || 'Label',
      left: Number(c.left) || 0,
      top: Number(c.top) || 0,
      width: Math.max(12, Number(c.width) || 120),
      height: Math.max(8, Number(c.height) || 32),
      zIndex: Number(c.zIndex) || idx + 1,
      text: c.text ?? '',
      backColor: c.backColor || 'transparent',
      foreColor: c.foreColor || '#0f172a',
      borderColor: c.borderColor || '#cbd5e1',
      borderWidth: c.borderWidth != null ? Number(c.borderWidth) : 0,
      borderRadius: c.borderRadius != null ? Number(c.borderRadius) : 6,
      opacity: c.opacity != null ? Number(c.opacity) : 1,
      shadow: c.shadow || 'none',
      fontSize: Number(c.fontSize) || 13,
      fontWeight: c.fontWeight || '400',
      textAlign: c.textAlign || 'left',
      fontFamily: c.fontFamily || defaultFont || 'DM Sans',
      variant: c.variant || 'primary',
      enabled: c.enabled ?? true,
      visible: c.visible ?? true,
      onClickAction: c.onClickAction || 'none',
    } as ControlItem;
  });
}

export function serializeUiDocument(doc: UiDocument): string {
  const payload: UiDocument = {
    ...doc,
    format: 'visualform-ui',
    version: '2.0',
    updatedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Parses both v2.0 multi-form .ui files and legacy v1.0 single-form .ui files seamlessly.
 */
export function parseUiDocument(
  rawText: string,
): {ok: true; doc: UiDocument} | {ok: false; error: string} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {ok: false, error: 'El archivo .ui no contiene un JSON válido.'};
  }
  if (!parsed || typeof parsed !== 'object') {
    return {ok: false, error: 'La estructura del archivo .ui no es válida.'};
  }
  const obj = parsed as Record<string, unknown>;

  let forms: FormEntry[] = [];
  if (Array.isArray(obj.forms) && obj.forms.length > 0) {
    forms = obj.forms.map((rawEntry, idx) => {
      const entry = (rawEntry || {}) as Partial<FormEntry>;
      const form = normalizeForm(entry.form, `frmForm${idx + 1}`);
      return {
        id: entry.id || `frm_imp_${idx}_${Date.now()}`,
        form,
        controls: normalizeControls(entry.controls, form.fontFamily),
      };
    });
  } else if (obj.form && typeof obj.form === 'object' && Array.isArray(obj.controls)) {
    const form = normalizeForm(obj.form as Partial<FormConfig>, 'frmPrincipal');
    forms = [
      {
        id: 'frm_legacy_1',
        form,
        controls: normalizeControls(obj.controls, form.fontFamily),
      },
    ];
  } else {
    return {
      ok: false,
      error: 'El archivo .ui debe contener "forms" (o "form" y "controls" en formato v1).',
    };
  }

  const libs = (obj.libraries || {}) as Partial<UiDocument['libraries']>;
  const stor = (obj.storage || {}) as Partial<UiDocument['storage']>;
  const rawAssets = obj.assets && typeof obj.assets === 'object' ? (obj.assets as Record<string, string>) : {};
  const activeId =
    typeof obj.activeFormId === 'string' && forms.some((f) => f.id === obj.activeFormId)
      ? obj.activeFormId
      : forms[0].id;

  return {
    ok: true,
    doc: {
      format: 'visualform-ui',
      version: '2.0',
      projectName:
        typeof obj.projectName === 'string' && obj.projectName
          ? obj.projectName
          : `miapp${Math.floor(1000 + Math.random() * 9000)}`,
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
      libraries: {
        tailwind: libs.tailwind ?? true,
        bootstrap: libs.bootstrap ?? true,
        jquery: libs.jquery ?? true,
        fontawesome: libs.fontawesome ?? true,
      },
      storage: {
        provider: 'jsonstorage',
        mode:
          stor.mode === 'jsonbin' ||
          stor.mode === 'jsonstorage' ||
          stor.mode === 'jsonstorage_com' ||
          stor.mode === 'ftp' ||
          stor.mode === 'auto'
            ? stor.mode
            : 'auto',
        apiKey:
          typeof stor.apiKey === 'string' && stor.apiKey.trim()
            ? stor.apiKey.trim()
            : DEFAULT_JSONSTORAGE_API_KEY,
        fallbackProvider: 'jsonbin',
        fallbackApiKey:
          typeof stor.fallbackApiKey === 'string' ? stor.fallbackApiKey.trim() : '',
        collections:
          stor.collections && typeof stor.collections === 'object' ? stor.collections : {},
      },
      assets: rawAssets,
      activeFormId: activeId,
      forms,
    },
  };
}

function getFormatPresetAttr(ctl: ControlItem): string {
  const type = inferFieldType(ctl);
  if (ctl.type === 'PhoneInput' || type === 'telefono') return ' data-vf-format="phone"';
  if (ctl.type === 'AccountInput' || type === 'cuenta') return ' data-vf-format="account"';
  if (ctl.type === 'EmailInput' || type === 'email') return ' data-vf-format="email"';
  if (ctl.type === 'AgeInput' || ctl.name.slice(0, 3).toLowerCase() === 'eda') {
    return ' data-vf-format="age"';
  }
  return '';
}

function renderControlHtml(
  ctl: ControlItem,
  useBootstrap: boolean,
  useFa: boolean,
  isFlow: boolean,
  entityName: string,
  assets: Record<string, string>,
  previewMode: boolean,
  deferredScripts?: string[],
): string {
  const id = safeId(ctl.name, ctl.id);
  const customCls = ctl.customClass ? ` ${escapeHtml(ctl.customClass)}` : '';
  const disabledAttr = ctl.enabled ? '' : ' disabled';
  const requiredAttr = ctl.required ? ' required data-vf-required="true"' : '';
  const hiddenStyle = ctl.visible ? '' : 'display:none;';
  const v = VARIANT_COLORS[ctl.variant] || VARIANT_COLORS.primary;
  const shadow = shadowCss(ctl.shadow);
  const fontCss = `font-family:'${escapeHtml(ctl.fontFamily)}',sans-serif;font-size:${ctl.fontSize}px;font-weight:${ctl.fontWeight};text-align:${ctl.textAlign};`;
  const formatAttr = getFormatPresetAttr(ctl);

  const fieldBinding = INPUT_CONTROL_TYPES.has(ctl.type)
    ? ` data-vf-field="${escapeHtml(inferFieldName(ctl.name))}" data-vf-type="${escapeHtml(inferFieldType(ctl))}"`
    : '';

  const isProduct = ctl.type === 'Product';
  const wrapStyle = isFlow
    ? `position:relative;width:100%;min-height:${ctl.height}px;opacity:${ctl.opacity};z-index:${ctl.zIndex};margin-bottom:14px;${hiddenStyle}`
    : isProduct
      ? `position:absolute;left:${ctl.left}px;top:${ctl.top}px;width:${ctl.width}px;min-height:${ctl.height}px;display:flex;flex-direction:column;opacity:${ctl.opacity};z-index:${ctl.zIndex};${hiddenStyle}`
      : `position:absolute;left:${ctl.left}px;top:${ctl.top}px;width:${ctl.width}px;height:${ctl.height}px;opacity:${ctl.opacity};z-index:${ctl.zIndex};${hiddenStyle}`;

  const iconHtml =
    useFa && ctl.iconClass ? `<i class="${escapeHtml(ctl.iconClass)}" aria-hidden="true"></i>` : '';

  let inner = '';
  switch (ctl.type) {
    case 'Label':
      inner = `<label id="${id}" class="vf-label${customCls}" style="display:flex;align-items:center;justify-content:${
        ctl.textAlign === 'center' ? 'center' : ctl.textAlign === 'right' ? 'flex-end' : 'flex-start'
      };width:100%;height:100%;margin:0;color:${ctl.foreColor};background:${ctl.backColor};border:${
        ctl.borderWidth
      }px solid ${ctl.borderColor};border-radius:${ctl.borderRadius}px;box-shadow:${shadow};${fontCss}">${escapeHtml(
        ctl.text,
      )}</label>`;
      break;

    case 'TextBox':
    case 'PhoneInput':
    case 'EmailInput':
    case 'AccountInput':
    case 'AgeInput': {
      const inputType =
        ctl.type === 'PhoneInput'
          ? 'tel'
          : ctl.type === 'EmailInput'
            ? 'email'
            : ctl.type === 'AgeInput'
              ? 'number'
              : ctl.type === 'AccountInput'
                ? 'text'
                : ctl.inputType || 'text';
      const hasLeadIcon =
        useFa && ctl.iconClass && ['PhoneInput', 'EmailInput', 'AccountInput'].includes(ctl.type);
      const extraAttrs =
        ctl.type === 'AgeInput' ? ` min="${ctl.min ?? 0}" max="${ctl.max ?? 120}" step="1"` : '';
      const inputEl = `<input id="${id}" name="${id}" type="${inputType}" class="${
        useBootstrap ? 'form-control ' : ''
      }vf-input${customCls}" value="${escapeHtml(ctl.text)}" placeholder="${escapeHtml(
        ctl.placeholder,
      )}"${disabledAttr}${requiredAttr}${formatAttr}${fieldBinding}${extraAttrs} style="width:100%;height:100%;padding:${
        hasLeadIcon ? '0 12px 0 34px' : '0 12px'
      };background:${ctl.backColor};color:${ctl.foreColor};border:${
        ctl.borderWidth || 1
      }px solid ${ctl.borderColor};border-radius:${ctl.borderRadius}px;box-shadow:${shadow};${fontCss}" />`;

      inner = hasLeadIcon
        ? `<div style="position:relative;width:100%;height:100%;"><span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);color:#64748b;pointer-events:none;font-size:13px;z-index:2;">${iconHtml}</span>${inputEl}</div>`
        : inputEl;
      break;
    }

    case 'TextArea':
      inner = `<textarea id="${id}" name="${id}" class="${
        useBootstrap ? 'form-control ' : ''
      }vf-textarea${customCls}" placeholder="${escapeHtml(
        ctl.placeholder,
      )}"${disabledAttr}${requiredAttr}${fieldBinding} style="width:100%;height:100%;padding:8px 12px;resize:none;background:${
        ctl.backColor
      };color:${ctl.foreColor};border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};${fontCss}">${escapeHtml(ctl.text)}</textarea>`;
      break;

    case 'CommandButton': {
      const justify =
        ctl.textAlign === 'left' ? 'flex-start' : ctl.textAlign === 'right' ? 'flex-end' : 'center';
      const resolvedBg = resolveAssetSrc(ctl.bgImage, assets, previewMode);
      const hasBgImage = Boolean(resolvedBg);
      const bgStyle = hasBgImage
        ? `background-image:url('${escapeHtml(resolvedBg)}');background-size:cover;background-position:center;background-repeat:no-repeat;`
        : '';
      // Per requirement: if button has background image, hide icon; if empty, keep showing icon
      const btnContent = hasBgImage
        ? ctl.text
          ? `<span style="text-shadow:0 1px 3px rgba(0,0,0,0.45);">${escapeHtml(ctl.text)}</span>`
          : ''
        : `${iconHtml}<span>${escapeHtml(ctl.text)}</span>`;
      inner = `<button id="${id}" type="button" class="${
        useBootstrap ? 'btn ' : ''
      }vf-btn${customCls}"${disabledAttr} data-vf-action="${ctl.onClickAction}" style="width:100%;height:100%;display:inline-flex;align-items:center;justify-content:${justify};gap:8px;padding:0 14px;background-color:${
        ctl.backColor
      };${bgStyle}color:${ctl.foreColor};border:${ctl.borderWidth}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};cursor:pointer;${fontCss}">${btnContent}</button>`;
      break;
    }

    case 'Link':
      inner = `<a id="${id}" href="${escapeHtml(safeHref(ctl.href))}" class="vf-link${customCls}" style="display:inline-flex;align-items:center;justify-content:${
        ctl.textAlign === 'center' ? 'center' : ctl.textAlign === 'right' ? 'flex-end' : 'flex-start'
      };gap:6px;width:100%;height:100%;padding:0 4px;background:${ctl.backColor};color:${
        ctl.foreColor
      };border:${ctl.borderWidth}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};box-sizing:border-box;text-decoration:${
        ctl.underline === false ? 'none' : 'underline'
      };text-underline-offset:3px;transition:background-color 0.15s ease,color 0.15s ease;${fontCss}">${iconHtml}<span>${escapeHtml(
        ctl.text,
      )}</span></a>`;
      break;

    case 'Image': {
      const resolvedSrc = resolveAssetSrc(ctl.src, assets, previewMode);
      const imgEl = resolvedSrc
        ? `<img id="${id}" src="${escapeHtml(resolvedSrc)}" alt="${escapeHtml(
            ctl.alt || ctl.text,
          )}" class="vf-image${customCls}" style="display:block;width:100%;height:100%;object-fit:cover;border:${
            ctl.borderWidth
          }px solid ${ctl.borderColor};border-radius:${ctl.borderRadius}px;box-shadow:${shadow};" />`
        : `<div id="${id}" class="vf-image-placeholder${customCls}" style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:${
            ctl.backColor || '#e2e8f0'
          };color:#64748b;border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
            ctl.borderRadius
          }px;font-size:12px;">${useFa ? '<i class="fa-regular fa-image fa-lg"></i>' : ''}<span>${escapeHtml(
            ctl.alt || ctl.text || 'Imagen',
          )}</span></div>`;
      const targetForm = (ctl.actionTarget || '').trim();
      const targetHref = (ctl.href || '').trim();
      if (targetForm) {
        const formHref = getFormHtmlFilename(targetForm);
        inner = `<a href="${escapeHtml(formHref)}" data-vf-open-form="${escapeHtml(targetForm)}" class="vf-image-link" style="display:block;width:100%;height:100%;text-decoration:none;border:0;outline:none;color:inherit;">${imgEl}</a>`;
      } else if (targetHref) {
        inner = `<a href="${escapeHtml(safeHref(targetHref))}" class="vf-image-link" style="display:block;width:100%;height:100%;text-decoration:none;border:0;outline:none;color:inherit;">${imgEl}</a>`;
      } else {
        inner = imgEl;
      }
      break;
    }

    case 'Icon':
      inner = `<div id="${id}" class="vf-icon${customCls}" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${
        ctl.backColor
      };color:${ctl.foreColor};border:${ctl.borderWidth}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};font-size:${ctl.fontSize}px;">${iconHtml || escapeHtml(ctl.text || '★')}</div>`;
      break;

    case 'Anchor':
      inner = `<div id="${id}" class="vf-anchor${customCls}" aria-hidden="true" style="width:100%;height:1px;pointer-events:none;scroll-margin-top:16px;"></div>`;
      break;

    case 'CheckBox':
      inner = `<label class="${
        useBootstrap ? 'form-check ' : ''
      }vf-check${customCls}" style="display:flex;align-items:center;gap:8px;width:100%;height:100%;margin:0;padding:0;color:${
        ctl.foreColor
      };cursor:pointer;${fontCss}"><input id="${id}" name="${id}" type="checkbox" class="${
        useBootstrap ? 'form-check-input' : ''
      }"${ctl.checked ? ' checked' : ''}${disabledAttr}${fieldBinding} style="margin:0;width:16px;height:16px;flex-shrink:0;" /><span>${escapeHtml(
        ctl.text,
      )}</span></label>`;
      break;

    case 'RadioButton':
      inner = `<label class="${
        useBootstrap ? 'form-check ' : ''
      }vf-radio${customCls}" style="display:flex;align-items:center;gap:8px;width:100%;height:100%;margin:0;padding:0;color:${
        ctl.foreColor
      };cursor:pointer;${fontCss}"><input id="${id}" name="${escapeHtml(
        safeId(ctl.groupName || 'grupo1', 'grupo1'),
      )}" type="radio" class="${useBootstrap ? 'form-check-input' : ''}"${
        ctl.checked ? ' checked' : ''
      }${disabledAttr}${fieldBinding} style="margin:0;width:16px;height:16px;flex-shrink:0;" /><span>${escapeHtml(
        ctl.text,
      )}</span></label>`;
      break;

    case 'ComboBox': {
      const opts = (ctl.items || []).map((item) => {
        const sel = item === ctl.text ? ' selected' : '';
        return `<option value="${escapeHtml(item)}"${sel}>${escapeHtml(item)}</option>`;
      });
      inner = `<select id="${id}" name="${id}" class="${
        useBootstrap ? 'form-select ' : ''
      }vf-select${customCls}"${disabledAttr}${requiredAttr}${fieldBinding} style="width:100%;height:100%;padding:0 32px 0 12px;background:${
        ctl.backColor
      };color:${ctl.foreColor};border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};${fontCss}">${opts.join('')}</select>`;
      break;
    }

    case 'ListBox': {
      const listItems = ctl.items || [];
      if (ctl.listKind === 'ul' || ctl.listKind === 'ol') {
        const tag = ctl.listKind;
        const itemsHtml = listItems
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join('');
        inner = `<div id="${id}" class="vf-list-wrap${customCls}" style="width:100%;height:100%;overflow:auto;padding:8px 12px;background:${
          ctl.backColor || '#ffffff'
        };color:${ctl.foreColor};border:${ctl.borderWidth}px solid ${ctl.borderColor};border-radius:${
          ctl.borderRadius
        }px;box-shadow:${shadow};box-sizing:border-box;${fontCss}"><${tag} style="margin:0;padding-left:20px;list-style-type:${
          tag === 'ul' ? 'disc' : 'decimal'
        };">${itemsHtml}</${tag}></div>`;
        break;
      }
      const opts = listItems.map((item) => {
        const sel = item === ctl.text ? ' selected' : '';
        return `<option value="${escapeHtml(item)}"${sel}>${escapeHtml(item)}</option>`;
      });
      inner = `<select id="${id}" name="${id}" size="4" class="${
        useBootstrap ? 'form-select ' : ''
      }vf-listbox${customCls}"${disabledAttr}${fieldBinding} style="width:100%;height:100%;padding:4px 8px;background:${
        ctl.backColor
      };color:${ctl.foreColor};border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};${fontCss}">${opts.join('')}</select>`;
      break;
    }

    case 'DateInput':
      inner = `<input id="${id}" name="${id}" type="date" class="${
        useBootstrap ? 'form-control ' : ''
      }vf-date${customCls}" value="${escapeHtml(ctl.text)}"${disabledAttr}${requiredAttr}${fieldBinding} style="width:100%;height:100%;padding:0 10px;background:${
        ctl.backColor
      };color:${ctl.foreColor};border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};${fontCss}" />`;
      break;

    case 'TimePicker': {
      const step = ctl.step === 10 || ctl.step === 30 ? ctl.step : 15;
      const options = getTimeOptions(step);
      const selectedVal = options.includes(ctl.text) ? ctl.text : options[0] || '00:00';
      const optsHtml = options
        .map(
          (time) =>
            `<option value="${time}"${time === selectedVal ? ' selected' : ''}>${time}</option>`,
        )
        .join('');
      inner = `<select id="${id}" name="${id}" data-vf-time-step="${step}" class="${
        useBootstrap ? 'form-select ' : ''
      }vf-time${customCls}"${disabledAttr}${requiredAttr}${fieldBinding} style="width:100%;height:100%;padding:0 10px;font-variant-numeric:tabular-nums;background:${
        ctl.backColor || '#ffffff'
      };color:${ctl.foreColor};border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};${fontCss}">${optsHtml}</select>`;
      break;
    }

    case 'ColorPicker': {
      const hex = normalizeHexColor(ctl.text, '#1d4ed8');
      inner = `<label class="vf-color-wrap${customCls}" style="width:100%;height:100%;display:flex;align-items:center;gap:8px;padding:0 8px;margin:0;cursor:${
        ctl.enabled ? 'pointer' : 'not-allowed'
      };background:${ctl.backColor || '#ffffff'};color:${ctl.foreColor};border:${
        ctl.borderWidth || 1
      }px solid ${ctl.borderColor};border-radius:${ctl.borderRadius}px;box-shadow:${shadow};box-sizing:border-box;${fontCss}"><input id="${id}" name="${id}" type="color" value="${hex}"${disabledAttr}${fieldBinding} oninput="var s=this.nextElementSibling;if(s)s.textContent=this.value.toUpperCase();" style="width:28px;height:24px;padding:0;border:1px solid #cbd5e1;border-radius:4px;background:transparent;cursor:inherit;flex-shrink:0;" /><span style="font-family:'JetBrains Mono',monospace;font-size:12px;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${hex.toUpperCase()}</span></label>`;
      break;
    }

    case 'Range':
      inner = `<div style="display:flex;align-items:center;gap:10px;width:100%;height:100%;">
        <input id="${id}" name="${id}" type="range" min="${ctl.min ?? 0}" max="${ctl.max ?? 100}" step="${
          ctl.step ?? 1
        }" value="${ctl.value ?? 50}" class="${useBootstrap ? 'form-range ' : ''}vf-range${customCls}"${disabledAttr}${fieldBinding} style="flex:1;accent-color:${
          ctl.foreColor || '#1d4ed8'
        };" />
        <span id="${id}_val" style="min-width:28px;text-align:right;font-variant-numeric:tabular-nums;font-size:${
          ctl.fontSize
        }px;font-weight:600;color:#334155;">${ctl.value ?? 50}</span>
      </div>`;
      break;

    case 'Toggle':
      inner = `<label class="${
        useBootstrap ? 'form-check form-switch ' : ''
      }vf-toggle${customCls}" style="display:flex;align-items:center;gap:10px;width:100%;height:100%;margin:0;cursor:pointer;color:${
        ctl.foreColor
      };${fontCss}"><input id="${id}" name="${id}" type="checkbox" role="switch" class="${
        useBootstrap ? 'form-check-input' : ''
      }"${ctl.checked ? ' checked' : ''}${disabledAttr}${fieldBinding} style="margin:0;cursor:pointer;flex-shrink:0;" /><span>${escapeHtml(
        ctl.text,
      )}</span></label>`;
      break;

    case 'Frame':
      inner = `<fieldset id="${id}" class="vf-frame${customCls}" style="width:100%;height:100%;margin:0;padding:12px;background:${
        ctl.backColor
      };border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};box-sizing:border-box;"><legend style="float:none;width:auto;margin:0 0 0 4px;padding:0 6px;color:${
        ctl.foreColor
      };background:${ctl.backColor};font-family:'${escapeHtml(ctl.fontFamily)}',sans-serif;font-size:${
        ctl.fontSize
      }px;font-weight:${ctl.fontWeight};">${escapeHtml(ctl.text)}</legend></fieldset>`;
      break;

    case 'Card':
      inner = `<div id="${id}" class="${
        useBootstrap ? 'card ' : ''
      }vf-card${customCls}" style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:16px;background:${
        ctl.backColor
      };border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};box-sizing:border-box;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:${ctl.fontSize}px;font-weight:500;color:#64748b;">${escapeHtml(ctl.text)}</span>
          ${useFa && ctl.iconClass ? `<span style="width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:${v.softBg};color:${v.softText};">${iconHtml}</span>` : ''}
        </div>
        <div style="font-size:26px;font-weight:700;letter-spacing:-0.02em;color:${ctl.foreColor};font-variant-numeric:tabular-nums;">${escapeHtml(
          ctl.subText || '',
        )}</div>
      </div>`;
      break;

    case 'Product': {
      const resolvedSrc = resolveAssetSrc(
        ctl.src || 'https://thanosweb.eu/recursos/producto.webp',
        assets,
        previewMode,
      );
      const imgId = safeId(ctl.productImageId ?? 'prod_img', 'prod_img');
      const primaryBtnId = safeId(ctl.productPrimaryBtnId ?? 'add', 'add');
      const detailsBtnId = safeId(ctl.productDetailsBtnId ?? 'info', 'info');
      const specs = ctl.items ?? [
        'Pantalla 14" OLED',
        'Procesador Intel i7 de 12ª Gen',
        '16GB RAM / 512GB SSD',
      ];
      const specItemsHtml = specs
        .map((item) => `                        <li class="list-group-item">${escapeHtml(item)}</li>`)
        .join('\n');
      const detailsTitle = ctl.productDetailsTitle ?? 'Detalles técnicos:';
      const detailsText =
        ctl.productDetailsText ??
        'Color: Gris espacial | SO: Windows 11 Pro | Peso: 1.2 kg | Batería: 10h';
      const cardCustomStyle = [
        'flex:1 0 auto',
        ctl.backColor && ctl.backColor !== '#ffffff' ? `background:${ctl.backColor}` : '',
        ctl.foreColor && ctl.foreColor !== '#0f172a' ? `color:${ctl.foreColor}` : '',
        ctl.borderWidth !== 1 || (ctl.borderColor && ctl.borderColor !== '#dee2e6')
          ? `border:${ctl.borderWidth}px solid ${ctl.borderColor}`
          : '',
        ctl.borderRadius !== 6 ? `border-radius:${ctl.borderRadius}px` : '',
        shadow !== 'none' ? `box-shadow:${shadow}` : '',
      ]
        .filter(Boolean)
        .join(';');
      inner = `<div id="${id}" class="card h-100${customCls}" style="${cardCustomStyle};">
                    ${resolvedSrc ? `<img id="${imgId}" src="${escapeHtml(safeHref(resolvedSrc))}" class="card-img-top" alt="${escapeHtml(ctl.alt || ctl.text)}" style="width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;display:block;">` : ''}
                    <div class="card-body">
                        <h5 class="card-title">${escapeHtml(ctl.text)}</h5>
                        ${ctl.subText ? `<h6 class="card-subtitle mb-2 text-body-secondary">${escapeHtml(ctl.subText)}</h6>` : ''}
                        <p class="card-text">${escapeHtml(
                          ctl.productDescription ??
                            'Ideal para profesionales, rendimiento excepcional y diseño ultra-ligero para máxima portabilidad.',
                        )}</p>
                    </div>
                    ${specItemsHtml ? `<ul class="list-group list-group-flush">\n${specItemsHtml}\n                    </ul>` : ''}
                    <div class="card-footer">
                        <button id="${primaryBtnId}" class="btn btn-outline-primary">${escapeHtml(ctl.productPrimaryBtn ?? 'Añadir al Carrito')}</button>
                        <button id="${detailsBtnId}" class="btn btn-info ms-2 btn-sm" data-action="toggle-details">${escapeHtml(ctl.productDetailsBtn ?? 'Ver Detalles')}</button>
                    </div>
                    <div class="p-3 bg-light" style="display: none;" data-details-content>
                        <p class="small mb-0">${detailsTitle ? `<strong>${escapeHtml(detailsTitle)}</strong> ` : ''}${escapeHtml(detailsText)}</p>
                    </div>
                </div>`;
      break;
    }

    case 'Alert':
      inner = `<div id="${id}" role="alert" class="${
        useBootstrap ? 'alert ' : ''
      }vf-alert${customCls}" style="width:100%;height:100%;display:flex;align-items:center;gap:10px;margin:0;padding:0 14px;background:${
        v.softBg
      };color:${v.softText};border:${ctl.borderWidth || 1}px solid ${v.softBorder};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};${fontCss}">${iconHtml}<span>${escapeHtml(ctl.text)}</span></div>`;
      break;

    case 'Badge':
      inner = `<span id="${id}" class="vf-badge${customCls}" style="width:100%;height:100%;display:inline-flex;align-items:center;justify-content:center;background:${
        v.bg
      };color:${v.text};border-radius:${ctl.borderRadius}px;${fontCss}">${escapeHtml(ctl.text)}</span>`;
      break;

    case 'ProgressBar': {
      const min = ctl.min ?? 0;
      const max = ctl.max ?? 100;
      const val = Math.max(min, Math.min(max, ctl.value ?? 50));
      const pct = max > min ? Math.round(((val - min) / (max - min)) * 100) : 0;
      inner = `<div id="${id}" class="${
        useBootstrap ? 'progress ' : ''
      }vf-progress${customCls}" role="progressbar" aria-valuenow="${val}" aria-valuemin="${min}" aria-valuemax="${max}" style="width:100%;height:100%;background:${
        ctl.backColor || '#e2e8f0'
      };border-radius:${ctl.borderRadius}px;overflow:hidden;position:relative;">
        <div style="width:${pct}%;height:100%;background:${
          v.bg
        };display:flex;align-items:center;justify-content:center;color:${v.text};font-size:${
          ctl.fontSize
        }px;font-weight:600;transition:width .2s ease;">${escapeHtml(ctl.text || `${pct}%`)}</div>
      </div>`;
      break;
    }

    case 'Table': {
      const cols = ctl.columns || [];
      const displayCols = cols.length > 0 ? cols : ['(auto desde JSON)'];
      const rows = ctl.rows || [];
      const boundEntity = (ctl.dataEntity || '').trim();
      const targetEditForm = (ctl.editFormTarget || '').trim();
      const hasActions = Boolean(boundEntity) && (ctl.showRowActions || Boolean(targetEditForm));
      const headHtml =
        (hasActions
          ? '<th style="padding:8px 12px;text-align:left;font-size:12px;font-weight:600;color:#475569;background:#f1f5f9;border-bottom:1px solid #cbd5e1;white-space:nowrap;">Acciones</th>'
          : '') +
        displayCols
          .map(
            (col) =>
              `<th style="padding:8px 12px;text-align:left;font-size:12px;font-weight:600;color:#475569;background:#f1f5f9;border-bottom:1px solid #cbd5e1;white-space:nowrap;">${escapeHtml(
                col,
              )}</th>`,
          )
          .join('');
      const formatStaticCell = (raw: unknown): string => {
        if (typeof raw === 'boolean') {
          return `<td style="padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0;vertical-align:middle;"><input type="checkbox"${
            raw ? ' checked' : ''
          } disabled style="width:16px;height:16px;accent-color:#1d4ed8;cursor:default;" /></td>`;
        }
        const str = raw == null ? '' : String(raw).trim();
        if (
          str &&
          !/^\s*(javascript|vbscript|data):/i.test(str) &&
          /\.(jpe?g|png|webp|gif|svg|bmp|avif)(?:[?#].*)?$/i.test(str)
        ) {
          return `<td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;vertical-align:middle;"><img src="${escapeHtml(
            safeHref(str),
          )}" alt="Imagen" loading="lazy" style="height:150px;width:auto;max-width:none;object-fit:contain;border-radius:4px;display:block;" /></td>`;
        }
        return `<td style="padding:8px 12px;font-size:13px;color:#1e293b;border-bottom:1px solid #e2e8f0;font-variant-numeric:tabular-nums;vertical-align:middle;">${escapeHtml(
          raw == null ? '' : String(raw),
        )}</td>`;
      };
      const bodyHtml = rows.length
        ? rows
            .map(
              (row) =>
                `<tr>${
                  hasActions
                    ? '<td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;white-space:nowrap;vertical-align:middle;"></td>'
                    : ''
                }${displayCols.map((_, i) => formatStaticCell(row[i] ?? '')).join('')}</tr>`,
            )
            .join('')
        : boundEntity
          ? `<tr><td colspan="${displayCols.length + (hasActions ? 1 : 0)}" style="padding:20px;text-align:center;font-size:13px;color:#64748b;">Cargando registros de ${escapeHtml(boundEntity || entityName)}...</td></tr>`
          : '';
      inner = `<div id="${id}" class="vf-table-wrap${customCls}" data-vf-entity="${escapeHtml(
        boundEntity,
      )}" data-vf-autoload="${ctl.dataRefreshOnLoad ? 'true' : 'false'}" data-vf-row-actions="${
        ctl.showRowActions ? 'true' : 'false'
      }" data-vf-edit-form="${escapeHtml(targetEditForm)}" data-vf-cols="${escapeHtml(
        JSON.stringify(cols),
      )}" style="width:100%;height:100%;overflow:auto;background:${
        ctl.backColor
      };border:${ctl.borderWidth || 1}px solid ${ctl.borderColor};border-radius:${
        ctl.borderRadius
      }px;box-shadow:${shadow};"><table class="${
        useBootstrap ? 'table table-striped table-hover mb-0' : ''
      }" style="width:100%;border-collapse:collapse;"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
      break;
    }

    case 'SimpleTable': {
      const preset = SIMPLE_TABLE_PRESETS[ctl.tableStyle || 'classic'] || SIMPLE_TABLE_PRESETS.classic;
      const cols = ctl.columns && ctl.columns.length > 0 ? ctl.columns : ['Columna 1', 'Columna 2'];
      const rows = ctl.rows || [];
      const headHtml = cols
        .map(
          (col) =>
            `<th style="background:${preset.headerBg};color:${preset.headerText};border:1px solid ${preset.border};padding:7px 12px;font-weight:600;text-align:left;white-space:nowrap;">${escapeHtml(
              col,
            )}</th>`,
        )
        .join('');
      const bodyHtml = rows
        .map((row, ri) => {
          const bg = (ri + 1) % 2 === 0 ? preset.evenBg : preset.oddBg;
          const cells = cols
            .map(
              (_, ci) =>
                `<td style="background:${bg};color:${preset.cellText};border:1px solid ${preset.border};padding:6px 12px;white-space:nowrap;">${escapeHtml(
                  row[ci] ?? '',
                )}</td>`,
            )
            .join('');
          return `<tr>${cells}</tr>`;
        })
        .join('');
      const borderCss =
        preset.outerBorder === 'transparent'
          ? 'border:0;'
          : `border:${ctl.borderWidth || 1}px solid ${preset.outerBorder};`;
      inner = `<div id="${id}" class="vf-simple-table-wrap${customCls}" style="width:100%;height:100%;overflow:auto;background:${
        ctl.backColor || '#ffffff'
      };${borderCss}border-radius:${ctl.borderRadius}px;box-shadow:${shadow};box-sizing:border-box;"><table class="vf-simple-table" style="border-collapse:collapse;width:max-content;min-width:100%;table-layout:auto;font-family:'${escapeHtml(
        ctl.fontFamily,
      )}',sans-serif;font-size:${ctl.fontSize}px;"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
      break;
    }

    case 'Divider':
      inner = `<div style="width:100%;height:100%;display:flex;align-items:center;"><hr id="${id}" class="${customCls}" style="width:100%;margin:0;border:0;border-top:${
        ctl.borderWidth || 1
      }px solid ${ctl.borderColor};opacity:1;" /></div>`;
      break;

    case 'HtmlBlock': {
      const borderCss =
        ctl.borderWidth > 0 ? `border:${ctl.borderWidth}px solid ${ctl.borderColor};` : 'border:0;';
      const rawHtml = ctl.htmlContent || '';
      const strippedHtml = deferredScripts
        ? rawHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (match) => {
            deferredScripts.push(match);
            return '';
          })
        : rawHtml;
      inner = `<div id="${id}" class="vf-html-block${customCls}" style="width:100%;height:100%;overflow:auto;background:${
        ctl.backColor || 'transparent'
      };${borderCss}border-radius:${ctl.borderRadius}px;box-shadow:${shadow};${fontCss}">${strippedHtml.trim()}</div>`;
      break;
    }
  }

  return `      <div class="vf-control" data-vf-id="${id}" style="${wrapStyle}">\n        ${inner}\n      </div>`;
}

function buildRuntimeScript(
  doc: UiDocument,
  entry: FormEntry,
  previewMode: boolean,
  mainFormId?: string,
): string {
  const entityName = inferEntityName(entry.form.name);
  const apiKey = doc.storage.apiKey || DEFAULT_JSONSTORAGE_API_KEY;
  const storageMode = doc.storage.mode || 'auto';
  const fallbackApiKey = (doc.storage.fallbackApiKey || '').trim();
  const seedUris: Record<string, string> = {};
  const seedFallbackIds: Record<string, string> = {};
  const seedJsCom: Record<string, {id: string; url: string; key?: string}> = {};
  const seedFtpUrls: Record<string, string> = {};
  Object.entries(doc.storage.collections || {}).forEach(([k, ref]) => {
    if (ref?.uri) seedUris[k] = ref.uri;
    const rawBin =
      ref?.fallbackBinId ||
      (ref?.fallbackUri?.match(/api\.jsonbin\.io\/v3\/b\/([a-fA-F0-9]{24})/i)?.[1] ?? '');
    if (rawBin && /^[a-fA-F0-9]{24}$/.test(rawBin)) {
      seedFallbackIds[k] = rawBin;
    }
    const rawJscId =
      ref?.jsComId ||
      (ref?.jsComUrl?.match(/^https:\/\/jsonstorage\.com\/([A-Za-z0-9_-]{6,64})(?:[/?#]|$)/i)?.[1] ??
        '');
    if (rawJscId && /^[A-Za-z0-9_-]{6,64}$/.test(rawJscId)) {
      seedJsCom[k] = {
        id: rawJscId,
        url: `${JSONSTORAGE_COM_BASE_URL}/${rawJscId}`,
        ...(ref?.jsComKey ? {key: ref.jsComKey} : {}),
      };
    }
    if (ref?.ftpUrl) {
      seedFtpUrls[k] = ref.ftpUrl;
    }
  });

  const formsMeta: Record<
    string,
    {
      name: string;
      filename: string;
      caption: string;
      entity: string;
      width: number;
      height: number;
      fullScreen: boolean;
      titleBarColor: string;
      titleTextColor: string;
    }
  > = {};
  doc.forms.forEach((f) => {
    formsMeta[f.form.name.toLowerCase()] = {
      name: f.form.name,
      filename: mainFormId && f.id === mainFormId ? 'index.html' : getFormHtmlFilename(f.form.name),
      caption: f.form.caption,
      entity: inferEntityName(f.form.name),
      width: f.form.width,
      height: f.form.height,
      fullScreen: f.form.fullScreen,
      titleBarColor: f.form.titleBarColor,
      titleTextColor: f.form.titleTextColor,
    };
  });

  const interactiveControls = entry.controls.filter(
    (c) => c.type === 'CommandButton' && c.onClickAction !== 'none',
  );
  const rangeControls = entry.controls.filter((c) => c.type === 'Range');

  const lines: string[] = [];
  lines.push(`var VF_ENTITY = "${escapeJsString(entityName)}";`);
  lines.push(`var VF_CURRENT_FORM = ${JSON.stringify(entry.form.name)};`);
  lines.push(`var VF_EDIT_INDEX = null;`);
  lines.push(`var VF_STORAGE_MODE = "${storageMode}";`);
  lines.push(`var VF_API_KEY = "${escapeJsString(apiKey)}";`);
  lines.push(`var VF_BASE_URL = "${JSONSTORAGE_BASE_URL}";`);
  lines.push(`var VF_JSONBIN_URL = "${JSONBIN_BASE_URL}";`);
  lines.push(`var VF_JSCOM_URL = "${JSONSTORAGE_COM_BASE_URL}";`);
  lines.push(`var VF_FALLBACK_KEY = "${escapeJsString(fallbackApiKey)}";`);
  lines.push(`var VF_SEED_URIS = ${JSON.stringify(seedUris)};`);
  lines.push(`var VF_SEED_FALLBACK_IDS = ${JSON.stringify(seedFallbackIds)};`);
  lines.push(`var VF_SEED_JSCOM = ${JSON.stringify(seedJsCom)};`);
  lines.push(`var VF_SEED_FTP_URLS = ${JSON.stringify(seedFtpUrls)};`);
  lines.push(`var VF_FORMS_META = ${JSON.stringify(formsMeta)};`);
  lines.push(`var VF_PREVIEW = ${previewMode ? 'true' : 'false'};`);
  lines.push(`var VF_FULLSCREEN = ${entry.form.fullScreen ? 'true' : 'false'};`);
  lines.push(`var VF_BASE_W = ${entry.form.width};`);
  lines.push(`var VF_BASE_H = ${entry.form.height};`);
  lines.push(`var VF_EXPORT_MODE = "${entry.form.exportMode}";`);
  lines.push(`var VF_EMBEDDED = /[?&]vfEmbed=1/.test(window.location.search);`);
  lines.push('');

  lines.push(`function vfShowToast(msg, kind) {
  var t = document.getElementById("vf-toast");
  if (!t) return;
  t.textContent = msg;
  t.style.background = kind === "error" ? "#b91c1c" : kind === "success" ? "#15803d" : "#0f172a";
  t.style.opacity = "1";
  t.style.transform = "translateY(0)";
  clearTimeout(window.__vfToastTimer);
  window.__vfToastTimer = setTimeout(function () {
    t.style.opacity = "0";
    t.style.transform = "translateY(12px)";
  }, 3400);
}

function vfFormatPhone(raw) {
  var hasPlus = String(raw || "").trim().charAt(0) === "+";
  var d = String(raw || "").replace(/\\D/g, "").slice(0, hasPlus ? 11 : 9);
  if (hasPlus) {
    return ["+" + d.slice(0, 2), d.slice(2, 5), d.slice(5, 8), d.slice(8, 11)].filter(Boolean).join(" ").trim();
  }
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join(" ").trim();
}

function vfFormatAccount(raw) {
  return String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24).replace(/(.{4})/g, "$1 ").trim();
}

function vfFormatAge(raw) {
  var d = String(raw || "").replace(/\\D/g, "");
  if (!d) return "";
  var n = Math.min(120, Math.max(0, parseInt(d, 10)));
  return String(n);
}

function vfGetUri(entity) {
  try {
    var saved = localStorage.getItem("vf_js_uri_" + entity);
    if (saved) return saved;
  } catch (e) {}
  return VF_SEED_URIS[entity] || "";
}

function vfSaveUri(entity, uri) {
  VF_SEED_URIS[entity] = uri;
  try { localStorage.setItem("vf_js_uri_" + entity, uri); } catch (e) {}
  if (VF_PREVIEW && window.parent) {
    try { window.parent.postMessage({ type: "vf-storage-uri", entity: entity, uri: uri }, "*"); } catch (e) {}
  }
}

function vfEscape(v) {
  return String(v == null ? "" : v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function vfCollectRecord() {
  var rec = { _id: "rec_" + Date.now(), _createdAt: new Date().toISOString() };
  document.querySelectorAll("[data-vf-field]").forEach(function (el) {
    var field = el.getAttribute("data-vf-field");
    var ftype = el.getAttribute("data-vf-type");
    if (ftype === "booleano") rec[field] = !!el.checked;
    else if (ftype === "numero") {
      var raw = String(el.value || "").trim();
      rec[field] = raw === "" ? null : Number(raw);
    } else rec[field] = String(el.value || "").trim();
  });
  return rec;
}

function vfValidateRequired() {
  var ok = true;
  document.querySelectorAll("[data-vf-required='true']").forEach(function (el) {
    var val = String(el.value || "").trim();
    var isEmail = el.getAttribute("data-vf-format") === "email";
    var bad = !val || (isEmail && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(val));
    if (bad) { ok = false; el.style.borderColor = "#dc2626"; }
    else { el.style.borderColor = ""; }
  });
  return ok;
}

function vfGetFallbackBinId(entity) {
  try {
    var saved = localStorage.getItem("vf_jb_id_" + entity);
    if (saved) return saved;
  } catch (e) {}
  return VF_SEED_FALLBACK_IDS[entity] || "";
}

function vfSaveFallbackBinId(entity, binId) {
  if (!binId) return;
  var uri = VF_JSONBIN_URL + "/" + binId;
  VF_SEED_FALLBACK_IDS[entity] = binId;
  try { localStorage.setItem("vf_jb_id_" + entity, binId); } catch (e) {}
  if (VF_PREVIEW && window.parent) {
    try {
      window.parent.postMessage({ type: "vf-storage-fallback", entity: entity, fallbackBinId: binId, fallbackUri: uri }, "*");
    } catch (e) {}
  }
}

function vfFetchWithTimeout(url, opts, timeoutMs) {
  if (typeof AbortController === "undefined") {
    return fetch(url, opts || {});
  }
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || 6000);
  var reqOpts = Object.assign({}, opts || {}, { signal: ctrl.signal });
  return fetch(url, reqOpts).finally(function () { clearTimeout(timer); });
}

function vfNormalizeRecords(data) {
  var root = (data && typeof data === "object" && !Array.isArray(data) && "record" in data) ? data.record : data;
  if (Array.isArray(root && root.records)) return root.records;
  if (Array.isArray(root)) return root;
  return [];
}

function vfCanUseJsonBinDirect() {
  return !!VF_FALLBACK_KEY;
}

function vfJsonBinViaParent(action, payload) {
  return new Promise(function (resolve, reject) {
    if (!VF_PREVIEW || !window.parent || window.parent === window) {
      reject(new Error("Proxy del editor no disponible."));
      return;
    }
    var reqId = "jb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      window.removeEventListener("message", onMsg);
      reject(new Error("Tiempo agotado al conectar con el proxy de JSONBin.io."));
    }, 12000);
    function onMsg(ev) {
      var d = ev && ev.data;
      if (!d || d.type !== "vf-jsonbin-res" || d.reqId !== reqId || done) return;
      done = true;
      clearTimeout(timer);
      window.removeEventListener("message", onMsg);
      if (d.ok) resolve(d.data || {});
      else reject(new Error(d.error || "Error al conectar con JSONBin.io."));
    }
    window.addEventListener("message", onMsg);
    window.parent.postMessage({ type: "vf-jsonbin-req", reqId: reqId, action: action, payload: payload }, "*");
  });
}

function vfFetchJsonBinDirect(binId) {
  var url = VF_JSONBIN_URL + "/" + binId + "/latest";
  var attempt = function (hdr) {
    var h = { "X-Bin-Meta": "false" };
    h[hdr] = VF_FALLBACK_KEY;
    return vfFetchWithTimeout(url, { headers: h }, 8000);
  };
  return attempt("X-Master-Key")
    .then(function (r) {
      if (r.status === 401 || r.status === 403) {
        return attempt("X-Access-Key").then(function (r2) { return r2.ok ? r2 : r; });
      }
      return r;
    })
    .then(function (r) {
      if (!r.ok) throw new Error("JSONBin HTTP " + r.status);
      return r.json();
    })
    .then(vfNormalizeRecords);
}

function vfPutJsonBinDirect(entity, binId, bodyObj) {
  var url = binId ? (VF_JSONBIN_URL + "/" + binId) : VF_JSONBIN_URL;
  var safeName = String(entity || "Datos").replace(/[^\\w\\s-]/g, "_").slice(0, 60) || "Datos";
  var attempt = function (hdr) {
    var h = { "Content-Type": "application/json" };
    h[hdr] = VF_FALLBACK_KEY;
    if (!binId) { h["X-Bin-Name"] = safeName; h["X-Bin-Private"] = "true"; }
    return vfFetchWithTimeout(url, {
      method: binId ? "PUT" : "POST",
      headers: h,
      body: JSON.stringify(bodyObj)
    }, 8000);
  };
  return attempt("X-Master-Key")
    .then(function (r) {
      if (r.status === 401 || r.status === 403) {
        return attempt("X-Access-Key").then(function (r2) { return r2.ok ? r2 : r; });
      }
      return r;
    })
    .then(function (r) {
      if (!r.ok) throw new Error("JSONBin HTTP " + r.status);
      return r.json();
    })
    .then(function (d) {
      var nextId = binId || (d && d.metadata && d.metadata.id) || "";
      if (nextId) vfSaveFallbackBinId(entity, nextId);
      return { uri: nextId ? (VF_JSONBIN_URL + "/" + nextId) : "", binId: nextId, provider: "jsonbin" };
    });
}

function vfFetchJsonBin(entity) {
  var binId = vfGetFallbackBinId(entity);
  if (!binId) return Promise.resolve([]);
  if (VF_PREVIEW && window.parent && window.parent !== window) {
    var payload = VF_FALLBACK_KEY ? { binId: binId, apiKey: VF_FALLBACK_KEY } : { binId: binId };
    return vfJsonBinViaParent("read", payload)
      .then(function (d) { return Array.isArray(d.records) ? d.records : []; })
      .catch(function (err) {
        if (!vfCanUseJsonBinDirect()) throw err;
        return vfFetchJsonBinDirect(binId);
      });
  }
  if (!vfCanUseJsonBinDirect()) {
    return Promise.reject(new Error("Respaldo JSONBin.io no configurado en este HTML5 exportado."));
  }
  return vfFetchJsonBinDirect(binId);
}

function vfPutJsonBin(entity, records) {
  var binId = vfGetFallbackBinId(entity);
  var bodyObj = { entity: entity, updatedAt: new Date().toISOString(), records: records };
  if (VF_PREVIEW && window.parent && window.parent !== window) {
    var reqBody = { entity: entity, records: records };
    if (binId) reqBody.binId = binId;
    if (VF_FALLBACK_KEY) reqBody.apiKey = VF_FALLBACK_KEY;
    return vfJsonBinViaParent("write", reqBody)
      .then(function (d) {
        if (!d || !d.binId) throw new Error("JSONBin.io no devolvió un identificador de bin válido.");
        vfSaveFallbackBinId(entity, d.binId);
        return { uri: d.uri, binId: d.binId, provider: "jsonbin" };
      })
      .catch(function (err) {
        if (!vfCanUseJsonBinDirect()) throw err;
        return vfPutJsonBinDirect(entity, binId, bodyObj);
      });
  }
  if (!vfCanUseJsonBinDirect()) {
    return Promise.reject(new Error("Respaldo JSONBin.io no configurado en este HTML5 exportado."));
  }
  return vfPutJsonBinDirect(entity, binId, bodyObj);
}

function vfSaveFtpMeta(entity, filename, url) {
  if (url) VF_SEED_FTP_URLS[entity] = url;
  if (VF_PREVIEW && window.parent) {
    try {
      window.parent.postMessage({ type: "vf-storage-ftp", entity: entity, ftpFile: filename, ftpUrl: url || "" }, "*");
    } catch (e) {}
  }
}

function vfFtpViaParent(action, payload) {
  return new Promise(function (resolve, reject) {
    if (!VF_PREVIEW || !window.parent || window.parent === window) {
      reject(new Error("El respaldo FTP requiere el servidor proxy del editor."));
      return;
    }
    var reqId = "ftp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      window.removeEventListener("message", onMsg);
      reject(new Error("Tiempo agotado al conectar con el servidor FTP."));
    }, 15000);
    function onMsg(ev) {
      var d = ev && ev.data;
      if (!d || d.type !== "vf-ftp-res" || d.reqId !== reqId || done) return;
      done = true;
      clearTimeout(timer);
      window.removeEventListener("message", onMsg);
      if (d.ok) resolve(d.data || {});
      else reject(new Error(d.error || "Error al operar con el archivo JSON en FTP."));
    }
    window.addEventListener("message", onMsg);
    window.parent.postMessage({ type: "vf-ftp-req", reqId: reqId, action: action, payload: payload }, "*");
  });
}

function vfFetchFtpJson(entity) {
  if (VF_PREVIEW && window.parent && window.parent !== window) {
    return vfFtpViaParent("read", { entity: entity }).then(function (d) {
      if (d && d.filename) vfSaveFtpMeta(entity, d.filename, d.url || "");
      return Array.isArray(d && d.records) ? d.records : [];
    });
  }
  var pubUrl = VF_SEED_FTP_URLS[entity];
  if (pubUrl) {
    return vfFetchWithTimeout(pubUrl + (pubUrl.indexOf("?") === -1 ? "?" : "&") + "_t=" + Date.now(), {}, 8000)
      .then(function (r) { if (!r.ok) throw new Error("FTP HTTP " + r.status); return r.json(); })
      .then(vfNormalizeRecords);
  }
  return Promise.reject(new Error("Sin URL pública de respaldo FTP para " + entity + ".json."));
}

function vfPutFtpJson(entity, records) {
  if (VF_PREVIEW && window.parent && window.parent !== window) {
    return vfFtpViaParent("write", { entity: entity, records: records }).then(function (d) {
      var fname = (d && d.filename) || (entity + ".json");
      var url = (d && d.url) || "";
      vfSaveFtpMeta(entity, fname, url);
      return { provider: "ftp", filename: fname, url: url };
    });
  }
  return Promise.reject(new Error("La escritura de respaldo .json en FTP solo está disponible desde el proxy del editor."));
}

function vfFetchJsonStorage(entity) {
  var uri = vfGetUri(entity);
  if (!uri) return Promise.reject(new Error("Sin URI de JsonStorage"));
  var sep = uri.indexOf("?") === -1 ? "?" : "&";
  return vfFetchWithTimeout(uri + sep + "apiKey=" + encodeURIComponent(VF_API_KEY), {}, 6000)
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(vfNormalizeRecords);
}

function vfPutJsonStorage(entity, records) {
  var uri = vfGetUri(entity);
  var body = JSON.stringify({ entity: entity, updatedAt: new Date().toISOString(), records: records });
  if (uri) {
    var sep = uri.indexOf("?") === -1 ? "?" : "&";
    return vfFetchWithTimeout(uri + sep + "apiKey=" + encodeURIComponent(VF_API_KEY), {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-api-key": VF_API_KEY },
      body: body
    }, 6000).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return { uri: uri, provider: "jsonstorage" }; });
  }
  return vfFetchWithTimeout(VF_BASE_URL + "?apiKey=" + encodeURIComponent(VF_API_KEY), {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": VF_API_KEY },
    body: body
  }, 6000)
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (data) {
      if (data && data.uri) vfSaveUri(entity, data.uri);
      return Object.assign({ provider: "jsonstorage" }, data || {});
    });
}

function vfGetJsComRef(entity) {
  try {
    var raw = localStorage.getItem("vf_jsc_ref_" + entity);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.id) return parsed;
    }
  } catch (e) {}
  return VF_SEED_JSCOM[entity] || null;
}

function vfSaveJsComRef(entity, ref) {
  if (!ref || !ref.id) return;
  var clean = { id: ref.id, url: VF_JSCOM_URL + "/" + ref.id, key: ref.key || "" };
  VF_SEED_JSCOM[entity] = clean;
  try { localStorage.setItem("vf_jsc_ref_" + entity, JSON.stringify(clean)); } catch (e) {}
  if (VF_PREVIEW && window.parent) {
    try {
      window.parent.postMessage({
        type: "vf-storage-jscom",
        entity: entity,
        jsComId: clean.id,
        jsComUrl: clean.url,
        jsComKey: clean.key
      }, "*");
    } catch (e) {}
  }
}

function vfFetchJsonStorageCom(entity) {
  var ref = vfGetJsComRef(entity);
  if (!ref || !ref.id) return Promise.reject(new Error("Sin bin en JsonStorage.com."));
  return vfFetchWithTimeout(VF_JSCOM_URL + "/" + encodeURIComponent(ref.id), {}, 6000)
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(vfNormalizeRecords);
}

function vfPutJsonStorageCom(entity, records) {
  var ref = vfGetJsComRef(entity);
  var body = JSON.stringify({ entity: entity, updatedAt: new Date().toISOString(), records: records });
  if (body.length > 100 * 1024) {
    return Promise.reject(new Error("Supera el límite de 100 KB de JsonStorage.com."));
  }
  var createNew = function () {
    return vfFetchWithTimeout(VF_JSCOM_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body
    }, 6000)
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.id || !d.key) throw new Error("Respuesta inválida de JsonStorage.com.");
        vfSaveJsComRef(entity, { id: d.id, key: d.key });
        return { id: d.id, url: VF_JSCOM_URL + "/" + d.id, provider: "jsonstorage_com" };
      });
  };
  if (ref && ref.id && ref.key) {
    return vfFetchWithTimeout(VF_JSCOM_URL + "/" + encodeURIComponent(ref.id), {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Bin-Key": ref.key },
      body: body
    }, 6000).then(function (r) {
      if (r.ok) {
        return { id: ref.id, url: VF_JSCOM_URL + "/" + ref.id, provider: "jsonstorage_com" };
      }
      if (r.status === 404 || r.status === 401 || r.status === 403) {
        return createNew();
      }
      throw new Error("HTTP " + r.status);
    });
  }
  return createNew();
}

function vfFetchRecords(entity, allowEmptyOnFail) {
  if (VF_STORAGE_MODE === "jsonbin") {
    return vfFetchJsonBin(entity);
  }
  if (VF_STORAGE_MODE === "jsonstorage_com") {
    return vfGetJsComRef(entity) ? vfFetchJsonStorageCom(entity) : Promise.resolve([]);
  }
  if (VF_STORAGE_MODE === "ftp") {
    return vfFetchFtpJson(entity);
  }
  if (VF_STORAGE_MODE === "jsonstorage") {
    return vfGetUri(entity) ? vfFetchJsonStorage(entity) : Promise.resolve([]);
  }
  // Auto order: 1. JSONBin.io -> 2. JsonStorage.net -> 3. JsonStorage.com -> 4. FTP (.json)
  var binId = vfGetFallbackBinId(entity);
  var uri = vfGetUri(entity);
  var jscRef = vfGetJsComRef(entity);
  var jbPromise = binId
    ? vfFetchJsonBin(entity)
    : Promise.reject(new Error("Sin copia en JSONBin.io."));
  return jbPromise.catch(function (jbErr) {
    var jsPromise = uri
      ? vfFetchJsonStorage(entity).then(function (recs) {
          vfShowToast("JSONBin.io no disponible. Datos leídos desde respaldo JsonStorage.net.", "info");
          return recs;
        })
      : Promise.reject(new Error("Sin URI de JsonStorage.net."));
    return jsPromise.catch(function (jsErr) {
      var jscPromise = jscRef && jscRef.id
        ? vfFetchJsonStorageCom(entity).then(function (recs) {
            vfShowToast("Datos leídos desde respaldo JsonStorage.com.", "info");
            return recs;
          })
        : Promise.reject(new Error("Sin copia en JsonStorage.com."));
      return jscPromise.catch(function (jscErr) {
        return vfFetchFtpJson(entity).then(function (recs) {
          if (recs.length > 0 || !allowEmptyOnFail) {
            vfShowToast("Datos leídos desde respaldo FTP (" + entity + ".json).", "info");
          }
          return recs;
        }).catch(function (ftpErr) {
          if ((!binId && !uri && !(jscRef && jscRef.id)) || allowEmptyOnFail) return [];
          var jMsg = jbErr && jbErr.message ? jbErr.message : "error";
          var sMsg = jsErr && jsErr.message ? jsErr.message : "error";
          var cMsg = jscErr && jscErr.message ? jscErr.message : "error";
          var fMsg = ftpErr && ftpErr.message ? ftpErr.message : "error";
          throw new Error("JSONBin.io: " + jMsg + " · JsonStorage.net: " + sMsg + " · JsonStorage.com: " + cMsg + " · FTP: " + fMsg);
        });
      });
    });
  });
}

function vfPutRecords(entity, records) {
  if (VF_STORAGE_MODE === "jsonbin") {
    return vfPutJsonBin(entity, records);
  }
  if (VF_STORAGE_MODE === "jsonstorage_com") {
    return vfPutJsonStorageCom(entity, records);
  }
  if (VF_STORAGE_MODE === "ftp") {
    return vfPutFtpJson(entity, records);
  }
  if (VF_STORAGE_MODE === "jsonstorage") {
    return vfPutJsonStorage(entity, records);
  }
  // Auto order: 1. JSONBin.io -> 2. JsonStorage.net -> 3. JsonStorage.com -> 4. FTP (.json)
  return vfPutJsonBin(entity, records).then(function (res) {
    return Object.assign({ provider: "jsonbin" }, res || {});
  }).catch(function (jbErr) {
    return vfPutJsonStorage(entity, records).then(function (jsRes) {
      return Object.assign({ fallbackUsed: true, provider: "jsonstorage" }, jsRes || {});
    }).catch(function (jsErr) {
      return vfPutJsonStorageCom(entity, records).then(function (jscRes) {
        return Object.assign({ fallbackUsed: true, provider: "jsonstorage_com" }, jscRes || {});
      }).catch(function (jscErr) {
        return vfPutFtpJson(entity, records).then(function (ftpRes) {
          return Object.assign({ fallbackUsed: true, provider: "ftp" }, ftpRes || {});
        }).catch(function (ftpErr) {
          var jMsg = jbErr && jbErr.message ? jbErr.message : "Error en respaldo";
          var sMsg = jsErr && jsErr.message ? jsErr.message : "Error de red";
          var cMsg = jscErr && jscErr.message ? jscErr.message : "Error en JsonStorage.com";
          var fMsg = ftpErr && ftpErr.message ? ftpErr.message : "Error en FTP";
          throw new Error("JSONBin.io: " + jMsg + " · JsonStorage.net: " + sMsg + " · JsonStorage.com: " + cMsg + " · FTP: " + fMsg);
        });
      });
    });
  });
}

function vfResolveEditForm(entity, explicitName) {
  if (explicitName && VF_FORMS_META[String(explicitName).toLowerCase()]) {
    return VF_FORMS_META[String(explicitName).toLowerCase()];
  }
  var keys = Object.keys(VF_FORMS_META);
  var match = null;
  for (var i = 0; i < keys.length; i++) {
    var m = VF_FORMS_META[keys[i]];
    if (m.entity && entity && m.entity.toLowerCase() === String(entity).toLowerCase()) {
      if (m.name.toLowerCase() !== VF_CURRENT_FORM.toLowerCase()) return m;
      match = m;
    }
  }
  return match;
}

function vfLoadRecordIntoForm(rec, idx) {
  if (!rec || typeof rec !== "object") return;
  VF_EDIT_INDEX = typeof idx === "number" ? idx : null;
  document.querySelectorAll("[data-vf-field]").forEach(function (el) {
    var field = el.getAttribute("data-vf-field");
    var ftype = el.getAttribute("data-vf-type");
    var hasKey = Object.prototype.hasOwnProperty.call(rec, field);
    var val = hasKey ? rec[field] : "";
    if (ftype === "booleano") {
      el.checked = !!val;
    } else {
      el.value = val == null ? "" : String(val);
    }
    el.style.borderColor = "";
  });
  vfShowToast("Editando registro" + (VF_EDIT_INDEX !== null ? " #" + (VF_EDIT_INDEX + 1) : "") + ". Modifica y pulsa Guardar.", "info");
}

function vfRenderTable(wrap, records) {
  var entity = wrap.getAttribute("data-vf-entity");
  var allowDelete = wrap.getAttribute("data-vf-row-actions") === "true";
  var explicitEdit = wrap.getAttribute("data-vf-edit-form") || "";
  var editMeta = vfResolveEditForm(entity, explicitEdit);
  var allowEdit = !!editMeta;
  var hasActions = allowEdit || allowDelete;
  var cols = [];
  try { cols = JSON.parse(wrap.getAttribute("data-vf-cols") || "[]"); } catch (e) {}
  if (!Array.isArray(cols)) cols = [];
  if (records.length > 0) {
    records.forEach(function (r) {
      Object.keys(r).forEach(function (k) {
        if (k.charAt(0) !== "_" && cols.indexOf(k) === -1) cols.push(k);
      });
    });
  }
  if (cols.length === 0) cols = ["(sin columnas)"];
  var table = wrap.querySelector("table");
  if (!table) return;
  var thead = "<tr>" + (hasActions ? "<th style='padding:8px 12px;text-align:left;font-size:12px;font-weight:600;color:#475569;background:#f1f5f9;border-bottom:1px solid #cbd5e1;white-space:nowrap;'>Acciones</th>" : "") + cols.map(function (c) {
    return "<th style='padding:8px 12px;text-align:left;font-size:12px;font-weight:600;color:#475569;background:#f1f5f9;border-bottom:1px solid #cbd5e1;white-space:nowrap;'>" + vfEscape(c) + "</th>";
  }).join("") + "</tr>";
  var imgExtRe = /\\.(jpe?g|png|webp|gif|svg|bmp|avif)(?:[?#].*)?$/i;
  var unsafeSchemeRe = /^\\s*(javascript|vbscript|data):/i;
  var tbody = "";
  if (records.length === 0) {
    tbody = "<tr><td colspan='" + (cols.length + (hasActions ? 1 : 0)) + "' style='padding:24px;text-align:center;color:#64748b;font-size:13px;'>No hay registros guardados en " + vfEscape(entity) + ".</td></tr>";
  } else {
    tbody = records.map(function (rec, idx) {
      var cells = cols.map(function (c) {
        var val = rec[c];
        if (typeof val === "boolean") {
          return "<td style='padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0;vertical-align:middle;'><input type='checkbox' " + (val ? "checked " : "") + "disabled aria-label='" + vfEscape(val ? "Sí" : "No") + "' style='width:16px;height:16px;accent-color:#1d4ed8;cursor:default;' /></td>";
        }
        var strVal = val == null ? "" : String(val).trim();
        if (strVal && !unsafeSchemeRe.test(strVal) && imgExtRe.test(strVal)) {
          return "<td style='padding:8px 12px;border-bottom:1px solid #e2e8f0;vertical-align:middle;'><img src='" + vfEscape(strVal) + "' alt='" + vfEscape(c) + "' loading='lazy' style='height:150px;width:auto;max-width:none;object-fit:contain;border-radius:4px;display:block;' /></td>";
        }
        return "<td style='padding:8px 12px;font-size:13px;color:#1e293b;border-bottom:1px solid #e2e8f0;font-variant-numeric:tabular-nums;white-space:nowrap;vertical-align:middle;'>" + vfEscape(val == null ? "" : val) + "</td>";
      }).join("");
      var actBtns = "";
      if (allowEdit) {
        actBtns += "<button type='button' data-vf-edit='" + idx + "' class='vf-row-edit' title='Editar registro'>Editar</button>";
      }
      if (allowDelete) {
        actBtns += "<button type='button' data-vf-del='" + idx + "' class='vf-row-del' title='Eliminar registro'>Eliminar</button>";
      }
      var act = hasActions ? "<td style='padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:left;white-space:nowrap;vertical-align:middle;'>" + actBtns + "</td>" : "";
      return "<tr>" + act + cells + "</tr>";
    }).join("");
  }
  table.innerHTML = "<thead>" + thead + "</thead><tbody>" + tbody + "</tbody>";
  if (allowEdit) {
    table.querySelectorAll("[data-vf-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.getAttribute("data-vf-edit"));
        var rec = records[idx];
        if (!rec || !editMeta) return;
        vfOpenFormForEdit(editMeta.name, entity, rec, idx);
      });
    });
  }
  if (allowDelete) {
    table.querySelectorAll("[data-vf-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.getAttribute("data-vf-del"));
        var next = records.slice(0, idx).concat(records.slice(idx + 1));
        vfPutRecords(entity, next)
          .then(function () {
            vfRenderTable(wrap, next);
            vfShowToast("Registro eliminado de " + entity + ".", "info");
          })
          .catch(function (err) { vfShowToast("Error al eliminar: " + err.message, "error"); });
      });
    });
  }
}

function vfLoadDataGrid(targetId, showNotice) {
  var nodes = targetId
    ? Array.prototype.slice.call(document.querySelectorAll("#" + targetId + "[data-vf-entity]"))
    : Array.prototype.slice.call(document.querySelectorAll("[data-vf-entity]"));
  nodes.forEach(function (wrap) {
    var entity = wrap.getAttribute("data-vf-entity");
    if (!entity) return;
    vfFetchRecords(entity)
      .then(function (records) {
        vfRenderTable(wrap, records);
        if (showNotice) vfShowToast("Cargados " + records.length + " registro(s) de " + entity + ".", "success");
      })
      .catch(function (err) {
        vfShowToast("Error al cargar " + entity + ": " + err.message, "error");
      });
  });
}

var vfFloatZ = 9000;
function vfOpenFormForEdit(formName, entity, rec, idx) {
  if (!formName) return;
  var meta = VF_FORMS_META[String(formName).toLowerCase()];
  var openAsFloat = VF_FULLSCREEN && meta && !meta.fullScreen;
  if (VF_PREVIEW && window.parent) {
    window.parent.postMessage({
      type: openAsFloat ? "vf-open-floating-form" : "vf-open-form",
      formName: meta ? meta.name : formName,
      editRecord: rec,
      editIndex: idx,
    }, "*");
    return;
  }
  if (meta && meta.name.toLowerCase() === VF_CURRENT_FORM.toLowerCase()) {
    vfLoadRecordIntoForm(rec, idx);
    return;
  }
  try {
    sessionStorage.setItem("vf_edit_" + entity, JSON.stringify({ record: rec, index: idx }));
  } catch (e) {}
  if (openAsFloat) {
    vfOpenFloatingWindow(meta, { record: rec, index: idx });
    return;
  }
  window.location.href = (meta && meta.filename ? meta.filename : (meta ? meta.name : formName) + ".html") + "?vfEdit=1";
}

function vfOpenFloatingWindow(meta, editPayload) {
  var existing = document.querySelector("[data-vf-float='" + meta.name + "']");
  if (existing) {
    existing.style.zIndex = String(++vfFloatZ);
    var bodyEx = existing.querySelector(".vf-float-body");
    if (bodyEx) bodyEx.style.display = "block";
    if (editPayload) {
      var fr = existing.querySelector("iframe");
      if (fr && fr.contentWindow) {
        try {
          fr.contentWindow.postMessage({ type: "vf-edit-record", record: editPayload.record, index: editPayload.index }, "*");
        } catch (e) {}
      }
    }
    return;
  }
  var vw = window.innerWidth;
  var vh = window.innerHeight;
  var isMobile = vw <= 640;
  var w = isMobile ? vw : Math.min(meta.width + 2, vw - 24);
  var h = isMobile ? vh : Math.min(meta.height + 42, vh - 32);
  var left = isMobile ? 0 : Math.max(12, Math.round((vw - w) / 2));
  var top = isMobile ? 0 : Math.max(16, Math.round((vh - h) / 2));

  var win = document.createElement("div");
  win.setAttribute("data-vf-float", meta.name);
  win.style.cssText = isMobile
    ? "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:" + (++vfFloatZ) + ";display:flex;flex-direction:column;background:#ffffff;border:0;border-radius:0;box-shadow:none;overflow:hidden;"
    : "position:fixed;left:" + left + "px;top:" + top + "px;width:" + w + "px;height:" + h + "px;z-index:" + (++vfFloatZ) + ";display:flex;flex-direction:column;background:#ffffff;border:1px solid #64748b;border-radius:8px;box-shadow:0 24px 56px rgba(15,23,42,0.34);overflow:hidden;min-width:260px;min-height:140px;";

  var bar = document.createElement("div");
  bar.style.cssText = "height:" + (isMobile ? "44px" : "38px") + ";padding:0 10px 0 12px;background:" + meta.titleBarColor + ";color:" + meta.titleTextColor + ";display:flex;align-items:center;justify-content:space-between;cursor:" + (isMobile ? "default" : "move") + ";user-select:none;-webkit-user-select:none;touch-action:" + (isMobile ? "manipulation" : "none") + ";flex-shrink:0;";
  bar.innerHTML = "<span style='font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" + vfEscape(meta.caption) + "</span>" +
    "<div style='display:flex;align-items:center;gap:6px;flex-shrink:0;'>" +
    (isMobile ? "" : "<button type='button' data-act='min' title='Minimizar' style='width:24px;height:24px;border:0;border-radius:4px;background:rgba(255,255,255,0.18);color:" + meta.titleTextColor + ";cursor:pointer;font-size:12px;touch-action:manipulation;'>−</button>") +
    (isMobile ? "" : "<button type='button' data-act='max' title='Maximizar' style='width:24px;height:24px;border:0;border-radius:4px;background:rgba(255,255,255,0.18);color:" + meta.titleTextColor + ";cursor:pointer;font-size:11px;touch-action:manipulation;'>□</button>") +
    "<button type='button' data-act='close' title='Cerrar' style='width:" + (isMobile ? "32px" : "24px") + ";height:" + (isMobile ? "32px" : "24px") + ";border:0;border-radius:4px;background:rgba(239,68,68,0.88);color:#fff;cursor:pointer;font-size:" + (isMobile ? "18px" : "14px") + ";line-height:1;touch-action:manipulation;'>×</button>" +
    "</div>";

  var body = document.createElement("div");
  body.className = "vf-float-body";
  body.style.cssText = "position:relative;flex:1;min-height:0;background:#ffffff;-webkit-overflow-scrolling:touch;";

  var iframe = document.createElement("iframe");
  iframe.src = (meta.filename || (meta.name + ".html")) + "?vfEmbed=1" + (editPayload ? "&vfEdit=1" : "");
  iframe.style.cssText = "width:100%;height:100%;border:0;display:block;";
  if (editPayload) {
    iframe.addEventListener("load", function () {
      try {
        iframe.contentWindow.postMessage({ type: "vf-edit-record", record: editPayload.record, index: editPayload.index }, "*");
      } catch (e) {}
    });
  }
  body.appendChild(iframe);

  var shield = document.createElement("div");
  shield.style.cssText = "position:absolute;inset:0;display:none;z-index:20;";
  body.appendChild(shield);

  var resizer = document.createElement("div");
  resizer.title = "Redimensionar ventana";
  resizer.style.cssText = "position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;z-index:30;touch-action:none;background:linear-gradient(135deg,transparent 50%,#64748b 50%);";
  win.appendChild(bar);
  win.appendChild(body);
  win.appendChild(resizer);
  document.body.appendChild(win);

  var prevRect = null;
  var minimized = false;
  var mode = null, sx = 0, sy = 0, sl = 0, st = 0, sw = 0, sh = 0;

  function onWinMove(e) {
    if (!mode) return;
    if (mode === "drag") {
      win.style.left = Math.max(0, sl + (e.clientX - sx)) + "px";
      win.style.top = Math.max(0, st + (e.clientY - sy)) + "px";
    } else if (mode === "resize") {
      win.style.width = Math.max(260, sw + (e.clientX - sx)) + "px";
      win.style.height = Math.max(140, sh + (e.clientY - sy)) + "px";
    }
  }
  function onWinUp() {
    if (mode) { mode = null; shield.style.display = "none"; }
  }
  window.addEventListener("pointermove", onWinMove);
  window.addEventListener("pointerup", onWinUp);
  window.addEventListener("pointercancel", onWinUp);

  var minBtn = bar.querySelector("[data-act='min']");
  var maxBtn = bar.querySelector("[data-act='max']");
  var closeBtn = bar.querySelector("[data-act='close']");
  if (isMobile) resizer.style.display = "none";
  if (closeBtn) closeBtn.addEventListener("click", function () {
    window.removeEventListener("pointermove", onWinMove);
    window.removeEventListener("pointerup", onWinUp);
    window.removeEventListener("pointercancel", onWinUp);
    win.remove();
  });
  if (minBtn) minBtn.addEventListener("click", function () {
    minimized = !minimized;
    body.style.display = minimized ? "none" : "block";
    win.style.height = minimized ? "38px" : (prevRect ? prevRect.h : h) + "px";
    resizer.style.display = minimized ? "none" : "block";
  });
  if (maxBtn) maxBtn.addEventListener("click", function () {
    if (minimized) { minimized = false; body.style.display = "block"; resizer.style.display = "block"; }
    if (prevRect) {
      win.style.left = prevRect.l + "px"; win.style.top = prevRect.t + "px";
      win.style.width = prevRect.w + "px"; win.style.height = prevRect.h + "px";
      prevRect = null;
    } else {
      prevRect = { l: win.offsetLeft, t: win.offsetTop, w: win.offsetWidth, h: win.offsetHeight };
      win.style.left = "8px"; win.style.top = "8px";
      win.style.width = (window.innerWidth - 16) + "px"; win.style.height = (window.innerHeight - 16) + "px";
    }
  });

  win.addEventListener("pointerdown", function () { win.style.zIndex = String(++vfFloatZ); });

  if (!isMobile) {
    bar.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      mode = "drag"; sx = e.clientX; sy = e.clientY; sl = win.offsetLeft; st = win.offsetTop;
      shield.style.display = "block";
    });
    resizer.addEventListener("pointerdown", function (e) {
      e.stopPropagation();
      if (e.pointerType === "mouse" && e.button !== 0) return;
      mode = "resize"; sx = e.clientX; sy = e.clientY; sw = win.offsetWidth; sh = win.offsetHeight;
      shield.style.display = "block";
    });
  }
}

function vfOpenForm(formName) {
  if (!formName) return;
  var meta = VF_FORMS_META[String(formName).toLowerCase()];
  var openAsFloat = VF_FULLSCREEN && meta && !meta.fullScreen;
  if (VF_PREVIEW && window.parent) {
    if (openAsFloat) {
      window.parent.postMessage({ type: "vf-open-floating-form", formName: meta.name }, "*");
    } else {
      window.parent.postMessage({ type: "vf-open-form", formName: formName }, "*");
    }
    return;
  }
  if (openAsFloat) {
    vfOpenFloatingWindow(meta, null);
    return;
  }
  window.location.href = (meta && meta.filename) ? meta.filename : (formName + ".html");
}

function vfCloseForm() {
  if (window.parent && window.parent !== window) {
    try {
      window.parent.postMessage({ type: "vf-close-form", formName: VF_CURRENT_FORM }, "*");
      return;
    } catch (e) {}
  }
  if (window.history && window.history.length > 1) {
    window.history.back();
  } else {
    try { window.close(); } catch (e) {}
  }
}

function vfFitResponsive() {
  if (VF_EXPORT_MODE === "bootstrap-flow") return;
  var vw = window.innerWidth || document.documentElement.clientWidth || VF_BASE_W;
  var isMobile = vw <= 640;
  if (VF_FULLSCREEN && !VF_EMBEDDED) {
    var inner = document.getElementById("vf-canvas-scale");
    var holder = document.getElementById("vf-canvas-holder");
    if (!inner || !holder) return;
    var avail = Math.max(240, vw);
    var ratio = Math.min(1, avail / VF_BASE_W);
    inner.style.transform = ratio < 1 ? "scale(" + ratio.toFixed(4) + ")" : "none";
    inner.style.transformOrigin = "top left";
    inner.style.width = ratio < 1 ? VF_BASE_W + "px" : "100%";
    holder.style.height = ratio < 1 ? Math.ceil(VF_BASE_H * ratio) + "px" : "auto";
    holder.style.overflow = ratio < 1 ? "hidden" : "visible";
    return;
  }
  var wrap = document.getElementById("vf-scale-wrap");
  var frame = document.getElementById("vf-window");
  var surface = document.getElementById("vf-form-surface");
  if (!wrap || !frame) return;
  if (isMobile) {
    // On mobile phones, display window-mode forms full-screen with crisp edge-to-edge scaling
    frame.style.transform = "none";
    wrap.style.height = "auto";
    if (surface) {
      var mRatio = Math.min(1, Math.max(240, vw) / VF_BASE_W);
      surface.style.transform = mRatio < 1 ? "scale(" + mRatio.toFixed(4) + ")" : "none";
      surface.style.transformOrigin = "top left";
      surface.style.marginBottom = mRatio < 1 ? -Math.ceil(VF_BASE_H * (1 - mRatio)) + "px" : "0";
    }
    return;
  }
  if (surface) {
    surface.style.transform = "none";
    surface.style.transformOrigin = "";
    surface.style.marginBottom = "0";
  }
  if (VF_EXPORT_MODE === "responsive-scaled" || VF_EMBEDDED) {
    var pad = VF_EMBEDDED ? 0 : 24;
    var maxW = Math.max(220, vw - pad);
    var ratioW = Math.min(1, maxW / VF_BASE_W);
    frame.style.transform = ratioW < 1 ? "scale(" + ratioW.toFixed(4) + ")" : "none";
    frame.style.transformOrigin = "top center";
    wrap.style.height = ratioW < 1 ? Math.ceil(frame.offsetHeight * ratioW) + "px" : "auto";
  }
}
`);

  lines.push(`document.addEventListener("DOMContentLoaded", function () {
  // Embedded inside floating window: remove redundant outer frame/titlebar
  if (VF_EMBEDDED) {
    var vp = document.querySelector(".vf-viewport");
    if (vp) vp.style.padding = "0";
    var tb = document.getElementById("vf-titlebar");
    if (tb) tb.style.display = "none";
    var winEl = document.getElementById("vf-window");
    if (winEl) {
      winEl.style.border = "none";
      winEl.style.borderRadius = "0";
      winEl.style.boxShadow = "none";
    }
    document.body.style.background = "${entry.form.backColor}";
  }

  vfFitResponsive();
  window.addEventListener("resize", vfFitResponsive);
  window.addEventListener("load", vfFitResponsive);
  setTimeout(vfFitResponsive, 60);

  // Auto-formatting for special input types
  document.querySelectorAll("[data-vf-format]").forEach(function (el) {
    var fmt = el.getAttribute("data-vf-format");
    el.addEventListener("input", function () {
      if (fmt === "phone") el.value = vfFormatPhone(el.value);
      else if (fmt === "account") el.value = vfFormatAccount(el.value);
      else if (fmt === "age") el.value = vfFormatAge(el.value);
    });
    if (fmt === "email") {
      el.addEventListener("blur", function () {
        el.value = String(el.value || "").trim().toLowerCase();
        var bad = el.value && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(el.value);
        el.style.borderColor = bad ? "#dc2626" : "";
      });
    }
  });

  // Draggable simulated window & minimize button (when not fullScreen & not embedded)
  if (!VF_FULLSCREEN && !VF_EMBEDDED) {
    var win = document.getElementById("vf-window");
    var bar = document.getElementById("vf-titlebar");
    var minBtn = document.getElementById("vf-btn-min");
    var formEl = document.getElementById("vf-form-surface");
    if (minBtn && formEl) {
      minBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var hidden = formEl.style.display === "none";
        formEl.style.display = hidden ? "" : "none";
      });
    }
    if (win && bar) {
      var dragging = false, sx = 0, sy = 0, tx = 0, ty = 0;
      bar.style.cursor = window.innerWidth <= 640 ? "default" : "move";
      bar.style.touchAction = window.innerWidth <= 640 ? "manipulation" : "none";
      bar.addEventListener("pointerdown", function (e) {
        if (window.innerWidth <= 640 || e.target.closest("button")) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        dragging = true;
        sx = e.clientX - tx;
        sy = e.clientY - ty;
      });
      window.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        tx = e.clientX - sx;
        ty = e.clientY - sy;
        win.style.transform = "translate(" + tx + "px," + ty + "px)";
      });
      window.addEventListener("pointerup", function () { dragging = false; });
      window.addEventListener("pointercancel", function () { dragging = false; });
    }
  }

  // Auto-load bound DataGrids
  document.querySelectorAll("[data-vf-entity][data-vf-autoload='true']").forEach(function (wrap) {
    vfLoadDataGrid(wrap.id, false);
  });

  // Toggle technical details on Product cards
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-action='toggle-details']") : null;
    if (!btn) return;
    var card = btn.closest(".card");
    if (!card) return;
    var details = card.querySelector("[data-details-content]");
    if (!details) return;
    details.style.display = details.style.display === "none" ? "block" : "none";
  });

  // Refresh DataGrids when child floating window saves a record, close floating window, or load record to edit
  window.addEventListener("message", function (e) {
    if (!e.data || typeof e.data !== "object") return;
    if (e.data.type === "vf-record-saved") {
      vfLoadDataGrid("", false);
    } else if (e.data.type === "vf-close-form" && typeof e.data.formName === "string") {
      var targetLower = e.data.formName.toLowerCase();
      document.querySelectorAll("[data-vf-float]").forEach(function (w) {
        if ((w.getAttribute("data-vf-float") || "").toLowerCase() === targetLower) w.remove();
      });
    } else if (e.data.type === "vf-edit-record" && e.data.record) {
      vfLoadRecordIntoForm(e.data.record, e.data.index);
    }
  });

  // Check if opened with an initial record to edit (preview injection or sessionStorage)
  if (window.__VF_INITIAL_EDIT__ && window.__VF_INITIAL_EDIT__.record) {
    vfLoadRecordIntoForm(window.__VF_INITIAL_EDIT__.record, window.__VF_INITIAL_EDIT__.index);
    window.__VF_INITIAL_EDIT__ = null;
  } else if (/[?&]vfEdit=1/.test(window.location.search)) {
    try {
      var rawEdit = sessionStorage.getItem("vf_edit_" + VF_ENTITY);
      if (rawEdit) {
        sessionStorage.removeItem("vf_edit_" + VF_ENTITY);
        var parsedEdit = JSON.parse(rawEdit);
        if (parsedEdit && parsedEdit.record) vfLoadRecordIntoForm(parsedEdit.record, parsedEdit.index);
      }
    } catch (e) {}
  }
`);

  for (const r of rangeControls) {
    const id = safeId(r.name, r.id);
    lines.push(`  var r_${id} = document.getElementById("${id}");`);
    lines.push(
      `  if (r_${id}) r_${id}.addEventListener("input", function () { var v = document.getElementById("${id}_val"); if (v) v.textContent = r_${id}.value; });`,
    );
  }

  // Open internal form when clicking linked images/elements with data-vf-open-form
  lines.push(`  document.addEventListener("click", function (e) {
    var formLink = e.target && e.target.closest ? e.target.closest("[data-vf-open-form]") : null;
    if (!formLink) return;
    var targetForm = formLink.getAttribute("data-vf-open-form") || "";
    if (!targetForm) return;
    e.preventDefault();
    vfOpenForm(targetForm);
  });`);

  // Smooth scroll for internal anchor/bookmark links (a[href^="#"])
  lines.push(`  document.addEventListener("click", function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!link) return;
    var href = link.getAttribute("href") || "";
    if (href.length <= 1) return;
    var target = document.getElementById(href.slice(1));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });`);

  // Capture-phase guard: ensure disabled controls never fire click listeners (direct or delegated)
  lines.push(`  document.addEventListener("click", function (e) {
    var d = e.target && e.target.closest ? e.target.closest("button:disabled, input:disabled, select:disabled, textarea:disabled") : null;
    if (d) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  }, true);`);

  for (const c of interactiveControls) {
    const id = safeId(c.name, c.id);
    lines.push(`  var b_${id} = document.getElementById("${id}");`);
    lines.push(`  if (b_${id}) b_${id}.addEventListener("click", function (e) {`);
    lines.push(`    if (b_${id}.disabled) { e.preventDefault(); e.stopPropagation(); return; }`);
    switch (c.onClickAction) {
      case 'alert':
        lines.push(`    vfShowToast("${escapeJsString(c.actionMessage || 'Acción completada.')}", "info");`);
        break;
      case 'toggleVisible': {
        const target = safeId(c.actionTarget || '', '');
        if (target) {
          lines.push(`    var t_${id} = document.querySelector("[data-vf-id='${target}']");`);
          lines.push(`    if (t_${id}) t_${id}.style.display = t_${id}.style.display === "none" ? "" : "none";`);
        }
        break;
      }
      case 'validateForm':
        lines.push('    if (!vfValidateRequired()) {');
        lines.push('      vfShowToast("Completa correctamente los campos obligatorios.", "error");');
        lines.push('    } else {');
        lines.push(`      vfShowToast("${escapeJsString(c.actionMessage || 'Formulario validado correctamente.')}", "success");`);
        lines.push('    }');
        break;
      case 'resetForm':
        lines.push('    VF_EDIT_INDEX = null;');
        lines.push('    document.querySelectorAll("#vf-form-surface input,#vf-form-surface textarea").forEach(function (el) {');
        lines.push('      if (el.type === "checkbox" || el.type === "radio") el.checked = false;');
        lines.push('      else el.value = "";');
        lines.push('      el.style.borderColor = "";');
        lines.push('    });');
        lines.push('    vfShowToast("Campos restablecidos.", "info");');
        break;
      case 'openUrl':
        if (c.href) {
          lines.push(`    window.location.href = "${escapeJsString(safeHref(c.href))}";`);
        }
        break;
      case 'openForm':
        if (c.actionTarget) {
          lines.push(`    vfOpenForm("${escapeJsString(c.actionTarget)}");`);
        }
        break;
      case 'sendEmail':
        lines.push('    if (!vfValidateRequired()) {');
        lines.push('      vfShowToast("Completa los campos obligatorios antes de enviar.", "error");');
        lines.push('      return;');
        lines.push('    }');
        lines.push(`    var toAddr = "${escapeJsString((c.emailTo || '').trim())}";`);
        lines.push(`    var subj = "${escapeJsString(c.emailSubject || entry.form.caption)}";`);
        lines.push(`    var customBody = "${escapeJsString(c.emailBody || '')}";`);
        lines.push('    var summary = [];');
        lines.push('    document.querySelectorAll("[data-vf-field]").forEach(function (el) {');
        lines.push('      var f = el.getAttribute("data-vf-field");');
        lines.push('      var ft = el.getAttribute("data-vf-type");');
        lines.push('      var v = ft === "booleano" ? (el.checked ? "Sí" : "No") : String(el.value || "").trim();');
        lines.push('      if (v) summary.push(f + ": " + v);');
        lines.push('    });');
        lines.push('    var bodyTxt = [customBody, summary.join("\\n")].filter(Boolean).join("\\n\\n");');
        lines.push('    var mailUrl = "mailto:" + encodeURIComponent(toAddr) + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(bodyTxt);');
        lines.push('    vfShowToast("Abriendo cliente de correo...", "info");');
        lines.push('    window.location.href = mailUrl;');
        break;
      case 'saveRecord':
        lines.push('    if (!vfValidateRequired()) {');
        lines.push('      vfShowToast("Completa los campos obligatorios antes de guardar.", "error");');
        lines.push('      return;');
        lines.push('    }');
        lines.push(`    b_${id}.disabled = true;`);
        lines.push('    var rec = vfCollectRecord();');
        lines.push('    var editingIdx = VF_EDIT_INDEX;');
        lines.push('    vfFetchRecords(VF_ENTITY, editingIdx === null)');
        lines.push('      .then(function (list) {');
        lines.push('        var nextList;');
        lines.push('        if (editingIdx !== null && list[editingIdx]) {');
        lines.push('          rec._id = list[editingIdx]._id || rec._id;');
        lines.push('          rec._createdAt = list[editingIdx]._createdAt || rec._createdAt;');
        lines.push('          rec._updatedAt = new Date().toISOString();');
        lines.push('          nextList = list.slice();');
        lines.push('          nextList[editingIdx] = rec;');
        lines.push('        } else {');
        lines.push('          nextList = list.concat([rec]);');
        lines.push('        }');
        lines.push('        return vfPutRecords(VF_ENTITY, nextList);');
        lines.push('      })');
        lines.push('      .then(function (saveRes) {');
        lines.push('        var wasEdit = editingIdx !== null;');
        lines.push('        VF_EDIT_INDEX = null;');
        lines.push('        var usedProv = saveRes && saveRes.provider;');
        lines.push('        var usedFb = !!(saveRes && saveRes.fallbackUsed);');
        lines.push(`        var okMsg = usedProv === "ftp" ? (wasEdit ? "Actualizado en respaldo FTP (" + VF_ENTITY + ".json)." : "Guardado en respaldo FTP (" + VF_ENTITY + ".json).") : (usedProv === "jsonstorage_com" ? (wasEdit ? "Actualizado en respaldo JsonStorage.com." : "Guardado en respaldo JsonStorage.com.") : (usedProv === "jsonbin" ? (wasEdit ? "Registro actualizado en JSONBin.io." : "Registro guardado en JSONBin.io.") : (usedFb ? (wasEdit ? "Actualizado en respaldo JsonStorage.net." : "Guardado en respaldo JsonStorage.net.") : (wasEdit ? "Registro actualizado en JsonStorage.net." : "${escapeJsString(c.actionMessage || 'Registro guardado en JsonStorage.net.')}"))));`);
        lines.push('        vfShowToast(okMsg, "success");');
        lines.push('        vfLoadDataGrid("", false);');
        lines.push('        if (window.parent && window.parent !== window) { try { window.parent.postMessage({ type: "vf-record-saved", entity: VF_ENTITY }, "*"); } catch (e) {} }');
        lines.push('        setTimeout(function () { vfCloseForm(); }, 550);');
        lines.push('      })');
        lines.push('      .catch(function (err) {');
        lines.push('        vfShowToast("Error al guardar: " + err.message, "error");');
        lines.push('      })');
        lines.push(`      .finally(function () { b_${id}.disabled = false; });`);
        break;
      case 'loadRecords':
        lines.push(`    vfLoadDataGrid("${escapeJsString(c.actionTarget || '')}", true);`);
        break;
      case 'customJs':
        if (c.customJs) {
          lines.push(`    ${c.customJs.split('\n').join('\n    ')}`);
        }
        break;
    }
    lines.push('  });');
  }

  lines.push('});');
  return lines.join('\n');
}

export function generateHtml5ForForm(
  doc: UiDocument,
  entry: FormEntry,
  options?: {previewMode?: boolean; mainFormId?: string},
): string {
  const previewMode = options?.previewMode ?? false;
  const mainFormId = options?.mainFormId;
  const {form, controls} = entry;
  const {libraries, assets} = doc;
  const entityName = inferEntityName(form.name);
  const isFlow = form.exportMode === 'bootstrap-flow';

  const sortedControls = [...controls].sort((a, b) => {
    if (isFlow) {
      if (Math.abs(a.top - b.top) > 18) return a.top - b.top;
      return a.left - b.left;
    }
    return a.zIndex - b.zIndex;
  });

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
  headLinks.push(
    `  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Lora:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />`,
  );
  if (libraries.tailwind) {
    headLinks.push('  <script src="https://cdn.tailwindcss.com"></script>');
  }
  if (libraries.jquery) {
    headLinks.push(
      '  <script src="https://code.jquery.com/jquery-3.7.1.min.js" crossorigin="anonymous"></script>',
    );
  }

  const bodyScripts: string[] = [];
  if (libraries.bootstrap) {
    bodyScripts.push(
      '  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" crossorigin="anonymous"></script>',
    );
  }

  const headerImgResolved = resolveAssetSrc(form.headerImage, assets, previewMode);
  const headerHtml =
    form.fullScreen && form.showHeader
      ? `    <header class="vf-header" style="min-height:${form.headerHeight}px;padding:12px 24px;display:flex;align-items:center;gap:14px;background:${form.headerBgColor};color:${form.headerTextColor};width:100%;box-sizing:border-box;flex-shrink:0;">
      ${
        headerImgResolved
          ? `<img src="${escapeHtml(headerImgResolved)}" alt="${escapeHtml(form.headerTitle || form.caption)}" style="height:${Math.max(28, form.headerHeight - 24)}px;max-width:160px;object-fit:contain;border-radius:4px;flex-shrink:0;" />`
          : ''
      }
      <div style="min-width:0;">
        <div style="font-size:18px;font-weight:700;line-height:1.2;letter-spacing:-0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(form.headerTitle || form.caption)}</div>
        ${form.headerSubtitle ? `<div style="font-size:12px;opacity:0.8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(form.headerSubtitle)}</div>` : ''}
      </div>
    </header>\n`
      : '';

  const titleBarHtml =
    !form.fullScreen && form.showTitleBar
      ? `    <div id="vf-titlebar" class="vf-titlebar" style="height:38px;padding:0 12px;display:flex;align-items:center;justify-content:space-between;background:${form.titleBarColor};color:${form.titleTextColor};user-select:none;">
      <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
        ${libraries.fontawesome ? '<i class="fa-solid fa-window-maximize" style="opacity:0.9;"></i>' : ''}
        <span>${escapeHtml(form.caption)}</span>
      </div>
      ${
        form.showWindowButtons
          ? `<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
        <button id="vf-btn-min" type="button" aria-label="Minimizar" title="Minimizar/Restaurar" style="width:20px;height:20px;border:0;border-radius:3px;background:rgba(255,255,255,0.18);color:${form.titleTextColor};cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:11px;">−</button>
      </div>`
          : ''
      }
    </div>\n`
      : '';

  const statusBarHtml = form.showStatusBar
    ? `    <div style="min-height:28px;padding:4px 12px;display:flex;align-items:center;font-size:12px;color:#475569;background:#f1f5f9;border-top:1px solid #cbd5e1;flex-shrink:0;">
      ${escapeHtml(form.statusBarText)}
    </div>\n`
    : '';

  const deferredBlockScripts: string[] = [];
  const controlsHtml = sortedControls
    .filter((c) => !(isFlow && c.type === 'Frame'))
    .map((c) =>
      renderControlHtml(
        c,
        libraries.bootstrap,
        libraries.fontawesome,
        isFlow,
        entityName,
        assets,
        previewMode,
        deferredBlockScripts,
      ),
    )
    .join('\n');
  const deferredBlockScriptsHtml = deferredBlockScripts.length
    ? `\n    <!-- Scripts de bloques HTML5 (ejecutados tras cargar los controles) -->\n${deferredBlockScripts
        .map((s) =>
          s
            .split('\n')
            .map((l) => `    ${l}`)
            .join('\n'),
        )
        .join('\n')}`
    : '';

  const viewportCss = form.fullScreen
    ? `min-height:100vh;width:100%;display:flex;flex-direction:column;padding:0;margin:0;overflow-x:hidden;`
    : `min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow-x:hidden;`;

  const windowCss = form.fullScreen
    ? `width:100%;min-height:100vh;display:flex;flex-direction:column;border:none;border-radius:0;box-shadow:none;background:${form.backColor};`
    : `width:${isFlow ? '100%' : `${form.width}px`};max-width:${isFlow ? `${form.width}px` : 'none'};border:1px solid ${form.borderColor};border-radius:${form.borderRadius}px;overflow:hidden;box-shadow:0 12px 32px rgba(15,23,42,0.14);background:${form.backColor};`;

  const formContentHtml = form.fullScreen
    ? isFlow
      ? `        <form id="vf-form-surface" onsubmit="return false;" style="flex:1;width:100%;max-width:${form.width}px;margin:0 auto;padding:24px;background:${form.backColor};box-sizing:border-box;">
${controlsHtml}
        </form>`
      : `        <div id="vf-canvas-holder" style="flex:1;width:100%;overflow:hidden;background:${form.backColor};">
          <div id="vf-canvas-scale" style="width:100%;">
            <form id="vf-form-surface" onsubmit="return false;" style="position:relative;width:${form.width}px;max-width:100%;min-height:${form.height}px;margin:0 auto;background:${form.backColor};box-sizing:border-box;">
${controlsHtml}
            </form>
          </div>
        </div>`
    : `        <form id="vf-form-surface" onsubmit="return false;" style="${
        isFlow
          ? `width:100%;max-width:${form.width}px;padding:24px;background:${form.backColor};box-sizing:border-box;`
          : `position:relative;width:${form.width}px;height:${form.height}px;background:${form.backColor};overflow:hidden;box-sizing:border-box;`
      }">
${controlsHtml}
        </form>`;

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(form.pageTitle || form.caption)}</title>
  <!-- Exportar este archivo como: ${escapeHtml(mainFormId && entry.id === mainFormId ? 'index.html' : getFormHtmlFilename(form.name))} -->
${headLinks.join('\n')}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      font-family: '${escapeHtml(form.fontFamily)}', ui-sans-serif, system-ui, sans-serif;
      background: ${form.fullScreen ? form.backColor : form.pageBackground};
      color: #0f172a;
      overflow-x: hidden;
    }
    .vf-viewport { ${viewportCss} }
    .vf-window { ${windowCss} }
    .vf-btn, .vf-link, .vf-row-edit, .vf-row-del, button, input[type="checkbox"], input[type="radio"] { touch-action: manipulation; }
    .vf-btn:hover:not(:disabled) { filter: brightness(0.95); }
    .vf-btn:active:not(:disabled) { transform: translateY(1px); }
    .vf-btn:disabled, .vf-btn[disabled] { opacity: 0.5 !important; cursor: not-allowed !important; filter: grayscale(0.35); }
    .vf-btn:disabled:active { transform: none; }${sortedControls
      .filter((c) => c.type === 'Link' && (c.hoverBackColor || c.hoverForeColor))
      .map((c) => {
        const lid = safeId(c.name, c.id);
        const sanitizeCssColor = (val: string) => val.replace(/[;{}<>]/g, '').trim();
        const decls: string[] = [];
        if (c.hoverBackColor) {
          const bg = sanitizeCssColor(c.hoverBackColor);
          if (bg) decls.push(`background-color: ${bg} !important;`);
        }
        if (c.hoverForeColor) {
          const fg = sanitizeCssColor(c.hoverForeColor);
          if (fg) decls.push(`color: ${fg} !important;`);
        }
        return decls.length ? `\n    #${lid}:hover { ${decls.join(' ')} }` : '';
      })
      .join('')}${sortedControls
      .filter(
        (c) =>
          Boolean(
            c.customCss?.trim() ||
              c.customHoverCss?.trim() ||
              c.listUlCss?.trim() ||
              c.listOlCss?.trim() ||
              c.tableHeaderCss?.trim() ||
              c.tableOddRowCss?.trim() ||
              c.tableEvenRowCss?.trim(),
          ),
      )
      .map((c) => {
        const cid = safeId(c.name, c.id);
        const normalCss = sanitizeCssDeclarations(c.customCss, true);
        const hoverCss = sanitizeCssDeclarations(c.customHoverCss, true);
        const rules: string[] = [];
        if (normalCss) {
          rules.push(`\n    [data-vf-id="${cid}"] > :first-child { ${normalCss} }`);
        }
        if (hoverCss) {
          rules.push(`\n    [data-vf-id="${cid}"]:hover > :first-child { ${hoverCss} }`);
        }
        if (c.type === 'ListBox') {
          const ulCss = sanitizeCssDeclarations(c.listUlCss, true);
          const olCss = sanitizeCssDeclarations(c.listOlCss, true);
          if (ulCss) {
            rules.push(`\n    [data-vf-id="${cid}"] ul { ${ulCss} }`);
          }
          if (olCss) {
            rules.push(`\n    [data-vf-id="${cid}"] ol { ${olCss} }`);
          }
        }
        if (c.type === 'SimpleTable') {
          const thCss = sanitizeCssDeclarations(c.tableHeaderCss, true);
          const oddCss = sanitizeCssDeclarations(c.tableOddRowCss, true);
          const evenCss = sanitizeCssDeclarations(c.tableEvenRowCss, true);
          if (thCss) {
            rules.push(`\n    [data-vf-id="${cid}"] th { ${thCss} }`);
          }
          if (oddCss) {
            rules.push(`\n    [data-vf-id="${cid}"] tbody tr:nth-child(odd) > td { ${oddCss} }`);
          }
          if (evenCss) {
            rules.push(`\n    [data-vf-id="${cid}"] tbody tr:nth-child(even) > td { ${evenCss} }`);
          }
        }
        return rules.join('');
      })
      .join('')}
    .vf-table-wrap tbody tr:nth-child(odd) { background-color: #ffffff; }
    .vf-table-wrap tbody tr:nth-child(even) { background-color: #f8fafc; }
    .vf-table-wrap tbody tr:hover { background-color: #eff6ff !important; transition: background-color 0.12s ease; }
    .vf-table-wrap tbody tr:hover td { background-color: #eff6ff !important; }
    .vf-row-edit { border: 1px solid #bfdbfe; background: #eff6ff; color: #1d4ed8; cursor: pointer; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px; margin-right: 4px; }
    .vf-row-edit:hover { background: #dbeafe; }
    .vf-row-del { border: 1px solid #fecaca; background: #fef2f2; color: #b91c1c; cursor: pointer; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px; }
    .vf-row-del:hover { background: #fee2e2; }
    .vf-html-block img { max-width: 100%; height: auto; }
    .vf-html-block table { max-width: 100%; border-collapse: collapse; }
    .vf-html-block > :first-child { margin-top: 0; }
    .vf-html-block > :last-child { margin-bottom: 0; }
    @media (max-width: 640px) {
      html, body { background: ${form.backColor} !important; }
      .vf-viewport {
        padding: 0 !important;
        align-items: stretch !important;
        justify-content: flex-start !important;
        flex-direction: column !important;
      }
      #vf-scale-wrap {
        display: block !important;
        width: 100% !important;
        min-height: 100vh !important;
        height: auto !important;
        flex: 1 !important;
      }
      .vf-window {
        width: 100% !important;
        max-width: 100% !important;
        min-height: 100vh !important;
        display: flex !important;
        flex-direction: column !important;
        border: none !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        transform: none !important;
      }
      #vf-btn-min { display: none !important; }
      #vf-form-surface { flex: 1 0 auto !important; }
    }
    #vf-toast {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 10000;
      padding: 12px 18px;
      border-radius: 8px;
      color: #ffffff;
      font-size: 13px;
      font-weight: 500;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25);
      opacity: 0;
      transform: translateY(12px);
      pointer-events: none;
      transition: opacity 0.18s ease, transform 0.18s ease;
    }
  </style>
</head>
<body>
  <main class="vf-viewport">
    <div id="vf-scale-wrap" style="width:100%;display:flex;justify-content:${form.fullScreen ? 'stretch' : 'center'};flex:${form.fullScreen ? '1' : '0'};">
      <section id="vf-window" class="vf-window" aria-label="${escapeHtml(form.caption)}">
${headerHtml}${titleBarHtml}${formContentHtml}
${statusBarHtml}      </section>
    </div>${deferredBlockScriptsHtml}
  </main>
  <div id="vf-toast" role="status" aria-live="polite"></div>

${bodyScripts.join('\n')}
  <script>
${buildRuntimeScript(doc, entry, previewMode, mainFormId)
  .split('\n')
  .map((l) => `    ${l}`)
  .join('\n')}
  </script>
</body>
</html>
`;
}

export function generateHtml5(doc: UiDocument, formId?: string, previewMode = false): string {
  const entry =
    doc.forms.find((f) => f.id === (formId || doc.activeFormId)) || doc.forms[0];
  return generateHtml5ForForm(doc, entry, {previewMode});
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  downloadBlob(filename, new Blob([content], {type: mimeType}));
}
