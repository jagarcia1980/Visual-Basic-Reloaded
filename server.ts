import 'dotenv/config';
import express from 'express';
import type {Request, Response, NextFunction} from 'express';
import {Client as FtpClient} from 'basic-ftp';
import dns from 'dns/promises';
import net from 'net';
import path from 'path';
import {Readable, Writable} from 'stream';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DEFAULT_FTP_HOST = 'ftp.thanosweb.eu';
const DEFAULT_FTP_BASE_URL = 'https://thanosweb.eu/ftp/';

const SAFE_FOLDER_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const SAFE_FILENAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}$/;
const SAFE_HOSTNAME_RE = /^(?=.{1,253}$)(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*$/;
const ALLOWED_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.txt',
  '.css',
  '.js',
  '.json',
]);

const MAX_FILES = 100;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per file

interface PublishFilePayload {
  name?: unknown;
  content?: unknown;
  encoding?: unknown;
}

interface ValidatedFile {
  name: string;
  buffer: Buffer;
}

interface FtpOverridePayload {
  host?: unknown;
  port?: unknown;
  user?: unknown;
  password?: unknown;
  secure?: unknown;
  baseUrl?: unknown;
}

interface ResolvedFtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  secure: boolean | 'implicit';
  baseUrl: string;
  usedOverride: boolean;
}

