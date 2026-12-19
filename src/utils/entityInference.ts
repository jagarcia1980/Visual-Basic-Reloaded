import {ControlItem, FieldDataType, FormEntry, StorageCollectionRef} from '../types/ui';

export const DEFAULT_JSONSTORAGE_API_KEY = 'eff719f5-bb97-44dc-91ae-3b233eb864eb';
export const JSONSTORAGE_BASE_URL = 'https://api.jsonstorage.net/v1/json';

export const INPUT_CONTROL_TYPES = new Set([
  'TextBox',
  'PhoneInput',
  'AccountInput',
  'EmailInput',
  'AgeInput',
  'TextArea',
  'CheckBox',
  'RadioButton',
  'Toggle',
  'ComboBox',
  'ListBox',
  'DateInput',
  'Range',
]);

/**
 * Derives the storage entity name from the form name by stripping the first 3 characters.
 * Example: "frmClientes" -> "Clientes"
 */
export function inferEntityName(formName: string): string {
  const cleaned = (formName || '').trim();
  if (cleaned.length > 3) {
    return cleaned.slice(3);
  }
  return cleaned || 'Datos';
}

/**
 * Derives the JSON field name from a control name by stripping the first 3 characters.
 * Example: "txtNombre" -> "Nombre", "chkEsCliente" -> "EsCliente"
 */
export function inferFieldName(controlName: string): string {
  const cleaned = (controlName || '').trim();
  if (cleaned.length > 3) {
    return cleaned.slice(3);
  }
  return cleaned || 'Campo';
}

/**
 * Derives the field data type from the 3-letter VB6-style prefix (or falls back to control type).
 */
export function inferFieldType(control: Pick<ControlItem, 'name' | 'type'>): FieldDataType {
  const prefix = (control.name || '').slice(0, 3).toLowerCase();
  switch (prefix) {
    case 'chk':
    case 'tgl':
    case 'opt':
      return 'booleano';
    case 'num':
    case 'eda':
    case 'rng':
      return 'numero';
    case 'dat':
    case 'fec':
      return 'fecha';
    case 'tel':
      return 'telefono';
    case 'ema':
    case 'eml':
      return 'email';
    case 'iba':
    case 'ccc':
    case 'cue':
      return 'cuenta';
    case 'txt':
    case 'txa':
    case 'cbo':
    case 'lst':
      return 'texto';
  }

  switch (control.type) {
    case 'CheckBox':
    case 'RadioButton':
    case 'Toggle':
      return 'booleano';
    case 'AgeInput':
    case 'Range':
      return 'numero';
    case 'DateInput':
      return 'fecha';
    case 'PhoneInput':
      return 'telefono';
    case 'EmailInput':
      return 'email';
    case 'AccountInput':
      return 'cuenta';
    default:
      return 'texto';
  }
}

export interface InferredFieldSchema {
  controlId: string;
  controlName: string;
  fieldName: string;
  fieldType: FieldDataType;
  controlType: ControlItem['type'];
}

export function getFormSchema(entry: FormEntry): InferredFieldSchema[] {
  return entry.controls
    .filter((c) => INPUT_CONTROL_TYPES.has(c.type))
    .map((c) => ({
      controlId: c.id,
      controlName: c.name,
      fieldName: inferFieldName(c.name),
      fieldType: inferFieldType(c),
      controlType: c.type,
    }));
}

/** Format helpers (used inside Designer & replicated inside exported HTML5) */
export function formatPhoneValue(raw: string): string {
  const hasPlus = raw.trim().startsWith('+');
  const digits = raw.replace(/\D/g, '').slice(0, hasPlus ? 11 : 9);
  if (hasPlus) {
    const cc = digits.slice(0, 2);
    const p1 = digits.slice(2, 5);
    const p2 = digits.slice(5, 8);
    const p3 = digits.slice(8, 11);
    return ['+' + cc, p1, p2, p3].filter(Boolean).join(' ').trim();
  }
  const p1 = digits.slice(0, 3);
  const p2 = digits.slice(3, 6);
  const p3 = digits.slice(6, 9);
  return [p1, p2, p3].filter(Boolean).join(' ').trim();
}

export function formatAccountValue(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
  return clean.replace(/(.{4})/g, '$1 ').trim();
}

export function formatAgeValue(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const num = Math.min(120, Math.max(0, parseInt(digits, 10)));
  return String(num);
}

/** JsonStorage REST client for IDE testing & inspection */
export async function fetchCollectionRecords(
  collection: StorageCollectionRef,
  apiKey: string,
): Promise<{ok: true; records: Array<Record<string, unknown>>} | {ok: false; error: string}> {
  if (!collection?.uri) {
    return {ok: false, error: 'Aún no hay ningún blob creado para esta entidad.'};
  }
  try {
    const sep = collection.uri.includes('?') ? '&' : '?';
    const res = await fetch(`${collection.uri}${sep}apiKey=${encodeURIComponent(apiKey)}`);
    if (!res.ok) {
      return {ok: false, error: `Error HTTP ${res.status} al leer de JsonStorage.`};
    }
    const payload = await res.json();
    const records = Array.isArray(payload?.records)
      ? payload.records
      : Array.isArray(payload)
        ? payload
        : payload?.data
          ? [payload.data]
          : [];
    return {ok: true, records};
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'No se pudo conectar con JsonStorage.',
    };
  }
}

export async function createOrReplaceCollection(
  entity: string,
  records: Array<Record<string, unknown>>,
  apiKey: string,
  existing?: StorageCollectionRef,
): Promise<{ok: true; ref: StorageCollectionRef} | {ok: false; error: string}> {
  const body = JSON.stringify({
    entity,
    updatedAt: new Date().toISOString(),
    records,
  });

  try {
    if (existing?.uri) {
      const sep = existing.uri.includes('?') ? '&' : '?';
      const res = await fetch(`${existing.uri}${sep}apiKey=${encodeURIComponent(apiKey)}`, {
        method: 'PUT',
        headers: {'Content-Type': 'application/json', 'x-api-key': apiKey},
        body,
      });
      if (!res.ok) {
        return {ok: false, error: `Error HTTP ${res.status} al actualizar en JsonStorage.`};
      }
      return {
        ok: true,
        ref: {...existing, updatedAt: new Date().toISOString()},
      };
    }

    const res = await fetch(`${JSONSTORAGE_BASE_URL}?apiKey=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'x-api-key': apiKey},
      body,
    });
    if (!res.ok) {
      return {ok: false, error: `Error HTTP ${res.status} al crear en JsonStorage.`};
    }
    const data = (await res.json()) as {uri?: string; updatedAt?: string};
    if (!data?.uri) {
      return {ok: false, error: 'JsonStorage no devolvió una URI válida.'};
    }
    const parts = data.uri.split('/').filter(Boolean);
    return {
      ok: true,
      ref: {
        uri: data.uri,
        userId: parts.length >= 2 ? parts[parts.length - 2] : undefined,
        itemId: parts.length >= 1 ? parts[parts.length - 1] : undefined,
        updatedAt: data.updatedAt || new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error de red con JsonStorage.',
    };
  }
}

export function getFormHtmlFilename(formName: string): string {
  const safe = (formName || 'Form1').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safe}.html`;
}
