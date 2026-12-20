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

export const JSONBIN_BASE_URL = 'https://api.jsonbin.io/v3/b';

function extractJsonBinId(ref?: {fallbackBinId?: string; fallbackUri?: string}): string {
  if (ref?.fallbackBinId && /^[a-fA-F0-9]{24}$/.test(ref.fallbackBinId.trim())) {
    return ref.fallbackBinId.trim();
  }
  const uri = (ref?.fallbackUri || '').trim();
  const match = uri.match(/api\.jsonbin\.io\/v3\/b\/([a-fA-F0-9]{24})/i);
  return match ? match[1] : '';
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {...init, signal: controller.signal});
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeRecords(payload: unknown): Array<Record<string, unknown>> {
  const root =
    payload && typeof payload === 'object' && !Array.isArray(payload) && 'record' in payload
      ? (payload as {record?: unknown}).record
      : payload;
  if (root && typeof root === 'object' && !Array.isArray(root)) {
    const recs = (root as {records?: unknown}).records;
    if (Array.isArray(recs)) return recs as Array<Record<string, unknown>>;
    const data = (root as {data?: unknown}).data;
    if (data && typeof data === 'object') return [data as Record<string, unknown>];
  }
  if (Array.isArray(root)) return root as Array<Record<string, unknown>>;
  return [];
}

async function fetchJsonBinViaIde(
  binId: string,
  fallbackApiKey?: string,
): Promise<{ok: true; records: Array<Record<string, unknown>>} | {ok: false; error: string}> {
  if (!binId) {
    return {ok: false, error: 'Aún no hay ningún bin de JSONBin.io creado para esta entidad.'};
  }
  try {
    const res = await fetchWithTimeout(
      '/api/storage/jsonbin/read',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'VisualBasicReloaded',
        },
        body: JSON.stringify({
          binId,
          ...(fallbackApiKey?.trim() ? {apiKey: fallbackApiKey.trim()} : {}),
        }),
      },
      9000,
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      records?: Array<Record<string, unknown>>;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {ok: false, error: data.error || `Error HTTP ${res.status} al leer de JSONBin.io.`};
    }
    return {ok: true, records: Array.isArray(data.records) ? data.records : []};
  } catch (err) {
    if (fallbackApiKey?.trim()) {
      try {
        const direct = await fetchWithTimeout(
          `${JSONBIN_BASE_URL}/${binId}/latest`,
          {
            headers: {
              'X-Master-Key': fallbackApiKey.trim(),
              'X-Bin-Meta': 'false',
            },
          },
          8000,
        );
        if (!direct.ok) {
          return {ok: false, error: `Error HTTP ${direct.status} al leer de JSONBin.io.`};
        }
        return {ok: true, records: normalizeRecords(await direct.json())};
      } catch {
        // fall through to error below
      }
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'No se pudo conectar con JSONBin.io.',
    };
  }
}

