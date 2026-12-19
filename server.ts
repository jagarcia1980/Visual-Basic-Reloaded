import 'dotenv/config';
import express from 'express';
import type {Request, Response, NextFunction} from 'express';
import {Client as FtpClient} from 'basic-ftp';
import path from 'path';
import {Readable} from 'stream';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DEFAULT_FTP_HOST = 'ftp.thanosweb.eu';
const DEFAULT_FTP_BASE_URL = 'https://thanosweb.eu/ftp/';

const SAFE_FOLDER_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const SAFE_FILENAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}$/;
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

function formatSafeFtpError(err: unknown): string {
  const code = (err as {code?: string | number})?.code;
  const msg = err instanceof Error ? err.message : '';
  if (code === 530 || /530|login|authentication/i.test(msg)) {
    return 'Credenciales FTP rechazadas por el servidor. Verifica FTP_USER y FTP_PASSWORD en la configuración de secretos.';
  }
  if (code === 'ENOTFOUND' || /ENOTFOUND/i.test(msg)) {
    return 'No se pudo resolver el servidor FTP. Verifica FTP_HOST.';
  }
  if (code === 'ECONNREFUSED' || code === 'ETIMEDOUT' || /timeout|timed out/i.test(msg)) {
    return 'No se pudo conectar al servidor FTP (tiempo agotado o conexión rechazada).';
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

      const cfg = getFtpConfig();
      if (!cfg.configured) {
        res.status(503).json({
          error: `Faltan variables de servidor FTP: ${cfg.missingVars.join(', ')}. Configúralas en Settings → Secrets.`,
          missingConfig: true,
          missingVars: cfg.missingVars,
        });
        return;
      }

      const body = (req.body || {}) as {
        projectName?: unknown;
        files?: unknown;
      };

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

      const client = new FtpClient(15000);
      client.ftp.verbose = false;

      try {
        await client.access({
          host: cfg.host,
          port: cfg.port,
          user: cfg.user,
          password: cfg.password,
          secure: cfg.secure,
        });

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

        const publicUrl = `${cfg.baseUrl}${encodeURIComponent(folderName)}/index.html`;
        res.json({
          ok: true,
          folder: folderName,
          url: publicUrl,
          uploadedCount: filesCheck.files.length,
        });
      } catch (err) {
        res.status(502).json({
          error: formatSafeFtpError(err),
        });
      } finally {
        client.close();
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
