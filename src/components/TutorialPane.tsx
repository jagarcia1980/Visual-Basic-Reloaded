import React, {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Braces,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FolderOpen,
  LayoutTemplate,
  MousePointerClick,
  Play,
  Rocket,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Type,
  UploadCloud,
} from 'lucide-react';
import {buildLlmInstructionsMarkdown} from '../data/llmInstructions';
import {COUNTER_TUTORIAL_HTML_BLOCK} from '../data/templates';
import {downloadTextFile} from '../utils/htmlExporter';

interface TutorialPaneProps {
  onGoDesign: () => void;
  onStartNewProject: () => void;
  onLoadExample: (openPreview?: boolean) => void;
}

const COUNTER_JQUERY_DEFAULT = `<script>
  $("#lblHolaMundo").text("Esta vivo!");
</script>`;

const GRAPHICAL_CONTROLS_GUIDE = [
  {
    type: 'Frame',
    name: 'fraTarjeta',
    text: 'Mi primer contador',
    hint: 'Fondo #0f172a, borde #1e3a8a, radio 16',
  },
  {
    type: 'Label',
    name: 'lblContador',
    text: '0',
    hint: 'Texto blanco #ffffff, 72px negrita, centrado',
  },
  {
    type: 'Label',
    name: 'lblEstado',
    text: 'Pulsa +1 para empezar',
    hint: 'Texto #cbd5e1, 13px centrado',
  },
  {
    type: 'CommandButton',
    name: 'btnRestar',
    text: '−1',
    hint: 'Fondo #1e293b, texto blanco, acción: Ninguna',
  },
  {
    type: 'CommandButton',
    name: 'btnSumar',
    text: '+1 Clic',
    hint: 'Fondo #3b82f6, texto blanco, acción: Ninguna',
  },
  {
    type: 'CommandButton',
    name: 'btnReiniciar',
    text: 'Reiniciar',
    hint: 'Fondo #4c0519, texto #fecdd3, acción: Ninguna',
  },
];

const CopyButton: React.FC<{text: string; label?: string}> = ({text, label = 'Copiar código'}) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-100 text-[11px] font-medium flex items-center gap-1.5 transition-colors"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>¡Copiado!</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};

const ClickPointer: React.FC<{text?: string}> = ({text = 'Haz clic aquí'}) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow-md animate-pulse whitespace-nowrap">
    <MousePointerClick className="w-3 h-3" />
    <span>{text}</span>
  </span>
);

const StepBadge: React.FC<{num: number}> = ({num}) => (
  <span className="w-8 h-8 rounded-full bg-blue-700 text-white text-sm font-bold flex items-center justify-center shrink-0 shadow-sm">
    {num}
  </span>
);

const IdTag: React.FC<{id: string}> = ({id}) => (
  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-mono text-[9px] font-bold shadow-sm leading-none">
    #{id}
  </span>
);