async function writeJsonBinViaIde(
  entity: string,
  records: Array<Record<string, unknown>>,
  existing?: StorageCollectionRef,
  fallbackApiKey?: string,
): Promise<{ok: true; binId: string; uri: string; updatedAt: string} | {ok: false; error: string}> {
  const existingBinId = extractJsonBinId(existing);
  try {
    const res = await fetchWithTimeout(
      '/api/storage/jsonbin/write',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'VisualBasicReloaded',
        },
        body: JSON.stringify({
          entity,
          records,
          ...(existingBinId ? {binId: existingBinId} : {}),
          ...(fallbackApiKey?.trim() ? {apiKey: fallbackApiKey.trim()} : {}),
        }),
      },
      9000,
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      binId?: string;
      uri?: string;
      updatedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.binId || !data.uri) {
      return {ok: false, error: data.error || `Error HTTP ${res.status} al guardar en JSONBin.io.`};
    }
    return {
      ok: true,
      binId: data.binId,
      uri: data.uri,
      updatedAt: data.updatedAt || new Date().toISOString(),
    };
  } catch (err) {
    if (fallbackApiKey?.trim()) {
      try {
        const key = fallbackApiKey.trim();
        const url = existingBinId ? `${JSONBIN_BASE_URL}/${existingBinId}` : JSONBIN_BASE_URL;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Master-Key': key,
        };
        if (!existingBinId) {
          headers['X-Bin-Name'] = entity || 'Datos';
          headers['X-Bin-Private'] = 'true';
        }
        const direct = await fetchWithTimeout(
          url,
          {
            method: existingBinId ? 'PUT' : 'POST',
            headers,
            body: JSON.stringify({
              entity,
              updatedAt: new Date().toISOString(),
              records,
            }),
          },
          8000,
        );
        if (!direct.ok) {
          return {ok: false, error: `Error HTTP ${direct.status} al guardar en JSONBin.io.`};
        }
        const json = (await direct.json()) as {metadata?: {id?: string}};
        const nextId = existingBinId || json?.metadata?.id || '';
        if (!nextId) {
          return {ok: false, error: 'JSONBin.io no devolvió un ID válido.'};
        }
        return {
          ok: true,
          binId: nextId,
          uri: `${JSONBIN_BASE_URL}/${nextId}`,
          updatedAt: new Date().toISOString(),
        };
      } catch {
        // fall through
      }
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error de red con JSONBin.io.',
    };
  }
}

export interface FtpOverrideInput {
  host: string;
  port: number | string;
  user: string;
  password: string;
  baseUrl: string;
  secure: 'false' | 'true' | 'implicit';
}

export interface CollectionFetchOptions {
  mode?: 'auto' | 'jsonstorage' | 'jsonbin' | 'ftp';
  fallbackApiKey?: string;
  entity?: string;
  ftpOverride?: FtpOverrideInput | null;
}

async function fetchFtpJsonViaIde(
  entity: string,
  ftpOverride?: FtpOverrideInput | null,
): Promise<
  | {ok: true; records: Array<Record<string, unknown>>; filename: string; url: string}
  | {ok: false; error: string}
> {
  if (!entity.trim()) {
    return {ok: false, error: 'Nombre de entidad requerido para leer desde FTP.'};
  }
  try {
    const res = await fetchWithTimeout(
      '/api/storage/ftp/read',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'VisualBasicReloaded',
        },
        body: JSON.stringify({
          entity,
          ...(ftpOverride?.host?.trim() ? {ftpOverride} : {}),
        }),
      },
      14000,
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      records?: Array<Record<string, unknown>>;
      filename?: string;
      url?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {ok: false, error: data.error || `Error HTTP ${res.status} al leer .json del FTP.`};
    }
    return {
      ok: true,
      records: Array.isArray(data.records) ? data.records : [],
      filename: data.filename || `${entity}.json`,
      url: data.url || '',
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'No se pudo conectar con el servidor FTP.',
    };
  }
}

async function writeFtpJsonViaIde(
  entity: string,
  records: Array<Record<string, unknown>>,
  ftpOverride?: FtpOverrideInput | null,
): Promise<
  | {ok: true; filename: string; url: string; updatedAt: string}
  | {ok: false; error: string}
> {
  if (!entity.trim()) {
    return {ok: false, error: 'Nombre de entidad requerido para guardar en FTP.'};
  }
  try {
    const res = await fetchWithTimeout(
      '/api/storage/ftp/write',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'VisualBasicReloaded',
        },
        body: JSON.stringify({
          entity,
          records,
          ...(ftpOverride?.host?.trim() ? {ftpOverride} : {}),
        }),
      },
      14000,
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      filename?: string;
      url?: string;
      updatedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.filename) {
      return {ok: false, error: data.error || `Error HTTP ${res.status} al guardar .json en FTP.`};
    }
    return {
      ok: true,
      filename: data.filename,
      url: data.url || '',
      updatedAt: data.updatedAt || new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'No se pudo guardar en el servidor FTP.',
    };
  }
}