function getFtpConfig() {
  const host = (process.env.FTP_HOST || DEFAULT_FTP_HOST).trim();
  const port = Number(process.env.FTP_PORT) || 21;
  const user = (process.env.FTP_USER || '').trim();
  const password = process.env.FTP_PASSWORD || '';
  const rawBaseUrl = (process.env.FTP_BASE_URL || DEFAULT_FTP_BASE_URL).trim();
  const baseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`;

  const rawSecure = (process.env.FTP_SECURE || 'false').trim().toLowerCase();
  const secure: boolean | 'implicit' =
    rawSecure === 'implicit'
      ? 'implicit'
      : rawSecure === 'true' || rawSecure === 'explicit'
        ? true
        : false;

  const missingVars: string[] = [];
  if (!user) missingVars.push('FTP_USER');
  if (!password) missingVars.push('FTP_PASSWORD');
  if (!host) missingVars.push('FTP_HOST');

  return {
    host,
    port,
    user,
    password,
    secure,
    baseUrl,
    missingVars,
    configured: missingVars.length === 0,
  };
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true; // unspecified, private, loopback
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // private
  if (a === 192 && b === 168) return true; // private
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  const ipType = net.isIP(ip);
  if (ipType === 4) {
    return isBlockedIpv4(ip);
  }
  if (ipType === 6) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA fc00::/7
    if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
      return true; // link-local fe80::/10
    }
    if (ip.startsWith('ff')) return true; // multicast
    const mappedPrefix = '::ffff:';
    if (ip.startsWith(mappedPrefix)) {
      const tail = ip.slice(mappedPrefix.length);
      if (net.isIP(tail) === 4) return isBlockedIpv4(tail);
      return true;
    }
    return false;
  }
  return true;
}

async function validateCustomHost(rawHost: string): Promise<{ok: true; host: string} | {ok: false; error: string}> {
  const host = rawHost.trim();
  if (!host) {
    return {ok: false, error: 'Indica la dirección o IP del servidor FTP.'};
  }
  if (/^localhost$/i.test(host) || host.toLowerCase().endsWith('.localhost')) {
    return {ok: false, error: 'No se permite conectar a servidores locales o privados.'};
  }
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      return {ok: false, error: 'No se permite conectar a direcciones IP locales o privadas.'};
    }
    return {ok: true, host};
  }
  if (!SAFE_HOSTNAME_RE.test(host)) {
    return {ok: false, error: 'La dirección del servidor FTP no es un nombre de host o IP válida.'};
  }
  try {
    const records = await dns.lookup(host, {all: true, verbatim: true});
    if (!records.length || records.some((r) => isBlockedIp(r.address))) {
      return {ok: false, error: 'No se permite conectar a servidores locales o privados.'};
    }
  } catch {
    return {ok: false, error: 'No se pudo resolver el servidor FTP indicado.'};
  }
  return {ok: true, host};
}

function parseSecureOption(raw: unknown, fallback: boolean | 'implicit'): boolean | 'implicit' {
  if (raw === 'implicit') return 'implicit';
  if (raw === true || raw === 'true' || raw === 'explicit') return true;
  if (raw === false || raw === 'false') return false;
  return fallback;
}

function validateBaseUrl(raw: unknown, fallback: string): {ok: true; baseUrl: string} | {ok: false; error: string} {
  if (typeof raw !== 'string' || !raw.trim()) {
    return {ok: true, baseUrl: fallback};
  }
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {ok: false, error: 'La URL base pública debe comenzar por http:// o https://.'};
    }
    const str = parsed.toString();
    return {ok: true, baseUrl: str.endsWith('/') ? str : `${str}/`};
  } catch {
    return {ok: false, error: 'La URL base pública no tiene un formato válido.'};
  }
}

async function resolvePublishFtpConfig(
  rawOverride: unknown,
): Promise<{ok: true; cfg: ResolvedFtpConfig} | {ok: false; status: number; error: string; missingConfig?: boolean; missingVars?: string[]}> {
  const baseCfg = getFtpConfig();
  if (!rawOverride || typeof rawOverride !== 'object') {
    if (!baseCfg.configured) {
      return {
        ok: false,
        status: 503,
        error: `Faltan variables de servidor FTP: ${baseCfg.missingVars.join(', ')}. Configúralas en Settings → Secrets o introduce datos temporales de sesión.`,
        missingConfig: true,
        missingVars: baseCfg.missingVars,
      };
    }
    return {
      ok: true,
      cfg: {
        host: baseCfg.host,
        port: baseCfg.port,
        user: baseCfg.user,
        password: baseCfg.password,
        secure: baseCfg.secure,
        baseUrl: baseCfg.baseUrl,
        usedOverride: false,
      },
    };
  }

  const ov = rawOverride as FtpOverridePayload;
  const rawHost = typeof ov.host === 'string' && ov.host.trim() ? ov.host.trim() : baseCfg.host;
  const isDifferentHost = rawHost.toLowerCase() !== baseCfg.host.toLowerCase();

  let host = rawHost;
  if (isDifferentHost) {
    const hostCheck = await validateCustomHost(rawHost);
    if (!hostCheck.ok) {
      return {ok: false, status: 400, error: hostCheck.error};
    }
    host = hostCheck.host;
  }

  const rawPort = ov.port === '' || ov.port === undefined || ov.port === null ? baseCfg.port : Number(ov.port);
  if (!Number.isInteger(rawPort) || rawPort < 1 || rawPort > 65535) {
    return {ok: false, status: 400, error: 'El puerto FTP debe ser un número entero entre 1 y 65535.'};
  }

  const ovUser = typeof ov.user === 'string' ? ov.user.trim() : '';
  const ovPassword = typeof ov.password === 'string' ? ov.password : '';

  // Never forward the server's default credentials to a different host
  if (isDifferentHost && (!ovUser || !ovPassword)) {
    return {
      ok: false,
      status: 400,
      error: 'Al cambiar el servidor FTP debes indicar también el usuario y la contraseña.',
    };
  }

  const user = ovUser || baseCfg.user;
  const password = ovPassword || baseCfg.password;
  if (!user || !password) {
    return {
      ok: false,
      status: 400,
      error: 'Indica el usuario y la contraseña FTP para conectarte.',
    };
  }

  const baseUrlCheck = validateBaseUrl(ov.baseUrl, isDifferentHost ? `https://${host}/` : baseCfg.baseUrl);
  if (!baseUrlCheck.ok) {
    return {ok: false, status: 400, error: baseUrlCheck.error};
  }

  const secure = parseSecureOption(ov.secure, baseCfg.secure);

  return {
    ok: true,
    cfg: {
      host,
      port: rawPort,
      user,
      password,
      secure,
      baseUrl: baseUrlCheck.baseUrl,
      usedOverride: true,
    },
  };
}

function isSameOriginOrCustomHeader(req: Request): boolean {
  if (req.get('x-requested-with') === 'VisualBasicReloaded') {
    return true;
  }
  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function validateFolderName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!SAFE_FOLDER_RE.test(trimmed)) return null;
  if (trimmed.includes('..')) return null;
  return trimmed;
}