export const TutorialPane: React.FC<TutorialPaneProps> = ({
  onGoDesign,
  onStartNewProject,
  onLoadExample,
}) => {
  // Interactive live demo of the click counter
  const [demoCount, setDemoCount] = useState(0);
  const [pop, setPop] = useState(false);

  const triggerCount = (next: number) => {
    setDemoCount(Math.max(0, next));
    setPop(true);
    window.setTimeout(() => setPop(false), 140);
  };

  const demoStatus =
    demoCount === 0
      ? 'Pulsa +1 para empezar'
      : demoCount >= 10
        ? `¡Imparable! Ya llevas ${demoCount} clics`
        : `Total acumulado: ${demoCount}`;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-slate-100 ide-scroll">
      <div className="max-w-5xl mx-auto px-5 py-7 space-y-6">
        {/* Hero with interactive result preview */}
        <section className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
              <BookOpen className="w-4 h-4" />
              <span>Tutorial interactivo · Controles gráficos + jQuery</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
              Crea un contador de clics visual con jQuery
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Diseña el contador directamente con los controles del editor gráfico (
              <strong>Frame</strong>, <strong>Etiquetas</strong> y <strong>Botones</strong>) y
              conéctalos después con{' '}
              <code className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 font-mono text-xs">
                .on(&quot;click&quot;)
              </code>{' '}
              de jQuery desde un bloque <strong>HTML5</strong>.
            </p>
            <div className="flex items-center gap-2.5 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => onLoadExample(false)}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Cargar ejemplo como proyecto nuevo</span>
              </button>
              <button
                type="button"
                onClick={() => onLoadExample(true)}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Cargar y probar</span>
              </button>
              <button
                type="button"
                onClick={onGoDesign}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver al diseño</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              También lo tienes disponible en <strong>Plantillas</strong> como{' '}
              <span className="font-semibold text-slate-700">Contador de clics (jQuery)</span>.
            </p>
          </div>

          {/* Live demo counter */}
          <div className="lg:col-span-5 bg-slate-900 p-6 flex flex-col items-center justify-center gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-blue-300 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" />
              Resultado final (pruébalo)
            </span>
            <fieldset className="w-full max-w-[295px] rounded-2xl bg-[#0f172a] p-5 pt-3 text-center text-white shadow-xl border-2 border-blue-900">
              <legend className="px-2 text-[11px] font-semibold text-blue-300 text-left">
                Mi primer contador
              </legend>
              <div
                className={`my-3 text-6xl font-bold tabular-nums transition-transform duration-150 ${
                  pop ? 'scale-125 text-blue-300' : 'scale-100 text-white'
                }`}
              >
                {demoCount}
              </div>
              <p className="text-xs text-slate-300 mb-4">{demoStatus}</p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerCount(demoCount - 1)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold transition"
                >
                  −1
                </button>
                <button
                  type="button"
                  onClick={() => triggerCount(demoCount + 1)}
                  className="px-5 py-2 rounded-lg bg-blue-500 hover:bg-blue-400 border border-blue-600 text-xs font-bold shadow-lg transition"
                >
                  +1 Clic
                </button>
                <button
                  type="button"
                  onClick={() => triggerCount(0)}
                  title="Reiniciar contador"
                  className="px-2.5 py-2 rounded-lg bg-rose-950 hover:bg-rose-900 border border-rose-900 text-rose-200 text-xs font-medium flex items-center gap-1 transition"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </fieldset>
          </div>
        </section>

        {/* Step 1 */}
        <article className="rounded-xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-start gap-3">
            <StepBadge num={1} />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Crea un proyecto nuevo (o abre la plantilla)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                En la barra superior, pulsa <strong>Nuevo</strong> para empezar desde cero. Si
                prefieres saltarte el dibujo manual e ir directo a probar el código, pulsa el botón{' '}
                <strong>Cargar ejemplo como proyecto nuevo</strong> de arriba o elígelo en{' '}
                <strong>Plantillas → Contador de clics (jQuery)</strong>.
              </p>
            </div>
          </div>

          {/* Mini mockup of toolbar */}
          <div className="rounded-lg border border-slate-300 bg-slate-100 p-3 overflow-x-auto">
            <div className="flex items-center gap-2 min-w-max">
              <div className="relative flex flex-col items-center gap-1.5">
                <div className="px-2.5 py-1 rounded bg-white border-2 border-rose-600 shadow-md text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <FilePlus2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Nuevo</span>
                </div>
                <ClickPointer text="1. Pulsa Nuevo" />
              </div>
              <div className="px-2.5 py-1 rounded text-xs text-slate-500 flex items-center gap-1.5 self-start">
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Abrir .ui</span>
              </div>
              <div className="px-2.5 py-1 rounded text-xs text-slate-500 flex items-center gap-1.5 self-start">
                <Save className="w-3.5 h-3.5" />
                <span>Guardar .ui</span>
              </div>
              <div className="px-2.5 py-1 rounded bg-white border border-blue-300 text-xs text-blue-800 font-medium flex items-center gap-1.5 self-start">
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>Plantillas</span>
              </div>
              <div className="px-2.5 py-1 rounded text-xs text-slate-500 flex items-center gap-1.5 self-start">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Tutorial</span>
              </div>
            </div>
          </div>
        </article>

        {/* Step 2 — Draw native graphical controls */}
        <article className="rounded-xl bg-white border-2 border-blue-200 shadow-sm p-5 space-y-4">
          <div className="flex items-start gap-3">
            <StepBadge num={2} />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Crea la interfaz con botones y etiquetas del editor gráfico
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Arrastra desde el panel izquierdo (<strong>Cuadro de controles</strong>) un{' '}
                <strong>Frame</strong>, dos <strong>Etiquetas (Label)</strong> y tres{' '}
                <strong>Botones</strong>. Después selecciona cada control y ponle el{' '}
                <strong>Nombre</strong> exacto en <strong>Propiedades y Formularios</strong>: ese
                nombre será su <code className="font-mono text-blue-700">id</code> para jQuery.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Toolbox mockup */}
            <div className="lg:col-span-4 rounded-lg bg-slate-50 border border-slate-300 p-3 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Cuadro de controles
              </div>
              <div className="px-2.5 py-1.5 rounded border-2 border-rose-600 bg-rose-50 text-[11px] font-bold text-slate-900 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Square className="w-3.5 h-3.5 text-rose-600" />
                  Marco (Frame)
                </span>
                <IdTag id="fraTarjeta" />
              </div>
              <div className="px-2.5 py-1.5 rounded border-2 border-rose-600 bg-rose-50 text-[11px] font-bold text-slate-900 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-rose-600" />
                  Etiqueta (×2)
                </span>
                <IdTag id="lblContador" />
              </div>
              <div className="px-2.5 py-1.5 rounded border-2 border-rose-600 bg-rose-50 text-[11px] font-bold text-slate-900 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <MousePointerClick className="w-3.5 h-3.5 text-rose-600" />
                  Botón (×3)
                </span>
                <IdTag id="btnSumar" />
              </div>
              <div className="pt-1 flex justify-end">
                <ClickPointer text="2. Dibuja estos 6 controles" />
              </div>
            </div>

            {/* Canvas mockup with exact control IDs */}
            <div className="lg:col-span-8 rounded-lg bg-slate-200/80 border border-slate-300 p-4 flex flex-col items-center justify-center">
              <div className="w-full max-w-[360px] rounded-xl bg-slate-900 border-2 border-blue-900 p-4 pt-3 shadow-lg relative">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-blue-300">
                    Mi primer contador
                  </span>
                  <IdTag id="fraTarjeta" />
                </div>

                <div className="relative py-1 flex flex-col items-center">
                  <div className="text-5xl font-bold text-white tabular-nums">0</div>
                  <div className="mt-1">
                    <IdTag id="lblContador" />
                  </div>
                </div>

                <div className="mt-2 flex flex-col items-center gap-1">
                  <span className="text-[11px] text-slate-300">Pulsa +1 para empezar</span>
                  <IdTag id="lblEstado" />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="w-full py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white">
                      −1
                    </span>
                    <IdTag id="btnRestar" />
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <span className="w-full py-1.5 rounded-lg bg-blue-500 border border-blue-600 text-xs font-bold text-white">
                      +1 Clic
                    </span>
                    <IdTag id="btnSumar" />
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <span className="w-full py-1.5 rounded-lg bg-rose-950 border border-rose-900 text-xs font-semibold text-rose-200">
                      Reiniciar
                    </span>
                    <IdTag id="btnReiniciar" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Reference table */}
          <div className="rounded-lg border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2 px-3 font-semibold">Control</th>
                  <th className="py-2 px-3 font-semibold">Nombre (id)</th>
                  <th className="py-2 px-3 font-semibold">Texto inicial</th>
                  <th className="py-2 px-3 font-semibold">Estilo recomendado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {GRAPHICAL_CONTROLS_GUIDE.map((item) => (
                  <tr key={item.name} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 font-medium text-slate-700">{item.type}</td>
                    <td className="py-2 px-3 font-mono font-semibold text-blue-700">
                      {item.name}
                    </td>
                    <td className="py-2 px-3 text-slate-700">{item.text}</td>
                    <td className="py-2 px-3 text-slate-500">{item.hint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        {/* Step 3 — Add HtmlBlock solely for jQuery script */}
        <article className="rounded-xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-start gap-3">
            <StepBadge num={3} />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Añade un bloque HTML5 para guardar el script jQuery
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Como toda la interfaz visual ya está hecha con controles gráficos, añade un bloque{' '}
                <strong>HTML5</strong> pequeño debajo de la tarjeta (por ejemplo{' '}
                <code className="font-mono text-slate-800">htmLogica1</code>, 400 × 38 px). Ahí
                pegaremos el código jQuery que escucha los clics y actualiza las etiquetas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-lg border border-slate-300 bg-slate-200/70 p-3">
            <div className="md:col-span-4 rounded-md bg-white border border-slate-300 p-2.5 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Básicos
              </div>
              <div className="px-2 py-1 rounded text-[11px] text-slate-500 bg-slate-50">
                Etiqueta (Label)
              </div>
              <div className="px-2 py-1 rounded text-[11px] text-slate-500 bg-slate-50">Botón</div>
              <div className="px-2 py-1.5 rounded border-2 border-rose-600 bg-rose-50 text-[11px] font-bold text-slate-900 flex items-center justify-between gap-2 shadow-sm">
                <span className="flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-rose-600" />
                  HTML5
                </span>
                <ClickPointer text="3. Elige HTML5" />
              </div>
            </div>
            <div className="md:col-span-8 rounded-md bg-white border border-slate-300 p-3 flex flex-col items-center justify-center gap-2">
              <div className="w-full max-w-[320px] h-14 rounded-lg bg-slate-900/90 border border-blue-900 flex items-center justify-center text-[11px] text-blue-200 font-medium">
                Tarjeta del contador (fraTarjeta + Labels + Botones)
              </div>
              <div className="w-full max-w-[320px] h-9 rounded border border-dashed border-blue-500 bg-blue-50/70 flex items-center justify-center gap-2">
                <span className="text-[11px] font-mono font-bold text-blue-800">htmLogica1</span>
                <span className="text-[10px] text-slate-500">(aquí irá el script jQuery)</span>
              </div>
            </div>
          </div>
        </article>

        {/* Step 4 */}
        <article className="rounded-xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-start gap-3">
            <StepBadge num={4} />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Abre el editor HTML5 de <span className="font-mono text-blue-700">htmLogica1</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Haz <strong>doble clic</strong> sobre el bloque{' '}
                <code className="font-mono text-slate-800">htmLogica1</code> en el lienzo, o
                selecciónalo y pulsa <strong>Abrir editor HTML5...</strong> dentro del panel{' '}
                <strong>Propiedades y Formularios</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 rounded-lg border border-slate-300 bg-slate-50 p-4">
            <div className="px-6 py-3.5 rounded-lg border-2 border-dashed border-blue-500 bg-white flex flex-col items-center gap-1.5">
              <span className="text-xs font-mono font-semibold text-slate-700">htmLogica1</span>
              <ClickPointer text="Doble clic aquí" />
            </div>
            <span className="text-xs font-bold text-slate-400">O</span>
            <div className="px-4 py-3 rounded-lg bg-white border border-slate-300 flex flex-col items-center gap-1.5">
              <span className="px-3 py-1.5 rounded bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                <Code2 className="w-3.5 h-3.5" />
                Abrir editor HTML5...
              </span>
              <span className="text-[10px] text-slate-500">En Propiedades y Formularios</span>
            </div>
          </div>
        </article>

        {/* Step 5 — jQuery button & handler */}
        <article className="rounded-xl bg-white border-2 border-blue-200 shadow-sm p-5 space-y-4">
          <div className="flex items-start gap-3">
            <StepBadge num={5} />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pulsa <span className="font-mono text-blue-700">$() jQuery</span> y conéctalo con
                tus controles gráficos
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                En la barra superior del editor HTML5, haz clic en{' '}
                <strong>$() jQuery</strong> para insertar la plantilla inicial de{' '}
                <code className="font-mono text-slate-800">&lt;script&gt;</code>. Después
                sustitúyela por el bloque completo que escucha{' '}
                <code className="font-mono text-blue-700">#btnSumar</code>,{' '}
                <code className="font-mono text-blue-700">#btnRestar</code> y{' '}
                <code className="font-mono text-blue-700">#btnReiniciar</code> para modificar{' '}
                <code className="font-mono text-blue-700">#lblContador</code> y{' '}
                <code className="font-mono text-blue-700">#lblEstado</code>.
              </p>
            </div>
          </div>

          {/* Mini mockup of HTML5 editor toolbar highlighting $() jQuery */}
          <div className="rounded-lg border border-slate-300 bg-slate-100 p-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 min-w-max">
              <span className="px-2 py-1 rounded text-[11px] text-slate-500 bg-white/60">
                Tabla
              </span>
              <span className="px-2 py-1 rounded text-[11px] text-slate-500 bg-white/60 flex items-center gap-1">
                <Play className="w-3 h-3 text-red-500 fill-red-500" /> YouTube
              </span>
              <span className="w-px h-5 bg-slate-300 mx-0.5" />
              <span className="px-2 py-1 rounded text-[11px] text-slate-500 bg-white/60">
                Color
              </span>
              <span className="px-2 py-1 rounded text-[11px] text-slate-500 bg-white/60">
                Fondo
              </span>
              <span className="w-px h-5 bg-slate-300 mx-0.5" />
              <span className="px-2 py-1 rounded text-[11px] text-slate-500 bg-white/60 flex items-center gap-1">
                <Braces className="w-3 h-3 text-amber-700" /> Script JS
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded bg-white border-2 border-rose-600 shadow-md text-[11px] font-bold text-slate-900 flex items-center gap-1">
                  <span className="font-mono text-blue-700">$()</span> jQuery
                </span>
                <ClickPointer text="5. Inserta <script>" />
              </div>
            </div>
          </div>

          {/* Show what $() jQuery inserts first and what to replace it with */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            <div className="lg:col-span-5 rounded-lg border border-slate-300 bg-slate-950 overflow-hidden flex flex-col">
              <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-300 font-medium">
                A. Código inicial que se inserta
              </div>
              <pre className="p-3.5 text-[11px] leading-relaxed font-mono text-amber-300 overflow-x-auto flex-1">
                <code>{COUNTER_JQUERY_DEFAULT}</code>
              </pre>
              <div className="px-3 py-2 bg-slate-900/90 border-t border-slate-800 text-[10px] text-slate-400">
                Fíjate en la idea: cualquier control del diseñador se controla con{' '}
                <code className="text-slate-200">$(&quot;#NombreDelControl&quot;)</code>.
              </div>
            </div>

            <div className="lg:col-span-1 flex items-center justify-center text-blue-700">
              <ArrowRight className="w-5 h-5 rotate-90 lg:rotate-0" />
            </div>

            <div className="lg:col-span-6 rounded-lg border border-blue-400 bg-slate-950 overflow-hidden flex flex-col">
              <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
                <span className="text-[11px] text-blue-300 font-medium">
                  B. Sustitúyelo por el manejador completo
                </span>
                <CopyButton text={COUNTER_TUTORIAL_HTML_BLOCK} label="Copiar script" />
              </div>
              <pre className="p-3.5 text-[11px] leading-relaxed font-mono text-sky-300 overflow-x-auto flex-1 max-h-[360px]">
                <code>{COUNTER_TUTORIAL_HTML_BLOCK}</code>
              </pre>
            </div>
          </div>

          <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-950 leading-relaxed">
            <strong>¿Por qué usamos <code className="font-mono">$(function () {'{ ... }'})</code>?</strong>{' '}
            Porque asegura que jQuery espere a que todos los botones y etiquetas gráficos estén
            dibujados en la página antes de conectar sus eventos de clic, sin importar el orden en el
            que los creaste.
          </div>
        </article>

        {/* Step 6 */}
        <article className="rounded-xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-start gap-3">
            <StepBadge num={6} />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Aplica, prueba en Vista previa y publica
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Pulsa <strong>Aplicar HTML5</strong> en la esquina inferior derecha del editor y
                cambia a la pestaña <strong>Vista previa</strong> para probar tus botones gráficos en
                vivo. Cuando te guste el resultado, puedes usar <strong>Exportar ZIP</strong> o{' '}
                <strong>Publicar</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="px-3 py-1.5 rounded bg-blue-700 text-white font-semibold">
                Aplicar HTML5
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <span className="px-3 py-1.5 rounded bg-white border-2 border-rose-600 text-blue-800 font-semibold flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Vista previa
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <span className="px-3 py-1.5 rounded bg-emerald-700 text-white font-semibold flex items-center gap-1.5">
                <UploadCloud className="w-3.5 h-3.5" />
                Publicar
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onLoadExample(true)}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Cargar y probar ejemplo</span>
              </button>
              <button
                type="button"
                onClick={() => onLoadExample(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Rocket className="w-3.5 h-3.5 text-amber-400" />
                <span>Abrir en el diseñador</span>
              </button>
              <button
                type="button"
                onClick={onStartNewProject}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Empezar vacío</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'visualbasic-reloaded-instrucciones-llm.md',
                    buildLlmInstructionsMarkdown(),
                    'text/markdown;charset=utf-8',
                  )
                }
                className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                title="Descargar documentación completa en Markdown (.md) para generar archivos .ui con un LLM"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar instrucciones LLM</span>
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
