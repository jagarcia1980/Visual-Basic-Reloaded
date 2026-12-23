import React, {useEffect, useRef, useState} from 'react';
import {SIMPLE_TABLE_PRESETS, VARIANT_COLORS, normalizeHexColor} from '../data/controlsCatalog';
import {ControlItem} from '../types/ui';
import {resolveAssetSrc} from '../utils/htmlExporter';

interface ControlRendererProps {
  control: ControlItem;
  assets: Record<string, string>;
  isEditingText: boolean;
  onCommitText: (newText: string) => void;
  onCancelEdit: () => void;
}

const INLINE_EDITABLE_TYPES = new Set([
  'Label',
  'CommandButton',
  'Link',
  'CheckBox',
  'RadioButton',
  'Toggle',
  'Frame',
  'Alert',
  'Badge',
]);

export function canInlineEdit(type: ControlItem['type']): boolean {
  return INLINE_EDITABLE_TYPES.has(type);
}

function getShadow(shadow: ControlItem['shadow']): string {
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

export const ControlRenderer: React.FC<ControlRendererProps> = ({
  control,
  assets,
  isEditingText,
  onCommitText,
  onCancelEdit,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [linkHovered, setLinkHovered] = useState(false);

  useEffect(() => {
    if (isEditingText && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditingText]);

  const v = VARIANT_COLORS[control.variant] || VARIANT_COLORS.primary;
  const shadow = getShadow(control.shadow);
  const fontStyle: React.CSSProperties = {
    fontFamily: `'${control.fontFamily}', sans-serif`,
    fontSize: `${control.fontSize}px`,
    fontWeight: Number(control.fontWeight),
    textAlign: control.textAlign,
  };

  if (isEditingText) {
    return (
      <div className="w-full h-full flex items-center bg-white border-2 border-blue-600 rounded px-1.5 shadow-sm">
        <input
          ref={inputRef}
          type="text"
          defaultValue={control.text}
          className="w-full h-full text-xs text-slate-900 bg-transparent outline-none"
          style={fontStyle}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              onCommitText((e.target as HTMLInputElement).value);
            } else if (e.key === 'Escape') {
              onCancelEdit();
            }
          }}
          onBlur={(e) => onCommitText(e.target.value)}
        />
      </div>
    );
  }

  const iconEl = control.iconClass ? (
    <i className={control.iconClass} aria-hidden="true" />
  ) : null;

  switch (control.type) {
    case 'Label':
      return (
        <div
          className="w-full h-full flex items-center px-0.5 overflow-hidden select-none"
          style={{
            ...fontStyle,
            justifyContent:
              control.textAlign === 'center'
                ? 'center'
                : control.textAlign === 'right'
                  ? 'flex-end'
                  : 'flex-start',
            color: control.foreColor,
            backgroundColor: control.backColor,
            border: `${control.borderWidth}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <span className="truncate w-full">{control.text}</span>
        </div>
      );

    case 'TextBox':
    case 'PhoneInput':
    case 'EmailInput':
    case 'AccountInput':
    case 'AgeInput': {
      const hasLeadIcon =
        control.iconClass &&
        (control.type === 'PhoneInput' ||
          control.type === 'EmailInput' ||
          control.type === 'AccountInput');
      return (
        <div
          className="w-full h-full flex items-center gap-2 overflow-hidden select-none"
          style={{
            ...fontStyle,
            paddingLeft: hasLeadIcon ? '10px' : '12px',
            paddingRight: '12px',
            backgroundColor: control.backColor || '#ffffff',
            color: control.text ? control.foreColor : '#94a3b8',
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          {hasLeadIcon && (
            <i className={`${control.iconClass} text-slate-400 text-[12px] shrink-0`} aria-hidden="true" />
          )}
          <span className="truncate w-full">
            {control.inputType === 'password' && control.text
              ? '•'.repeat(control.text.length)
              : control.text || control.placeholder || ''}
          </span>
        </div>
      );
    }

    case 'TextArea':
      return (
        <div
          className="w-full h-full p-2.5 overflow-hidden select-none"
          style={{
            ...fontStyle,
            backgroundColor: control.backColor || '#ffffff',
            color: control.text ? control.foreColor : '#94a3b8',
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <span className="whitespace-pre-wrap break-words leading-snug">
            {control.text || control.placeholder || ''}
          </span>
        </div>
      );

    case 'CommandButton': {
      const justify =
        control.textAlign === 'left'
          ? 'flex-start'
          : control.textAlign === 'right'
            ? 'flex-end'
            : 'center';
      const resolvedBg = resolveAssetSrc(control.bgImage, assets, true);
      const hasBgImage = Boolean(resolvedBg);
      return (
        <div
          className="w-full h-full flex items-center gap-2 px-3 select-none overflow-hidden"
          style={{
            ...fontStyle,
            justifyContent: justify,
            backgroundColor: control.backColor,
            backgroundImage: hasBgImage ? `url('${resolvedBg}')` : undefined,
            backgroundSize: hasBgImage ? 'cover' : undefined,
            backgroundPosition: hasBgImage ? 'center' : undefined,
            backgroundRepeat: hasBgImage ? 'no-repeat' : undefined,
            color: control.foreColor,
            border: `${control.borderWidth}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
            opacity: control.enabled ? 1 : 0.55,
            filter: control.enabled ? undefined : 'grayscale(0.35)',
          }}
        >
          {hasBgImage ? (
            control.text ? (
              <span className="truncate" style={{textShadow: '0 1px 3px rgba(0,0,0,0.45)'}}>
                {control.text}
              </span>
            ) : null
          ) : (
            <>
              {iconEl}
              <span className="truncate">{control.text}</span>
            </>
          )}
        </div>
      );
    }

    case 'Link': {
      const hasHoverBg = Boolean(control.hoverBackColor);
      const hasHoverFg = Boolean(control.hoverForeColor);
      return (
        <div
          onMouseEnter={() => setLinkHovered(true)}
          onMouseLeave={() => setLinkHovered(false)}
          className="w-full h-full flex items-center gap-1.5 px-1 select-none overflow-hidden transition-colors duration-150"
          style={{
            ...fontStyle,
            justifyContent:
              control.textAlign === 'center'
                ? 'center'
                : control.textAlign === 'right'
                  ? 'flex-end'
                  : 'flex-start',
            backgroundColor: linkHovered && hasHoverBg ? control.hoverBackColor : control.backColor,
            color: linkHovered && hasHoverFg ? control.hoverForeColor : control.foreColor,
            border: `${control.borderWidth}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
            textDecoration: control.underline === false ? 'none' : 'underline',
            textUnderlineOffset: '3px',
          }}
        >
          {iconEl}
          <span className="truncate">{control.text}</span>
        </div>
      );
    }

    case 'Image': {
      const resolvedSrc = resolveAssetSrc(control.src, assets, true);
      return resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={control.alt || control.text}
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-cover select-none"
          style={{
            border: `${control.borderWidth}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-1.5 select-none text-slate-500"
          style={{
            backgroundColor: control.backColor || '#e2e8f0',
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <i className="fa-regular fa-image text-lg" aria-hidden="true" />
          <span className="text-[11px] font-medium truncate max-w-[90%]">
            {control.alt || control.text || 'Imagen'}
          </span>
        </div>
      );
    }

    case 'Icon':
      return (
        <div
          className="w-full h-full flex items-center justify-center select-none"
          style={{
            backgroundColor: control.backColor,
            color: control.foreColor,
            border: `${control.borderWidth}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
            fontSize: `${control.fontSize}px`,
          }}
        >
          {iconEl || <i className="fa-solid fa-star" aria-hidden="true" />}
        </div>
      );

    case 'Anchor':
      return (
        <div
          className="w-full h-full flex items-center gap-1.5 select-none overflow-hidden"
          title={`Marcador HTML: #${control.name} (invisible en la web publicada)`}
        >
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-teal-50 border border-dashed border-teal-500 text-teal-800 shadow-xs max-w-full shrink-0">
            <i className="fa-solid fa-bookmark text-[10px] text-teal-600 shrink-0" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold truncate">
              #{control.name}
            </span>
            {control.text && (
              <span className="text-[10px] text-teal-700/80 truncate border-l border-teal-300 pl-1.5">
                {control.text}
              </span>
            )}
          </div>
          <div className="flex-1 h-0 border-t-2 border-dashed border-teal-400/80 min-w-[12px]" />
        </div>
      );

    case 'CheckBox':
      return (
        <div
          className="w-full h-full flex items-center gap-2 select-none overflow-hidden"
          style={{...fontStyle, color: control.foreColor}}
        >
          <span
            className="w-4 h-4 shrink-0 rounded-[3px] flex items-center justify-center border"
            style={{
              backgroundColor: control.checked ? '#1d4ed8' : '#ffffff',
              borderColor: control.checked ? '#1d4ed8' : '#94a3b8',
            }}
          >
            {control.checked && <i className="fa-solid fa-check text-white text-[9px]" />}
          </span>
          <span className="truncate">{control.text}</span>
        </div>
      );

    case 'RadioButton':
      return (
        <div
          className="w-full h-full flex items-center gap-2 select-none overflow-hidden"
          style={{...fontStyle, color: control.foreColor}}
        >
          <span
            className="w-4 h-4 shrink-0 rounded-full flex items-center justify-center border bg-white"
            style={{borderColor: control.checked ? '#1d4ed8' : '#94a3b8'}}
          >
            {control.checked && <span className="w-2 h-2 rounded-full bg-blue-700" />}
          </span>
          <span className="truncate">{control.text}</span>
        </div>
      );

    case 'ComboBox':
      return (
        <div
          className="w-full h-full flex items-center justify-between px-3 select-none overflow-hidden"
          style={{
            ...fontStyle,
            backgroundColor: control.backColor || '#ffffff',
            color: control.foreColor,
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <span className="truncate">{control.text || control.items?.[0] || 'Seleccionar'}</span>
          <i className="fa-solid fa-chevron-down text-[10px] text-slate-500 shrink-0 ml-2" />
        </div>
      );

    case 'ListBox': {
      const listItems = control.items || ['Elemento 1', 'Elemento 2'];
      if (control.listKind === 'ul' || control.listKind === 'ol') {
        const ListTag = control.listKind;
        return (
          <div
            className="w-full h-full overflow-auto select-none p-2"
            style={{
              ...fontStyle,
              backgroundColor: control.backColor || '#ffffff',
              color: control.foreColor,
              border: `${control.borderWidth}px solid ${control.borderColor}`,
              borderRadius: `${control.borderRadius}px`,
              boxShadow: shadow,
            }}
          >
            <ListTag
              className="m-0 pl-5"
              style={{listStyleType: control.listKind === 'ul' ? 'disc' : 'decimal'}}
            >
              {listItems.map((it, idx) => (
                <li key={`${it}-${idx}`} className="py-0.5">
                  {it}
                </li>
              ))}
            </ListTag>
          </div>
        );
      }
      return (
        <div
          className="w-full h-full overflow-hidden select-none p-1"
          style={{
            ...fontStyle,
            backgroundColor: control.backColor || '#ffffff',
            color: control.foreColor,
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          {listItems.map((it, idx) => (
            <div
              key={`${it}-${idx}`}
              className={`px-2 py-1 rounded-[3px] truncate ${
                it === control.text ? 'bg-blue-700 text-white' : 'text-slate-700'
              }`}
            >
              {it}
            </div>
          ))}
        </div>
      );
    }

    case 'DateInput':
      return (
        <div
          className="w-full h-full flex items-center justify-between px-2.5 select-none overflow-hidden"
          style={{
            ...fontStyle,
            backgroundColor: control.backColor || '#ffffff',
            color: control.foreColor,
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <span className="tabular-nums truncate">{control.text || 'aaaa-mm-dd'}</span>
          <i className="fa-regular fa-calendar text-slate-500 text-xs shrink-0 ml-2" />
        </div>
      );

    case 'TimePicker': {
      const step = control.step === 10 || control.step === 30 ? control.step : 15;
      return (
        <div
          className="w-full h-full flex items-center justify-between px-2.5 select-none overflow-hidden"
          style={{
            ...fontStyle,
            backgroundColor: control.backColor || '#ffffff',
            color: control.foreColor,
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
          title={`Intervalo: ${step} min (24h)`}
        >
          <span className="tabular-nums truncate">{control.text || '09:00'}</span>
          <span className="flex items-center gap-1.5 shrink-0 ml-2 text-slate-500">
            <span className="text-[10px] font-mono opacity-75">{step}m</span>
            <i className="fa-regular fa-clock text-xs" />
          </span>
        </div>
      );
    }

    case 'ColorPicker': {
      const hex = normalizeHexColor(control.text, '#1d4ed8');
      return (
        <div
          className="w-full h-full flex items-center gap-2 px-2 select-none overflow-hidden"
          style={{
            ...fontStyle,
            backgroundColor: control.backColor || '#ffffff',
            color: control.foreColor,
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <span
            className="w-6 h-6 rounded border border-slate-300 shrink-0"
            style={{backgroundColor: hex}}
          />
          <span className="font-mono text-xs uppercase truncate">{hex}</span>
        </div>
      );
    }

    case 'Range': {
      const min = control.min ?? 0;
      const max = control.max ?? 100;
      const val = Math.max(min, Math.min(max, control.value ?? 50));
      const pct = max > min ? ((val - min) / (max - min)) * 100 : 50;
      return (
        <div className="w-full h-full flex items-center gap-2.5 select-none">
          <div className="flex-1 h-1.5 bg-slate-200 rounded-full relative">
            <div
              className="h-full rounded-full"
              style={{width: `${pct}%`, backgroundColor: control.foreColor || '#1d4ed8'}}
            />
            <div
              className="w-3.5 h-3.5 rounded-full border-2 border-white shadow absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
              style={{left: `${pct}%`, backgroundColor: control.foreColor || '#1d4ed8'}}
            />
          </div>
          <span className="text-xs font-semibold tabular-nums text-slate-700 min-w-[24px] text-right">
            {val}
          </span>
        </div>
      );
    }

    case 'Toggle':
      return (
        <div
          className="w-full h-full flex items-center gap-2.5 select-none overflow-hidden"
          style={{...fontStyle, color: control.foreColor}}
        >
          <div
            className="w-9 h-5 rounded-full shrink-0 p-0.5 flex items-center transition-colors"
            style={{
              backgroundColor: control.checked ? '#1d4ed8' : '#cbd5e1',
              justifyContent: control.checked ? 'flex-end' : 'flex-start',
            }}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
          </div>
          <span className="truncate">{control.text}</span>
        </div>
      );

    case 'Frame':
      return (
        <fieldset
          className="w-full h-full m-0 p-2 select-none"
          style={{
            backgroundColor: control.backColor,
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <legend
            className="px-1.5 ml-1"
            style={{
              ...fontStyle,
              color: control.foreColor,
              backgroundColor: control.backColor,
              float: 'none',
              width: 'auto',
            }}
          >
            {control.text}
          </legend>
        </fieldset>
      );

    case 'Card':
      return (
        <div
          className="w-full h-full p-4 flex flex-col justify-between select-none overflow-hidden"
          style={{
            backgroundColor: control.backColor,
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-slate-500 font-medium truncate"
              style={{fontFamily: `'${control.fontFamily}', sans-serif`, fontSize: `${control.fontSize}px`}}
            >
              {control.text}
            </span>
            {iconEl && (
              <span
                className="w-7 h-7 rounded-md shrink-0 flex items-center justify-center text-xs"
                style={{backgroundColor: v.softBg, color: v.softText}}
              >
                {iconEl}
              </span>
            )}
          </div>
          <div
            className="text-2xl font-bold tracking-tight tabular-nums truncate"
            style={{color: control.foreColor}}
          >
            {control.subText || ''}
          </div>
        </div>
      );

    case 'Product': {
      const resolvedSrc = resolveAssetSrc(control.src, assets, true);
      const specs = control.items ?? [
        'Pantalla 14" OLED',
        'Procesador Intel i7 de 12ª Gen',
        '16GB RAM / 512GB SSD',
      ];
      return (
        <div
          className="w-full h-full flex flex-col select-none overflow-hidden"
          style={{
            fontFamily: `'${control.fontFamily}', sans-serif`,
            backgroundColor: control.backColor || '#ffffff',
            color: control.foreColor || '#0f172a',
            border: `${control.borderWidth || 1}px solid ${control.borderColor || '#dee2e6'}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          {resolvedSrc ? (
            <img
              id={control.productImageId || 'prod_img'}
              src={resolvedSrc}
              alt={control.alt || control.text}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full object-cover bg-slate-100 block"
              style={{
                flex: '1 1 0%',
                minHeight: '100px',
                maxHeight: '55%',
                width: '100%',
              }}
            />
          ) : (
            <div
              className="w-full flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400"
              style={{flex: '1 1 0%', minHeight: '100px', maxHeight: '55%'}}
            >
              <i className="fa-regular fa-image text-2xl" aria-hidden="true" />
              <span className="text-[11px]">Sin imagen</span>
            </div>
          )}
          <div className="p-4 flex-1 min-h-0 overflow-hidden">
            <h5
              className="m-0 mb-1.5 font-semibold leading-tight truncate"
              style={{fontSize: '18px', color: control.foreColor || '#0f172a'}}
            >
              {control.text}
            </h5>
            {control.subText && (
              <h6 className="m-0 mb-2 text-[14px] font-medium text-slate-500 truncate">
                {control.subText}
              </h6>
            )}
            <p className="m-0 text-[13.5px] leading-snug text-slate-700 line-clamp-3">
              {control.productDescription ??
                'Ideal para profesionales, rendimiento excepcional y diseño ultra-ligero para máxima portabilidad.'}
            </p>
          </div>
          {specs.length > 0 && (
            <ul className="list-none m-0 p-0 border-t border-slate-200 divide-y divide-slate-200 shrink-0">
              {specs.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="px-4 py-2 text-[13.5px] text-slate-800 truncate"
                >
                  {item}
                </li>
              ))}
            </ul>
          )}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center flex-wrap gap-2 shrink-0">
            <span className="inline-flex items-center justify-center px-3 py-1.5 text-[14px] font-normal text-[#0d6efd] border border-[#0d6efd] rounded bg-transparent whitespace-nowrap">
              {control.productPrimaryBtn ?? 'Añadir al Carrito'}
            </span>
            <span className="inline-flex items-center justify-center px-2.5 py-1 text-[12.5px] font-normal text-black bg-[#0dcaf0] rounded whitespace-nowrap">
              {control.productDetailsBtn ?? 'Ver Detalles'}
            </span>
          </div>
        </div>
      );
    }

    case 'Alert':
      return (
        <div
          className="w-full h-full flex items-center gap-2.5 px-3.5 select-none overflow-hidden"
          style={{
            ...fontStyle,
            backgroundColor: v.softBg,
            color: v.softText,
            border: `${control.borderWidth || 1}px solid ${v.softBorder}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          {iconEl}
          <span className="truncate">{control.text}</span>
        </div>
      );

    case 'Badge':
      return (
        <div
          className="w-full h-full flex items-center justify-center px-2 select-none overflow-hidden"
          style={{
            ...fontStyle,
            backgroundColor: v.bg,
            color: v.text,
            borderRadius: `${control.borderRadius}px`,
          }}
        >
          <span className="truncate">{control.text}</span>
        </div>
      );

    case 'ProgressBar': {
      const min = control.min ?? 0;
      const max = control.max ?? 100;
      const val = Math.max(min, Math.min(max, control.value ?? 50));
      const pct = max > min ? Math.round(((val - min) / (max - min)) * 100) : 0;
      return (
        <div
          className="w-full h-full overflow-hidden select-none relative"
          style={{
            backgroundColor: control.backColor || '#e2e8f0',
            borderRadius: `${control.borderRadius}px`,
          }}
        >
          <div
            className="h-full flex items-center justify-center text-[11px] font-semibold whitespace-nowrap overflow-hidden"
            style={{
              width: `${pct}%`,
              backgroundColor: v.bg,
              color: v.text,
            }}
          >
            {control.text || `${pct}%`}
          </div>
        </div>
      );
    }

    case 'Table': {
      const cols = control.columns && control.columns.length > 0 ? control.columns : ['(auto desde JSON)'];
      const rows = control.rows || [];
      const showActionsCol = Boolean(control.dataEntity) || Boolean(control.editFormTarget);
      const showDel = Boolean(control.showRowActions);
      return (
        <div
          className="w-full h-full overflow-hidden select-none flex flex-col"
          style={{
            backgroundColor: control.backColor || '#ffffff',
            border: `${control.borderWidth || 1}px solid ${control.borderColor}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          {control.dataEntity && (
            <div className="px-2.5 py-1 bg-blue-50 border-b border-blue-200 text-[10px] font-mono text-blue-800 flex items-center justify-between shrink-0">
              <span>JsonStorage · {control.dataEntity}</span>
              <span>{control.dataRefreshOnLoad ? 'Auto' : 'Manual'}</span>
            </div>
          )}
          <div className="flex-1 overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  {showActionsCol && (
                    <th className="px-2.5 py-2 text-[11px] font-semibold text-slate-600 text-left whitespace-nowrap">
                      Acciones
                    </th>
                  )}
                  {cols.map((col, i) => (
                    <th
                      key={`${col}-${i}`}
                      className="px-2.5 py-2 text-[11px] font-semibold text-slate-600 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((row, ri) => (
                    <tr
                      key={ri}
                      className={`border-b border-slate-200 last:border-b-0 transition-colors hover:bg-blue-50/70 ${
                        ri % 2 === 1 ? 'bg-slate-50/90' : 'bg-white'
                      }`}
                    >
                      {showActionsCol && (
                        <td className="px-2.5 py-1.5 text-left whitespace-nowrap space-x-1.5 align-middle">
                          <span className="inline-block px-1.5 py-0.5 text-[10px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded">
                            Editar
                          </span>
                          {showDel && (
                            <span className="inline-block px-1.5 py-0.5 text-[10px] font-medium text-red-700 bg-red-50 border border-red-200 rounded">
                              Eliminar
                            </span>
                          )}
                        </td>
                      )}
                      {cols.map((_, ci) => {
                        const rawVal = row[ci] ?? '';
                        const strVal = String(rawVal).trim();
                        const lowerVal = strVal.toLowerCase();
                        const isBoolLike =
                          lowerVal === 'true' || lowerVal === 'false' || lowerVal === 'sí' || lowerVal === 'si' || lowerVal === 'no';
                        const isImg =
                          Boolean(strVal) &&
                          !/^\s*(javascript|vbscript|data):/i.test(strVal) &&
                          /\.(jpe?g|png|webp|gif|svg|bmp|avif)(?:[?#].*)?$/i.test(strVal);
                        return (
                          <td
                            key={ci}
                            className={`px-2.5 py-1.5 text-[12px] text-slate-800 tabular-nums whitespace-nowrap align-middle ${
                              isBoolLike ? 'text-center' : ''
                            }`}
                          >
                            {isBoolLike ? (
                              <input
                                type="checkbox"
                                readOnly
                                checked={lowerVal === 'true' || lowerVal === 'sí' || lowerVal === 'si'}
                                className="w-4 h-4 accent-blue-700 pointer-events-none align-middle"
                              />
                            ) : isImg ? (
                              <img
                                src={strVal}
                                alt=""
                                style={{height: '150px', width: 'auto', maxWidth: 'none'}}
                                className="object-contain rounded block"
                              />
                            ) : (
                              rawVal
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                ) : control.dataEntity ? (
                  <tr>
                    <td
                      colSpan={cols.length + (showActionsCol ? 1 : 0)}
                      className="px-3 py-6 text-center text-[11px] text-slate-400"
                    >
                      Los registros de «{control.dataEntity}» se cargarán en la vista previa y HTML5.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    case 'SimpleTable': {
      const preset = SIMPLE_TABLE_PRESETS[control.tableStyle || 'classic'] || SIMPLE_TABLE_PRESETS.classic;
      const cols = control.columns && control.columns.length > 0 ? control.columns : ['Columna 1', 'Columna 2'];
      const rows = control.rows || [];
      return (
        <div
          className="w-full h-full overflow-auto select-none"
          style={{
            backgroundColor: control.backColor || '#ffffff',
            border:
              preset.outerBorder === 'transparent'
                ? 'none'
                : `${control.borderWidth || 1}px solid ${preset.outerBorder}`,
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <table
            className="border-collapse text-left"
            style={{
              width: 'max-content',
              minWidth: '100%',
              tableLayout: 'auto',
              fontFamily: `'${control.fontFamily}', sans-serif`,
              fontSize: `${control.fontSize}px`,
            }}
          >
            <thead>
              <tr>
                {cols.map((col, i) => (
                  <th
                    key={`${col}-${i}`}
                    style={{
                      backgroundColor: preset.headerBg,
                      color: preset.headerText,
                      border: `1px solid ${preset.border}`,
                      padding: '7px 12px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => {
                const isEven = (ri + 1) % 2 === 0;
                return (
                  <tr key={ri}>
                    {cols.map((_, ci) => (
                      <td
                        key={ci}
                        style={{
                          backgroundColor: isEven ? preset.evenBg : preset.oddBg,
                          color: preset.cellText,
                          border: `1px solid ${preset.border}`,
                          padding: '6px 12px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {row[ci] ?? ''}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    case 'Divider':
      return (
        <div className="w-full h-full flex items-center select-none">
          <div
            className="w-full"
            style={{borderTop: `${control.borderWidth || 1}px solid ${control.borderColor}`}}
          />
        </div>
      );

    case 'HtmlBlock': {
      const content = (control.htmlContent || '').trim();
      if (!content) {
        return (
          <div className="w-full h-full flex items-center justify-center border border-dashed border-slate-300/90 bg-slate-50/40 text-[11px] text-slate-400 select-none text-center px-2">
            Bloque HTML5 · doble clic para editar
          </div>
        );
      }
      const safeCanvasHtml = content
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<script\b[^>]*>/gi, '');
      const docHtml = `<!doctype html><html lang="es"><head><meta charset="UTF-8" /><link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous" /><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer" /><script src="https://cdn.tailwindcss.com"></script><style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0;padding:0;width:100%;height:100%;background:transparent;color:#0f172a;font-family:'${control.fontFamily || 'DM Sans'}',ui-sans-serif,system-ui,sans-serif;overflow:hidden}:where(img){max-width:100%;height:auto}:where(table){max-width:100%;border-collapse:collapse}:where(th,td){border:1px solid #cbd5e1;padding:4px 8px}:where(a){color:#1d4ed8}</style></head><body>${safeCanvasHtml}</body></html>`;
      return (
        <div
          className="w-full h-full overflow-hidden select-none relative"
          style={{
            backgroundColor: control.backColor || 'transparent',
            border:
              control.borderWidth > 0
                ? `${control.borderWidth}px solid ${control.borderColor}`
                : 'none',
            borderRadius: `${control.borderRadius}px`,
            boxShadow: shadow,
          }}
        >
          <iframe
            title={control.name}
            srcDoc={docHtml}
            sandbox="allow-scripts"
            className="w-full h-full border-0 block pointer-events-none bg-transparent"
          />
        </div>
      );
    }
  }
};