function validateFiles(rawFiles: unknown): {ok: true; files: ValidatedFile[]} | {ok: false; error: string} {
  if (!Array.isArray(rawFiles) || rawFiles.length === 0) {
    return {ok: false, error: 'No hay archivos para publicar.'};
  }
  if (rawFiles.length > MAX_FILES) {
    return {ok: false, error: `El proyecto supera el límite de ${MAX_FILES} archivos.`};
  }

  const seen = new Set<string>();
  const validated: ValidatedFile[] = [];

  for (const item of rawFiles) {
    const entry = (item || {}) as PublishFilePayload;
    if (typeof entry.name !== 'string' || typeof entry.content !== 'string') {
      return {ok: false, error: 'Formato de archivo inválido.'};
    }

    const name = entry.name.trim();
    if (!SAFE_FILENAME_RE.test(name) || name.includes('..')) {
      return {ok: false, error: `Nombre de archivo no permitido: ${name}`};
    }

    const ext = path.extname(name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return {ok: false, error: `Tipo de archivo no permitido: ${ext || name}`};
    }

    const lower = name.toLowerCase();
    if (seen.has(lower)) {
      return {ok: false, error: `Archivo duplicado en el envío: ${name}`};
    }
    seen.add(lower);

    const encoding = entry.encoding === 'base64' ? 'base64' : 'utf8';
    const buffer =
      encoding === 'base64'
        ? Buffer.from(entry.content, 'base64')
        : Buffer.from(entry.content, 'utf8');

    if (buffer.byteLength > MAX_FILE_BYTES) {
      return {ok: false, error: `El archivo ${name} supera el tamaño máximo permitido (10 MB).`};
    }

    validated.push({name, buffer});
  }

  return {ok: true, files: validated};
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const ftpQueues = new Map<string, Promise<unknown>>();

function runQueuedFtp<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = ftpQueues.get(key) || Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  ftpQueues.set(
    key,
    next.finally(() => {
      if (ftpQueues.get(key) === next) {
        ftpQueues.delete(key);
      }
    }),
  );
  return next;
}

function isRetryableFtpError(err: unknown): boolean {
  const code = (err as {code?: string | number})?.code;
  const msg = err instanceof Error ? err.message : '';
  if (code === 530 || code === 550 || code === 'ENOTFOUND') return false;
  if (msg === 'JSON_TOO_LARGE' || err instanceof SyntaxError) return false;
  if (
    code === 'ETIMEDOUT' ||
    code === 'ECONNREFUSED' ||
    code === 'ECONNRESET' ||
    code === 'EPIPE' ||
    code === 'EAI_AGAIN' ||
    code === 421 ||
    code === 425 ||
    code === 426
  ) {
    return true;
  }
  return /timeout|timed out|fin packet|data socket|connection closed|econnreset|too many connections|421|425|426/i.test(
    msg,
  );
}

async function withFtpClient<T>(
  cfg: {host: string; port: number; user: string; password: string; secure: boolean | 'implicit'},
  timeoutMs: number,
  maxAttempts: number,
  task: (client: FtpClient) => Promise<T>,
): Promise<T> {
  const queueKey = `${cfg.host.toLowerCase()}:${cfg.port}:${cfg.user}`;
  return runQueuedFtp(queueKey, async () => {
    let lastErr: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const client = new FtpClient(timeoutMs);
      client.ftp.verbose = false;
      try {
        await client.access({
          host: cfg.host,
          port: cfg.port,
          user: cfg.user,
          password: cfg.password,
          secure: cfg.secure,
        });
        return await task(client);
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts && isRetryableFtpError(err)) {
          const waitMs = attempt === 1 ? 800 : 1800;
          await delay(waitMs);
          continue;
        }
        throw err;
      } finally {
        client.close();
        // Give shared FTP servers a brief moment to release the slot before the next queued request
        await delay(120);
      }
    }
    throw lastErr;
  });
}