/** JsonStorage REST client with automatic JSONBin.io -> FTP (.json) fallback for IDE testing & inspection */
export async function fetchCollectionRecords(
  collection: StorageCollectionRef,
  apiKey: string,
  options?: CollectionFetchOptions,
): Promise<
  | {
      ok: true;
      records: Array<Record<string, unknown>>;
      provider: 'jsonstorage' | 'jsonbin' | 'ftp';
      fallbackUsed?: boolean;
    }
  | {ok: false; error: string}
> {
  const mode = options?.mode || 'auto';
  const binId = extractJsonBinId(collection);
  const entity = options?.entity || (collection?.ftpFile ? collection.ftpFile.replace(/\.json$/i, '') : '');

  if (mode === 'jsonbin') {
    const jb = await fetchJsonBinViaIde(binId, options?.fallbackApiKey);
    return jb.ok ? {ok: true, records: jb.records, provider: 'jsonbin'} : jb;
  }

  if (mode === 'ftp') {
    const ftpRes = await fetchFtpJsonViaIde(entity, options?.ftpOverride);
    return ftpRes.ok ? {ok: true, records: ftpRes.records, provider: 'ftp'} : ftpRes;
  }

  let primaryError = '';
  if (collection?.uri) {
    try {
      const sep = collection.uri.includes('?') ? '&' : '?';
      const res = await fetchWithTimeout(
        `${collection.uri}${sep}apiKey=${encodeURIComponent(apiKey)}`,
        {},
        6000,
      );
      if (!res.ok) {
        primaryError = `Error HTTP ${res.status} al leer de JsonStorage.`;
      } else {
        const payload = await res.json();
        return {ok: true, records: normalizeRecords(payload), provider: 'jsonstorage'};
      }
    } catch (err) {
      primaryError =
        err instanceof Error && err.name === 'AbortError'
          ? 'Tiempo agotado al conectar con JsonStorage.'
          : err instanceof Error
            ? err.message
            : 'No se pudo conectar con JsonStorage.';
    }
  } else {
    primaryError = 'Aún no hay ningún blob creado en JsonStorage para esta entidad.';
  }

  if (mode === 'auto') {
    let jbError = '';
    if (binId) {
      const jb = await fetchJsonBinViaIde(binId, options?.fallbackApiKey);
      if (jb.ok) {
        return {ok: true, records: jb.records, provider: 'jsonbin', fallbackUsed: true};
      }
      jbError = jb.error;
    }

    if (entity) {
      const ftpRes = await fetchFtpJsonViaIde(entity, options?.ftpOverride);
      if (ftpRes.ok) {
        return {ok: true, records: ftpRes.records, provider: 'ftp', fallbackUsed: true};
      }
      const parts = [primaryError];
      if (jbError) parts.push(`JSONBin.io: ${jbError}`);
      parts.push(`FTP: ${ftpRes.error}`);
      return {ok: false, error: parts.join(' · ')};
    }

    if (jbError) {
      return {ok: false, error: `${primaryError} (Respaldo JSONBin.io: ${jbError})`};
    }
  }

  return {ok: false, error: primaryError};
}

export async function createOrReplaceCollection(
  entity: string,
  records: Array<Record<string, unknown>>,
  apiKey: string,
  existing?: StorageCollectionRef,
  options?: CollectionFetchOptions,
): Promise<
  | {
      ok: true;
      ref: StorageCollectionRef;
      provider: 'jsonstorage' | 'jsonbin' | 'ftp';
      fallbackUsed?: boolean;
    }
  | {ok: false; error: string}
