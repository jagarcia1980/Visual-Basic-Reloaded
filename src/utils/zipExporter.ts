import JSZip from 'jszip';
import {UiDocument} from '../types/ui';
import {getFormHtmlFilename} from './entityInference';
import {downloadBlob, generateHtml5ForForm} from './htmlExporter';

export interface PublishFileItem {
  name: string;
  content: string;
  encoding: 'utf8' | 'base64';
}

export function sanitizeProjectFolder(rawName: string | undefined): string {
  const cleaned = (rawName || 'proyecto')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/^[._-]+/, '');
  return cleaned.slice(0, 64) || 'proyecto';
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = dataUrl.slice(0, commaIdx);
  const data = dataUrl.slice(commaIdx + 1);
  if (!/;base64/i.test(meta)) {
    return new TextEncoder().encode(decodeURIComponent(data));
  }
  try {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Builds the exact list of files belonging to the project (HTML5 forms, local assets, and LEEME.txt).
 * When mainFormId is provided (e.g., for FTP publishing), that form is named "index.html".
 */
export function buildProjectFiles(
  doc: UiDocument,
  options?: {mainFormId?: string},
): {
  htmlFiles: Array<{name: string; content: string}>;
  assetFiles: Array<{name: string; bytes: Uint8Array}>;
  readme: string;
} {
  const mainFormId = options?.mainFormId;
  const htmlFiles: Array<{name: string; content: string}> = [];

  for (const entry of doc.forms) {
    const filename =
      mainFormId && entry.id === mainFormId
        ? 'index.html'
        : getFormHtmlFilename(entry.form.name);
    const html = generateHtml5ForForm(doc, entry, {previewMode: false, mainFormId});
    htmlFiles.push({name: filename, content: html});
  }

  const assetFiles: Array<{name: string; bytes: Uint8Array}> = [];
  for (const [filename, dataUrl] of Object.entries(doc.assets || {})) {
    const cleanName = filename.trim().replace(/^[/\\]+/, '');
    if (!cleanName || !dataUrl) continue;
    const bytes = dataUrlToUint8Array(dataUrl);
    if (bytes) {
      assetFiles.push({name: cleanName, bytes});
    }
  }

  const readme = [
    `Proyecto VisualBasic Reloaded: ${doc.projectName || 'MiProyecto'}`,
    '',
    'Archivos HTML generados (conserva estos nombres para que los enlaces entre formularios funcionen):',
    ...htmlFiles.map((f) => `  - ${f.name}`),
    '',
    ...(assetFiles.length > 0
      ? [
          'Imágenes incluidas en el mismo directorio:',
          ...assetFiles.map((f) => `  - ${f.name}`),
          '',
        ]
      : []),
    'Abre cualquier archivo .html en tu navegador (o súbelos juntos a tu servidor web).',
    'Las librerías CDN (Tailwind CSS, Bootstrap, jQuery, Font Awesome) se cargan automáticamente.',
  ].join('\n');

  return {htmlFiles, assetFiles, readme};
}

/**
 * Generates and downloads a single .zip archive containing every form's HTML5 file
 * plus all uploaded local image assets in the same directory so relative paths work out of the box.
 */
export async function exportProjectZip(doc: UiDocument): Promise<string> {
  const zip = new JSZip();
  const {htmlFiles, assetFiles, readme} = buildProjectFiles(doc);

  for (const f of htmlFiles) {
    zip.file(f.name, f.content);
  }
  for (const a of assetFiles) {
    zip.file(a.name, a.bytes);
  }
  zip.file('LEEME.txt', readme);

  const zipName = `${sanitizeProjectFolder(doc.projectName)}.zip`;
  const blob = await zip.generateAsync({type: 'blob'});
  downloadBlob(zipName, blob);
  return zipName;
}

/**
 * Builds the JSON payload sent to /api/publish containing the exact same files as the ZIP export,
 * renaming the selected startup form to index.html.
 */
export function buildPublishPayload(
  doc: UiDocument,
  mainFormId: string,
): {projectName: string; files: PublishFileItem[]} {
  const {htmlFiles, assetFiles, readme} = buildProjectFiles(doc, {mainFormId});
  const files: PublishFileItem[] = [
    ...htmlFiles.map((f) => ({
      name: f.name,
      content: f.content,
      encoding: 'utf8' as const,
    })),
    ...assetFiles.map((a) => ({
      name: a.name,
      content: uint8ArrayToBase64(a.bytes),
      encoding: 'base64' as const,
    })),
    {
      name: 'LEEME.txt',
      content: readme,
      encoding: 'utf8' as const,
    },
  ];
  return {
    projectName: sanitizeProjectFolder(doc.projectName),
    files,
  };
}