function formatSafeFtpError(err: unknown, usedOverride: boolean): string {
  const code = (err as {code?: string | number})?.code;
  const msg = err instanceof Error ? err.message : '';
  if (code === 530 || /530|login|authentication/i.test(msg)) {
    return usedOverride
      ? 'Credenciales FTP rechazadas por el servidor. Verifica el usuario y la contraseña introducidos.'
      : 'Credenciales FTP rechazadas por el servidor. Verifica FTP_USER y FTP_PASSWORD en la configuración de secretos.';
  }
  if (code === 'ENOTFOUND' || /ENOTFOUND/i.test(msg)) {
    return usedOverride
      ? 'No se pudo resolver el servidor FTP indicado. Revisa la dirección o IP.'
      : 'No se pudo resolver el servidor FTP. Verifica FTP_HOST.';
  }
  if (code === 421 || /421|too many connections/i.test(msg)) {
    return 'El servidor FTP está ocupado o alcanzó el límite de conexiones simultáneas. Espera unos segundos e inténtalo de nuevo.';
  }
  if (code === 'ECONNRESET' || code === 'EPIPE' || /fin packet|connection closed|data socket|425|426/i.test(msg)) {
    return 'El servidor FTP cerró la conexión inesperadamente tras varios intentos. Reinténtalo en unos segundos.';
  }
  if (code === 'ECONNREFUSED' || code === 'ETIMEDOUT' || /timeout|timed out/i.test(msg)) {
    return 'No se pudo conectar al servidor FTP tras varios reintentos (tiempo agotado o conexión rechazada).';
  }
  if (code === 550 || /permission|denied/i.test(msg)) {
    return 'Permiso denegado en el servidor FTP al crear o limpiar la carpeta del proyecto.';
  }
  return 'Ocurrió un error al subir los archivos por FTP. Revisa la configuración del servidor e inténtalo de nuevo.';
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/publish/status', (_req: Request, res: Response) => {
    const cfg = getFtpConfig();
    res.json({
      configured: cfg.configured,
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      baseUrl: cfg.baseUrl,
      missingVars: cfg.missingVars,
    });
  });

  app.post(
    '/api/publish',
    express.json({limit: '25mb'}),
    async (req: Request, res: Response) => {
      if (!isSameOriginOrCustomHeader(req)) {
        res.status(403).json({error: 'Solicitud no autorizada.'});
        return;
      }

      const body = (req.body || {}) as {
        projectName?: unknown;
        files?: unknown;
        ftpOverride?: unknown;
      };

      const resolved = await resolvePublishFtpConfig(body.ftpOverride);
      if (!resolved.ok) {
        res.status(resolved.status).json({
          error: resolved.error,
          ...(resolved.missingConfig ? {missingConfig: true, missingVars: resolved.missingVars} : {}),
        });
        return;
      }
      const cfg = resolved.cfg;

      const folderName = validateFolderName(body.projectName);
      if (!folderName) {
        res.status(400).json({
          error:
            'El nombre del proyecto solo puede contener letras, números, guiones y guiones bajos (sin espacios ni rutas).',
        });
        return;
      }

      const filesCheck = validateFiles(body.files);
      if (!filesCheck.ok) {
        res.status(400).json({error: filesCheck.error});
        return;
      }

      try {
        await withFtpClient(cfg, 25000, 3, async (client) => {
          const baseDir = await client.pwd();
          const listing = await client.list(baseDir);
          const existing = listing.find((item) => item.name === folderName);

          if (existing) {
            if (existing.isDirectory) {
              await client.removeDir(folderName);
            } else {
              await client.remove(folderName);
            }
            await client.cd(baseDir);
          }

          await client.ensureDir(folderName);

          for (const file of filesCheck.files) {
            await client.uploadFrom(Readable.from(file.buffer), file.name);
          }
        });

        const publicUrl = `${cfg.baseUrl}${encodeURIComponent(folderName)}/index.html`;
        res.json({
          ok: true,
          folder: folderName,
          url: publicUrl,
          uploadedCount: filesCheck.files.length,
        });
      } catch (err) {
        res.status(502).json({
          error: formatSafeFtpError(err, cfg.usedOverride),
        });
      }
    },
  );

  // JSONBin.io server-side fallback proxy (uses process.env.JSONBIN_API_KEY)
  const JSONBIN_API_BASE = 'https://api.jsonbin.io/v3/b';
  const SAFE_BIN_ID_RE = /^[a-fA-F0-9]{24}$/;

  const cleanSecretKey = (raw: unknown): string => {
    if (typeof raw !== 'string') return '';
    let trimmed = raw.trim();
    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      trimmed = trimmed.slice(1, -1).trim();
    }
    return trimmed;
  };

  const resolveJsonBinKey = (reqBodyKey: unknown): string => {
    const bodyKey = cleanSecretKey(reqBodyKey);
    if (bodyKey) return bodyKey;
    return cleanSecretKey(process.env.JSONBIN_API_KEY);
  };

  const parseJsonBinError = async (upstream: globalThis.Response): Promise<string> => {
    try {
      const data = (await upstream.json()) as {message?: unknown; error?: unknown};
      const raw =
        typeof data?.message === 'string'
          ? data.message
          : typeof data?.error === 'string'
            ? data.error
            : '';
      return raw.replace(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/g, '[redacted]').slice(0, 180);
    } catch {
      return '';
    }
  };

  const fetchJsonBinWithKey = async (
    url: string,
    init: {method: 'GET' | 'POST' | 'PUT'; body?: string; extraHeaders?: Record<string, string>},
    apiKey: string,
  ): Promise<globalThis.Response> => {
    const attempt = async (headerName: 'X-Master-Key' | 'X-Access-Key') => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        return await fetch(url, {
          method: init.method,
          headers: {
            'Content-Type': 'application/json',
            [headerName]: apiKey,
            ...(init.extraHeaders || {}),
          },
          body: init.body,
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
    };

    const first = await attempt('X-Master-Key');
    if (first.status === 401 || first.status === 403) {
      const second = await attempt('X-Access-Key');
      if (second.ok || second.status !== 401) {
        return second;
      }
      return first;
    }
    return first;
  };

  app.get('/api/storage/status', (_req: Request, res: Response) => {
    const serverKey = cleanSecretKey(process.env.JSONBIN_API_KEY);
    const ftpCfg = getFtpConfig();
    res.json({
      jsonbinConfigured: Boolean(serverKey),
      jsonbinKeyLooksValid: /^\$2[aby]\$\d{2}\$/.test(serverKey) && serverKey.length >= 50,
      ftpConfigured: ftpCfg.configured,
    });
  });

  app.post(
    '/api/storage/jsonbin/read',
    express.json({limit: '1mb'}),
    async (req: Request, res: Response) => {
      if (!isSameOriginOrCustomHeader(req)) {
        res.status(403).json({error: 'Solicitud no autorizada.'});
        return;
      }

      const body = (req.body || {}) as {binId?: unknown; apiKey?: unknown};
      const binId = typeof body.binId === 'string' ? body.binId.trim() : '';
      if (!SAFE_BIN_ID_RE.test(binId)) {
        res.status(400).json({error: 'El identificador de bin de JSONBin.io no es válido.'});
        return;
      }

      const apiKey = resolveJsonBinKey(body.apiKey);
      if (!apiKey) {
        res.status(503).json({
          error: 'Falta configurar JSONBIN_API_KEY en Settings → Secrets.',
          missingConfig: true,
        });
        return;
      }

      try {
        const upstream = await fetchJsonBinWithKey(
          `${JSONBIN_API_BASE}/${binId}/latest`,
          {method: 'GET', extraHeaders: {'X-Bin-Meta': 'false'}},
          apiKey,
        );

        if (!upstream.ok) {
          const detail = await parseJsonBinError(upstream);
          res.status(upstream.status === 401 || upstream.status === 403 ? 401 : 502).json({
            error:
              upstream.status === 401 || upstream.status === 403
                ? `API key de JSONBin.io rechazada${detail ? `: ${detail}` : '. Revisa JSONBIN_API_KEY.'}`
                : `JSONBin.io respondió con error HTTP ${upstream.status}${detail ? `: ${detail}` : '.'}`,
          });
          return;
        }

        const payload = (await upstream.json()) as {record?: unknown; records?: unknown} | unknown[];
        const rawRecord =
          payload && !Array.isArray(payload) && 'record' in payload ? payload.record : payload;
        const records = Array.isArray((rawRecord as {records?: unknown})?.records)
          ? (rawRecord as {records: unknown[]}).records
          : Array.isArray(rawRecord)
            ? rawRecord
            : [];

        res.json({ok: true, binId, uri: `${JSONBIN_API_BASE}/${binId}`, records});
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        res.status(502).json({
          error: isAbort
            ? 'Tiempo agotado al conectar con JSONBin.io.'
            : 'No se pudo conectar con JSONBin.io.',
        });
      }
    },
  );

  app.post(
    '/api/storage/jsonbin/write',
    express.json({limit: '5mb'}),
    async (req: Request, res: Response) => {
      if (!isSameOriginOrCustomHeader(req)) {
        res.status(403).json({error: 'Solicitud no autorizada.'});
        return;
      }

      const body = (req.body || {}) as {
        entity?: unknown;
        records?: unknown;
        binId?: unknown;
        apiKey?: unknown;
      };
      const entityRaw = typeof body.entity === 'string' ? body.entity.trim() : 'Datos';
      const entity = entityRaw.replace(/[^\w\s-]/g, '_').slice(0, 60) || 'Datos';
      if (!Array.isArray(body.records)) {
        res.status(400).json({error: 'El listado de registros debe ser un array válido.'});
        return;
      }

      const rawBinId = typeof body.binId === 'string' ? body.binId.trim() : '';
      if (rawBinId && !SAFE_BIN_ID_RE.test(rawBinId)) {
        res.status(400).json({error: 'El identificador de bin de JSONBin.io no es válido.'});
        return;
      }

      const apiKey = resolveJsonBinKey(body.apiKey);
      if (!apiKey) {
        res.status(503).json({
          error: 'Falta configurar JSONBIN_API_KEY en Settings → Secrets.',
          missingConfig: true,
        });
        return;
      }

      const payloadBody = JSON.stringify({
        entity: entityRaw.slice(0, 64) || 'Datos',
        updatedAt: new Date().toISOString(),
        records: body.records,
      });

      try {
        const url = rawBinId ? `${JSONBIN_API_BASE}/${rawBinId}` : JSONBIN_API_BASE;
        const upstream = await fetchJsonBinWithKey(
          url,
          {
            method: rawBinId ? 'PUT' : 'POST',
            body: payloadBody,
            extraHeaders: rawBinId ? undefined : {'X-Bin-Name': entity, 'X-Bin-Private': 'true'},
          },
          apiKey,
        );

        if (!upstream.ok) {
          const detail = await parseJsonBinError(upstream);
          res.status(upstream.status === 401 || upstream.status === 403 ? 401 : 502).json({
            error:
              upstream.status === 401 || upstream.status === 403
                ? `API key de JSONBin.io rechazada${detail ? `: ${detail}` : '. Revisa JSONBIN_API_KEY.'}`
                : `JSONBin.io respondió con error HTTP ${upstream.status}${detail ? `: ${detail}` : '.'}`,
          });
          return;
        }

        const data = (await upstream.json()) as {metadata?: {id?: string}};
        const nextId = rawBinId || data?.metadata?.id || '';
        if (!nextId) {
          res.status(502).json({error: 'JSONBin.io no devolvió un identificador de bin válido.'});
          return;
        }

        res.json({
          ok: true,
          binId: nextId,
          uri: `${JSONBIN_API_BASE}/${nextId}`,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        res.status(502).json({
          error: isAbort
            ? 'Tiempo agotado al conectar con JSONBin.io.'
            : 'No se pudo conectar con JSONBin.io.',
        });
      }
    },
  );

  // Tertiary fallback storage: flat <entity>.json files in the FTP root directory
  const MAX_JSON_STORAGE_BYTES = 5 * 1024 * 1024;
  const SAFE_ENTITY_BASENAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

  const sanitizeEntityJsonFilename = (rawEntity: unknown): string | null => {
    if (typeof rawEntity !== 'string') return null;
    const cleaned = rawEntity
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64);
    if (!cleaned || !SAFE_ENTITY_BASENAME_RE.test(cleaned)) return null;
    return `${cleaned}.json`;
  };

  const downloadFtpBuffer = async (
    client: FtpClient,
    filename: string,
    maxBytes: number,
  ): Promise<Buffer> => {
    const chunks: Buffer[] = [];
    let total = 0;
    const collector = new Writable({
      write(chunk: Buffer | string, _enc, cb) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        total += buf.byteLength;
        if (total > maxBytes) {
          cb(new Error('JSON_TOO_LARGE'));
          return;
        }
        chunks.push(buf);
        cb();
      },
    });
    await client.downloadTo(collector, filename);
    return Buffer.concat(chunks);
  };

  app.post(
    '/api/storage/ftp/read',
    express.json({limit: '1mb'}),
    async (req: Request, res: Response) => {
      if (!isSameOriginOrCustomHeader(req)) {
        res.status(403).json({error: 'Solicitud no autorizada.'});
        return;
      }

      const body = (req.body || {}) as {entity?: unknown; ftpOverride?: unknown};
      const filename = sanitizeEntityJsonFilename(body.entity);
      if (!filename) {
        res.status(400).json({error: 'Nombre de entidad inválido para archivo JSON.'});
        return;
      }

      const resolved = await resolvePublishFtpConfig(body.ftpOverride);
      if (!resolved.ok) {
        res.status(resolved.status).json({
          error: resolved.error,
          ...(resolved.missingConfig ? {missingConfig: true, missingVars: resolved.missingVars} : {}),
        });
        return;
      }
      const cfg = resolved.cfg;
      const publicUrl = `${cfg.baseUrl}${encodeURIComponent(filename)}`;

      try {
        const buf = await withFtpClient(cfg, 20000, 2, (client) =>
          downloadFtpBuffer(client, filename, MAX_JSON_STORAGE_BYTES),
        );
        const parsed = JSON.parse(buf.toString('utf8')) as {records?: unknown} | unknown[];
        const records = Array.isArray((parsed as {records?: unknown})?.records)
          ? (parsed as {records: unknown[]}).records
          : Array.isArray(parsed)
            ? parsed
            : [];
        res.json({ok: true, exists: true, filename, url: publicUrl, records});
      } catch (err) {
        const code = (err as {code?: string | number})?.code;
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'JSON_TOO_LARGE') {
          res.status(413).json({error: 'El archivo JSON en el FTP supera el límite de 5 MB.'});
          return;
        }
        if (code === 550 || /no such file|not found|cannot open|doesn'?t exist/i.test(msg)) {
          res.json({ok: true, exists: false, filename, url: publicUrl, records: []});
          return;
        }
        if (err instanceof SyntaxError) {
          res.status(502).json({error: `El archivo ${filename} en el FTP no contiene un JSON válido.`});
          return;
        }
        res.status(502).json({error: formatSafeFtpError(err, cfg.usedOverride)});
      }
    },
  );

  app.post(
    '/api/storage/ftp/write',
    express.json({limit: '5mb'}),
    async (req: Request, res: Response) => {
      if (!isSameOriginOrCustomHeader(req)) {
        res.status(403).json({error: 'Solicitud no autorizada.'});
        return;
      }

      const body = (req.body || {}) as {
        entity?: unknown;
        records?: unknown;
        ftpOverride?: unknown;
      };
      const filename = sanitizeEntityJsonFilename(body.entity);
      if (!filename) {
        res.status(400).json({error: 'Nombre de entidad inválido para archivo JSON.'});
        return;
      }
      if (!Array.isArray(body.records)) {
        res.status(400).json({error: 'El listado de registros debe ser un array válido.'});
        return;
      }

      const resolved = await resolvePublishFtpConfig(body.ftpOverride);
      if (!resolved.ok) {
        res.status(resolved.status).json({
          error: resolved.error,
          ...(resolved.missingConfig ? {missingConfig: true, missingVars: resolved.missingVars} : {}),
        });
        return;
      }
      const cfg = resolved.cfg;
      const updatedAt = new Date().toISOString();
      const payloadBuf = Buffer.from(
        JSON.stringify(
          {
            entity: typeof body.entity === 'string' ? body.entity.trim().slice(0, 64) : filename.slice(0, -5),
            updatedAt,
            records: body.records,
          },
          null,
          2,
        ),
        'utf8',
      );
      if (payloadBuf.byteLength > MAX_JSON_STORAGE_BYTES) {
        res.status(413).json({error: 'Los datos superan el tamaño máximo permitido (5 MB).'});
        return;
      }

      try {
        await withFtpClient(cfg, 20000, 2, (client) =>
          // Upload directly to the FTP root directory (base directory upon login)
          client.uploadFrom(Readable.from(payloadBuf), filename),
        );
        const publicUrl = `${cfg.baseUrl}${encodeURIComponent(filename)}`;
        res.json({ok: true, filename, url: publicUrl, updatedAt});
      } catch (err) {
        res.status(502).json({error: formatSafeFtpError(err, cfg.usedOverride)});
      }
    },
  );

  // Handle malformed JSON bodies cleanly
  app.use((err: Error & {status?: number}, _req: Request, res: Response, next: NextFunction) => {
    if (err && err.status === 400) {
      res.status(400).json({error: 'El cuerpo de la solicitud no es un JSON válido.'});
      return;
    }
    if (err && err.status === 413) {
      res.status(413).json({error: 'El proyecto supera el tamaño máximo de subida (25 MB).'});
      return;
    }
    next(err);
  });

  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VisualBasic Reloaded server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