> {
  const mode = options?.mode || 'auto';
  const body = JSON.stringify({
    entity,
    updatedAt: new Date().toISOString(),
    records,
  });

  if (mode === 'jsonbin') {
    const jb = await writeJsonBinViaIde(entity, records, existing, options?.fallbackApiKey);
    if (!jb.ok) return jb;
    return {
      ok: true,
      provider: 'jsonbin',
      ref: {
        ...(existing || {uri: ''}),
        fallbackBinId: jb.binId,
        fallbackUri: jb.uri,
        lastProvider: 'jsonbin',
        updatedAt: jb.updatedAt,
      },
    };
  }

  if (mode === 'ftp') {
    const ftpRes = await writeFtpJsonViaIde(entity, records, options?.ftpOverride);
    if (!ftpRes.ok) return ftpRes;
    return {
      ok: true,
      provider: 'ftp',
      ref: {
        ...(existing || {uri: ''}),
        ftpFile: ftpRes.filename,
        ftpUrl: ftpRes.url,
        lastProvider: 'ftp',
        updatedAt: ftpRes.updatedAt,
      },
    };
  }

  let primaryError = '';
  try {
    if (existing?.uri) {
      const sep = existing.uri.includes('?') ? '&' : '?';
      const res = await fetchWithTimeout(
        `${existing.uri}${sep}apiKey=${encodeURIComponent(apiKey)}`,
        {
          method: 'PUT',
          headers: {'Content-Type': 'application/json', 'x-api-key': apiKey},
          body,
        },
        6000,
      );
      if (res.ok) {
        return {
          ok: true,
          provider: 'jsonstorage',
          ref: {...existing, lastProvider: 'jsonstorage', updatedAt: new Date().toISOString()},
        };
      }
      primaryError = `Error HTTP ${res.status} al actualizar en JsonStorage.`;
    } else {
      const res = await fetchWithTimeout(
        `${JSONSTORAGE_BASE_URL}?apiKey=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json', 'x-api-key': apiKey},
          body,
        },
        6000,
      );
      if (res.ok) {
        const data = (await res.json()) as {uri?: string; updatedAt?: string};
        if (data?.uri) {
          const parts = data.uri.split('/').filter(Boolean);
          return {
            ok: true,
            provider: 'jsonstorage',
            ref: {
              ...(existing || {}),
              uri: data.uri,
              userId: parts.length >= 2 ? parts[parts.length - 2] : undefined,
              itemId: parts.length >= 1 ? parts[parts.length - 1] : undefined,
              lastProvider: 'jsonstorage',
              updatedAt: data.updatedAt || new Date().toISOString(),
            },
          };
        }
        primaryError = 'JsonStorage no devolvió una URI válida.';
      } else {
        primaryError = `Error HTTP ${res.status} al crear en JsonStorage.`;
      }
    }
  } catch (err) {
    primaryError =
      err instanceof Error && err.name === 'AbortError'
        ? 'Tiempo agotado al conectar con JsonStorage.'
        : err instanceof Error
          ? err.message
          : 'Error de red con JsonStorage.';
  }

  if (mode === 'auto') {
    const jb = await writeJsonBinViaIde(entity, records, existing, options?.fallbackApiKey);
    if (jb.ok) {
      return {
        ok: true,
        provider: 'jsonbin',
        fallbackUsed: true,
        ref: {
          ...(existing || {uri: ''}),
          fallbackBinId: jb.binId,
          fallbackUri: jb.uri,
          lastProvider: 'jsonbin',
          updatedAt: jb.updatedAt,
        },
      };
    }

    const ftpRes = await writeFtpJsonViaIde(entity, records, options?.ftpOverride);
    if (ftpRes.ok) {
      return {
        ok: true,
        provider: 'ftp',
        fallbackUsed: true,
        ref: {
          ...(existing || {uri: ''}),
          ftpFile: ftpRes.filename,
          ftpUrl: ftpRes.url,
          lastProvider: 'ftp',
          updatedAt: ftpRes.updatedAt,
        },
      };
    }

    return {
      ok: false,
      error: `JsonStorage: ${primaryError} · JSONBin.io: ${jb.error} · FTP: ${ftpRes.error}`,
    };
  }

  return {ok: false, error: primaryError};
}

export function getFormHtmlFilename(formName: string): string {
  const safe = (formName || 'Form1').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safe}.html`;
}
