import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderSync,
  Globe,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react';
import {UiDocument} from '../types/ui';
import {getFormHtmlFilename} from '../utils/entityInference';
import {buildPublishPayload, sanitizeProjectFolder} from '../utils/zipExporter';

interface PublishModalProps {
  open: boolean;
  doc: UiDocument;
  onClose: () => void;
  onPublished?: (url: string, folder: string, count: number) => void;
}

interface PublishStatus {
  configured: boolean;
  host: string;
  baseUrl: string;
  missingVars: string[];
}

const DEFAULT_BASE_URL = 'https://thanosweb.eu/ftp/';

function getSafeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const PublishModal: React.FC<PublishModalProps> = ({
  open,
  doc,
  onClose,
  onPublished,
}) => {
  const defaultMainId = useMemo(() => {
    const principal = doc.forms.find(
      (f) => f.form.name.toLowerCase() === 'frmprincipal',
    );
    return principal?.id || doc.activeFormId || doc.forms[0]?.id || '';
  }, [doc.activeFormId, doc.forms]);

  const [mainFormId, setMainFormId] = useState<string>(defaultMainId);
  const [status, setStatus] = useState<PublishStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    url: string;
    folder: string;
    uploadedCount: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMainFormId(defaultMainId);
    setErrorMsg(null);
    setResult(null);
    setCopied(false);

    let cancelled = false;
    setLoadingStatus(true);
    fetch('/api/publish/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublishStatus | null) => {
        if (!cancelled && data) setStatus(data);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, defaultMainId]);

  if (!open) return null;

  const folderName = sanitizeProjectFolder(doc.projectName);
  const baseUrl = (status?.baseUrl || DEFAULT_BASE_URL).endsWith('/')
    ? status?.baseUrl || DEFAULT_BASE_URL
    : `${status?.baseUrl || DEFAULT_BASE_URL}/`;
  const previewUrl = `${baseUrl}${encodeURIComponent(folderName)}/index.html`;
  const assetCount = Object.keys(doc.assets || {}).length;
  const totalFiles = doc.forms.length + assetCount + 1;
  const selectedForm = doc.forms.find((f) => f.id === mainFormId) || doc.forms[0];

  const handlePublish = async () => {
    if (!selectedForm) return;
    setPublishing(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const payload = buildPublishPayload(doc, selectedForm.id);
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'VisualBasicReloaded',
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        folder?: string;
        uploadedCount?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        setErrorMsg(data.error || 'No se pudo completar la publicación por FTP.');
        return;
      }
      const next = {
        url: data.url,
        folder: data.folder || folderName,
        uploadedCount: data.uploadedCount ?? payload.files.length,
      };
      setResult(next);
      onPublished?.(next.url, next.folder, next.uploadedCount);
    } catch {
      setErrorMsg('No se pudo conectar con el servidor para publicar el proyecto.');
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!result?.url) return;
    try {
      await navigator.clipboard.writeText(result.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  const safeResultUrl = result ? getSafeExternalUrl(result.url) : null;

  return (
    <div
      className="fixed inset-0 z-[1050] bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !publishing) onClose();
      }}
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 id="publish-modal-title" className="text-sm font-semibold leading-tight">
                Publicar proyecto por FTP
              </h2>
              <p className="text-[11px] text-slate-300">
                Servidor: {status?.host || 'ftp.thanosweb.eu'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={publishing}
            aria-label="Cerrar"
            className="p-1 rounded hover:bg-white/10 disabled:opacity-40 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {!loadingStatus && status && !status.configured && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 flex gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Falta configurar las credenciales FTP en el servidor</p>
                <p className="text-amber-800 leading-relaxed">
                  Añade las variables{' '}
                  <span className="font-mono font-semibold">
                    {status.missingVars.join(', ')}
                  </span>{' '}
                  en <strong>Settings → Secrets</strong> antes de publicar (por seguridad no se
                  almacenan en el código ni en el navegador).
                </p>
              </div>
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-emerald-900">
                    Proyecto publicado correctamente
                  </p>
                  <p className="text-xs text-emerald-800">
                    Se subieron <strong>{result.uploadedCount}</strong> archivo(s) a la carpeta{' '}
                    <span className="font-mono font-semibold">{result.folder}</span>.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  URL pública de tu aplicación
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={result.url}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 px-3 py-2 rounded-md border border-slate-300 bg-slate-50 font-mono text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="px-3 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copiada</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {safeResultUrl && (
                <div className="flex items-center justify-end gap-2 pt-1">
                  <a
                    href={safeResultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir sitio publicado</span>
                  </a>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <FolderSync className="w-3.5 h-3.5 text-slate-500" />
                    Carpeta FTP destino
                  </span>
                  <span className="font-mono font-semibold text-slate-900">{folderName}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-600">URL pública resultante</span>
                  <span className="font-mono text-[11px] text-blue-700 truncate max-w-[290px]">
                    {previewUrl}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200 text-slate-600">
                  <span>Archivos a subir</span>
                  <span className="font-medium text-slate-800">
                    {doc.forms.length} HTML5
                    {assetCount > 0 ? ` + ${assetCount} imagen(es)` : ''} + LEEME.txt ({totalFiles})
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-800">
                    Selecciona el formulario principal (inicio)
                  </label>
                  <span className="text-[11px] text-slate-500">Se subirá como index.html</span>
                </div>

                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {doc.forms.map((entry) => {
                    const selected = selectedForm?.id === entry.id;
                    return (
                      <label
                        key={entry.id}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="mainForm"
                          checked={selected}
                          onChange={() => setMainFormId(entry.id)}
                          disabled={publishing}
                          className="accent-blue-700"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {entry.form.name}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {entry.form.fullScreen ? 'Pantalla completa' : 'Ventana'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {entry.form.caption}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-[11px] shrink-0 ${
                            selected ? 'text-blue-800 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {selected ? 'index.html' : getFormHtmlFilename(entry.form.name)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Si la carpeta <span className="font-mono">{folderName}</span> ya existe en el
                servidor FTP, se borrará y volverá a crear con los archivos actuales. Los enlaces
                entre formularios se actualizarán automáticamente para apuntar a{' '}
                <span className="font-mono">index.html</span>.
              </p>

              {errorMsg && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={publishing}
            className="px-3.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium disabled:opacity-50 transition-colors"
          >
            {result ? 'Cerrar' : 'Cancelar'}
          </button>
          {!result && (
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing || !selectedForm || (status !== null && !status.configured)}
              className="px-4 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              {publishing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Publicando...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Publicar ahora</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
