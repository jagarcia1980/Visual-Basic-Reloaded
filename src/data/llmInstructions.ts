import {
  FONT_OPTIONS,
  SIMPLE_TABLE_PRESETS,
  TOOLBOX_CATEGORIES,
  TOOLBOX_ITEMS,
  VARIANT_COLORS,
} from './controlsCatalog';
import {TEMPLATES} from './templates';

const CONTROL_DESCRIPTIONS: Record<string, string> = {
  Label: 'Etiqueta de texto estático o título.',
  TextBox: 'Campo de texto de una línea (`inputType`: `text`, `email`, `password`, `number`, `tel`, `url`).',
  TextArea: 'Área de texto multilínea para comentarios o descripciones.',
  CommandButton: 'Botón interactivo con icono Font Awesome y acción `onClickAction`.',
  Link: 'Enlace web (`href`), a página relativa, a marcador `#nombreMarcador` o a otro formulario (`actionTarget`). Admite `underline`, `hoverBackColor`, `hoverForeColor` y fondo/borde.',
  Image: 'Imagen desde URL externa o asset local (`src`). Puede actuar como enlace **invisible** (sin subrayado ni marca visual) mediante `href` o `actionTarget`.',
  Icon: 'Icono vectorial Font Awesome (`iconClass`, por ejemplo `fa-solid fa-star`).',
  Anchor: 'Marcador invisible de scroll en HTML5 (en diseño se muestra como línea teal discontinua). Su `name` sirve como destino `#nombre` en enlaces.',
  SimpleTable: 'Tabla HTML básica (independiente de `Table`/DataGrid). Sus columnas se ajustan automáticamente al contenido o a la cabecera si está vacía. Admite 8 temas (`tableStyle`) y CSS manual opcional (`tableHeaderCss`, `tableOddRowCss`, `tableEvenRowCss`).',
  HtmlBlock: 'Bloque libre de HTML5/CSS/JS/jQuery (`htmlContent`). Los `<script>` se difieren automáticamente para ejecutarse cuando el resto de controles ya están en el DOM.',
  PhoneInput: 'Campo de teléfono con formato automático (`+34 600 123 456` / `600 123 456`).',
  EmailInput: 'Campo de correo electrónico (`type="email"`).',
  AccountInput: 'Campo de cuenta bancaria / IBAN con agrupamiento de 4 caracteres.',
  AgeInput: 'Campo numérico acotado para edad (`min`, `max`, por defecto 0–120).',
  CheckBox: 'Casilla booleana (`checked`: `true`/`false`).',
  RadioButton: 'Botón de opción excluyente agrupado mediante `groupName`.',
  ComboBox: 'Lista desplegable `<select>` con opciones en `items` y valor seleccionado en `text`.',
  ListBox: 'Lista visible `<select size="4">`, o lista `<ul>` / `<ol>` si se define `listKind` (`"select"`, `"ul"`, `"ol"`). Solo en `ListBox` se pueden añadir `listUlCss` y `listOlCss`.',
  DateInput: 'Selector de fecha nativa HTML5 (`YYYY-MM-DD` guardado en `text`).',
  TimePicker: 'Selector de hora en **formato 24h** (`HH:MM` en `text`) implementado como `<select>` para garantizar intervalos exactos de `10`, `15` o `30` minutos (`step`).',
  ColorPicker: 'Selector de color nativo (`<input type="color">`) con código hexadecimal mostrado al lado. El valor `#rrggbb` se guarda en `text`.',
  Range: 'Deslizador numérico (`min`, `max`, `step`, `value`).',
  Toggle: 'Interruptor booleano estilizado (`checked`).',
  Frame: 'Contenedor `<fieldset>` con título `<legend>` (`text`). Suele tener `zIndex` menor que sus controles hijos.',
  Card: 'Tarjeta resumen con icono (`iconClass`), título (`text`), valor/subtítulo (`subText`) y `variant`.',
  Product: 'Tarjeta de producto Bootstrap con imagen (`src`, `productImageId`), categoría (`subText`), título (`text`), descripción (`productDescription`), características (`items`), botón principal (`productPrimaryBtn`, `productPrimaryBtnId`) y desplegable de detalles técnicos (`productDetailsBtn`, `productDetailsBtnId`, `productDetailsTitle`, `productDetailsText`).',
  Alert: 'Banner de aviso con icono y `variant`.',
  Badge: 'Etiqueta/insignia compacta de estado (`variant`).',
  ProgressBar: 'Barra de progreso (`min`, `max`, `value`, `variant`).',
  Table: 'DataGrid avanzado vinculado a una entidad de datos (`dataEntity`), carga automática (`dataRefreshOnLoad`), columnas (`columns`), filas (`rows`) y botones de editar/borrar fila (`showRowActions`, `editFormTarget`).',
  Divider: 'Línea divisoria horizontal.',
};

const EXAMPLE_MINIMAL_UI = {
  format: 'visualform-ui',
  version: '2.0',
  projectName: 'EjemploBasico',
  updatedAt: '2026-12-23T12:00:00.000Z',
  libraries: {
    tailwind: true,
    bootstrap: true,
    jquery: true,
    fontawesome: true,
  },
  storage: {
    provider: 'jsonstorage',
    mode: 'auto',
    apiKey: '',
    collections: {},
  },
  assets: {},
  activeFormId: 'frm_principal',
  forms: [
    {
      id: 'frm_principal',
      form: {
        name: 'frmPrincipal',
        caption: 'Saludo rápido',
        pageTitle: 'Saludo rápido',
        width: 720,
        height: 420,
        backColor: '#f8fafc',
        pageBackground: '#e2e8f0',
        titleBarColor: '#0f172a',
        titleTextColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderRadius: 10,
        fullScreen: false,
        showHeader: true,
        headerTitle: 'Mi primera app',
        headerSubtitle: 'Creada con formato .ui',
        headerImage: '',
        headerBgColor: '#0f172a',
        headerTextColor: '#ffffff',
        headerHeight: 68,
        showTitleBar: false,
        showWindowButtons: true,
        showStatusBar: false,
        statusBarText: 'Listo',
        gridSize: 10,
        snapToGrid: true,
        showGrid: true,
        exportMode: 'responsive-scaled',
        fontFamily: 'DM Sans',
      },
      controls: [
        {
          id: 'ctl_lbl_titulo',
          name: 'lblTitulo',
          type: 'Label',
          left: 40,
          top: 32,
          width: 300,
          height: 30,
          zIndex: 1,
          text: 'Reserva rápida',
          backColor: 'transparent',
          foreColor: '#0f172a',
          borderColor: 'transparent',
          borderWidth: 0,
          borderRadius: 0,
          opacity: 1,
          shadow: 'none',
          fontFamily: 'DM Sans',
          fontSize: 20,
          fontWeight: '700',
          textAlign: 'left',
          variant: 'primary',
          enabled: true,
          visible: true,
          onClickAction: 'none',
        },
        {
          id: 'ctl_txt_nombre',
          name: 'txtNombre',
          type: 'TextBox',
          left: 40,
          top: 84,
          width: 260,
          height: 38,
          zIndex: 2,
          text: '',
          placeholder: 'Tu nombre...',
          inputType: 'text',
          backColor: '#ffffff',
          foreColor: '#0f172a',
          borderColor: '#cbd5e1',
          borderWidth: 1,
          borderRadius: 6,
          opacity: 1,
          shadow: 'none',
          fontFamily: 'DM Sans',
          fontSize: 13,
          fontWeight: '400',
          textAlign: 'left',
          variant: 'primary',
          enabled: true,
          visible: true,
          required: true,
          onClickAction: 'none',
        },
        {
          id: 'ctl_hor_cita',
          name: 'horCita',
          type: 'TimePicker',
          left: 320,
          top: 84,
          width: 140,
          height: 38,
          zIndex: 3,
          text: '10:30',
          step: 15,
          backColor: '#ffffff',
          foreColor: '#0f172a',
          borderColor: '#cbd5e1',
          borderWidth: 1,
          borderRadius: 6,
          opacity: 1,
          shadow: 'none',
          fontFamily: 'DM Sans',
          fontSize: 13,
          fontWeight: '400',
          textAlign: 'left',
          variant: 'primary',
          enabled: true,
          visible: true,
          onClickAction: 'none',
        },
        {
          id: 'ctl_clr_tema',
          name: 'clrTema',
          type: 'ColorPicker',
          left: 480,
          top: 84,
          width: 160,
          height: 38,
          zIndex: 4,
          text: '#1d4ed8',
          backColor: '#ffffff',
          foreColor: '#0f172a',
          borderColor: '#cbd5e1',
          borderWidth: 1,
          borderRadius: 6,
          opacity: 1,
          shadow: 'none',
          fontFamily: 'DM Sans',
          fontSize: 13,
          fontWeight: '400',
          textAlign: 'left',
          variant: 'primary',
          enabled: true,
          visible: true,
          onClickAction: 'none',
        },
        {
          id: 'ctl_cmd_saludar',
          name: 'cmdSaludar',
          type: 'CommandButton',
          left: 40,
          top: 148,
          width: 170,
          height: 40,
          zIndex: 5,
          text: 'Confirmar',
          backColor: '#1d4ed8',
          foreColor: '#ffffff',
          borderColor: '#1e40af',
          borderWidth: 1,
          borderRadius: 6,
          opacity: 1,
          shadow: 'sm',
          fontFamily: 'DM Sans',
          fontSize: 13,
          fontWeight: '600',
          textAlign: 'center',
          variant: 'primary',
          iconClass: 'fa-solid fa-check',
          enabled: true,
          visible: true,
          onClickAction: 'customJs',
          customJs:
            "const nombre = $('#txtNombre').val() || 'invitado';\nconst hora = $('#horCita').val();\nconst color = $('#clrTema').val();\n$('#lblResultado').text('Reserva de ' + nombre + ' a las ' + hora).css('color', color);",
        },
        {
          id: 'ctl_lbl_resultado',
          name: 'lblResultado',
          type: 'Label',
          left: 40,
          top: 210,
          width: 480,
          height: 30,
          zIndex: 6,
          text: 'Esperando confirmación...',
          backColor: 'transparent',
          foreColor: '#475569',
          borderColor: 'transparent',
          borderWidth: 0,
          borderRadius: 0,
          opacity: 1,
          shadow: 'none',
          fontFamily: 'DM Sans',
          fontSize: 14,
          fontWeight: '600',
          textAlign: 'left',
          variant: 'primary',
          enabled: true,
          visible: true,
          onClickAction: 'none',
        },
      ],
    },
  ],
};

const EXAMPLE_MULTIFORM_TABLE_UI = {
  format: 'visualform-ui',
  version: '2.0',
  projectName: 'DemoMultiform',
  updatedAt: '2026-12-23T12:00:00.000Z',
  libraries: {tailwind: true, bootstrap: true, jquery: true, fontawesome: true},
  storage: {provider: 'jsonstorage', mode: 'auto', apiKey: '', collections: {}},
  assets: {},
  activeFormId: 'frm_inicio',
  forms: [
    {
      id: 'frm_inicio',
      form: {
        name: 'frmInicio',
        caption: 'Inicio',
        pageTitle: 'Inicio',
        width: 800,
        height: 460,
        backColor: '#ffffff',
        pageBackground: '#f1f5f9',
        titleBarColor: '#0f172a',
        titleTextColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderRadius: 8,
        fullScreen: false,
        showHeader: true,
        headerTitle: 'Panel de Horarios',
        headerSubtitle: 'Navegación entre formularios y tabla básica',
        headerImage: '',
        headerBgColor: '#1e293b',
        headerTextColor: '#ffffff',
        headerHeight: 68,
        showTitleBar: false,
        showWindowButtons: false,
        showStatusBar: false,
        statusBarText: '',
        gridSize: 10,
        snapToGrid: true,
        showGrid: true,
        exportMode: 'responsive-scaled',
        fontFamily: 'DM Sans',
      },
      controls: [
        {
          id: 'ctl_tba_1',
          name: 'tbaHorarios',
          type: 'SimpleTable',
          left: 40,
          top: 40,
          width: 460,
          height: 170,
          zIndex: 1,
          text: 'Horarios',
          columns: ['Servicio', 'Inicio', 'Fin', 'Estado'],
          rows: [
            ['Atención general', '09:00', '14:00', 'Abierto'],
            ['Soporte técnico', '15:30', '19:45', 'Abierto'],
            ['Guardia nocturna', '22:00', '23:30', 'Solo cita'],
          ],
          tableStyle: 'modern-blue',
          tableHeaderCss: 'letter-spacing: 0.04em; text-transform: uppercase; font-size: 11px;',
          tableEvenRowCss: 'background: #eff6ff;',
          backColor: '#ffffff',
          foreColor: '#0f172a',
          borderColor: '#93c5fd',
          borderWidth: 1,
          borderRadius: 6,
          opacity: 1,
          shadow: 'sm',
          fontFamily: 'DM Sans',
          fontSize: 13,
          fontWeight: '400',
          textAlign: 'left',
          variant: 'primary',
          enabled: true,
          visible: true,
          onClickAction: 'none',
        },
        {
          id: 'ctl_cmd_ir',
          name: 'cmdIrContacto',
          type: 'CommandButton',
          left: 40,
          top: 240,
          width: 210,
          height: 40,
          zIndex: 2,
          text: 'Ir a Contacto',
          backColor: '#047857',
          foreColor: '#ffffff',
          borderColor: '#065f46',
          borderWidth: 1,
          borderRadius: 6,
          opacity: 1,
          shadow: 'none',
          fontFamily: 'DM Sans',
          fontSize: 13,
          fontWeight: '600',
          textAlign: 'center',
          variant: 'success',
          iconClass: 'fa-solid fa-arrow-right',
          enabled: true,
          visible: true,
          onClickAction: 'openForm',
          actionTarget: 'frmContacto',
        },
      ],
    },
    {
      id: 'frm_contacto',
      form: {
        name: 'frmContacto',
        caption: 'Contacto',
        pageTitle: 'Contacto',
        width: 800,
        height: 460,
        backColor: '#f8fafc',
        pageBackground: '#f1f5f9',
        titleBarColor: '#0f172a',
        titleTextColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderRadius: 8,
        fullScreen: false,
        showHeader: true,
        headerTitle: 'Contacto',
        headerSubtitle: 'Vuelve al inicio cuando quieras',
        headerImage: '',
        headerBgColor: '#047857',
        headerTextColor: '#ffffff',
        headerHeight: 68,
        showTitleBar: false,
        showWindowButtons: false,
        showStatusBar: false,
        statusBarText: '',
        gridSize: 10,
        snapToGrid: true,
        showGrid: true,
        exportMode: 'responsive-scaled',
        fontFamily: 'DM Sans',
      },
      controls: [
        {
          id: 'ctl_cmd_volver',
          name: 'cmdVolver',
          type: 'CommandButton',
          left: 40,
          top: 40,
          width: 170,
          height: 40,
          zIndex: 1,
          text: 'Volver a Inicio',
          backColor: '#334155',
          foreColor: '#ffffff',
          borderColor: '#1e293b',
          borderWidth: 1,
          borderRadius: 6,
          opacity: 1,
          shadow: 'none',
          fontFamily: 'DM Sans',
          fontSize: 13,
          fontWeight: '600',
          textAlign: 'center',
          variant: 'secondary',
          iconClass: 'fa-solid fa-arrow-left',
          enabled: true,
          visible: true,
          onClickAction: 'openForm',
          actionTarget: 'frmInicio',
        },
      ],
    },
  ],
};

export function buildLlmInstructionsMarkdown(): string {
  const catalogSections = TOOLBOX_CATEGORIES.map((category) => {
    const items = TOOLBOX_ITEMS.filter((it) => it.category === category);
    const rows = items
      .map((it) => {
        const desc = CONTROL_DESCRIPTIONS[it.type] || '';
        return `| \`${it.type}\` | ${it.label} | \`${it.prefix}\` | ${it.defaultWidth}×${it.defaultHeight} | ${desc} |`;
      })
      .join('\n');
    return `### ${category}

| \`type\` | Nombre en editor | Prefijo sugerido | Tamaño inicial (px) | Función |
| :--- | :--- | :--- | :--- | :--- |
${rows}`;
  }).join('\n\n');

  const tablePresetsList = Object.entries(SIMPLE_TABLE_PRESETS)
    .map(([key, preset]) => `- \`"${key}"\` — ${preset.label}`)
    .join('\n');

  const variantList = Object.keys(VARIANT_COLORS)
    .map((v) => `\`"${v}"\``)
    .join(', ');

  const fontsList = FONT_OPTIONS.map((f) => `\`"${f}"\``).join(', ');

  const counterPreset = TEMPLATES.find((t) => t.id === 'contador-jquery');
  const counterDoc = counterPreset ? counterPreset.create() : null;
  const sanitizedCounterDoc = counterDoc
    ? {
        ...counterDoc,
        storage: {
          ...counterDoc.storage,
          apiKey: '',
          collections: {},
        },
      }
    : null;
  const counterExampleSection = sanitizedCounterDoc
    ? `---

## 8. Ejemplo 3 — Contador de clics del Tutorial (\`Frame\`, \`Label\`, \`CommandButton\` y jQuery en \`HtmlBlock\`)

Este es exactamente el ejemplo oficial del **Tutorial** de VisualBasic Reloaded. Demuestra cómo combinar controles gráficos (\`Frame\`, \`Label\`, \`CommandButton\` con \`onClickAction: "none"\`) y conectar su lógica de clics desde un bloque \`HtmlBlock\` usando \`$(function () { ... });\`:

\`\`\`json
${JSON.stringify(sanitizedCounterDoc, null, 2)}
\`\`\`
`
    : '';

  return `# Guía para LLMs — Generación de archivos \`.ui\` para VisualBasic Reloaded

> **Objetivo de este documento:** proporcionar a cualquier modelo de lenguaje (LLM) toda la especificación necesaria para generar archivos JSON con extensión \`.ui\` **100 % compatibles** con el editor **VisualBasic Reloaded**, listos para importarse con el botón **Abrir .ui** o pegarse en la pestaña **Archivo .ui**.

---

## 1. ¿Qué es VisualBasic Reloaded?

**VisualBasic Reloaded** es un editor visual de aplicaciones web inspirado en la sencillez de Visual Basic 6:

1. El usuario diseña **uno o varios formularios** arrastrando controles sobre un lienzo con coordenadas absolutas (\`left\`, \`top\`, \`width\`, \`height\`).
2. Todo el proyecto se guarda en un único archivo **JSON** con extensión **\`.ui\`** (formato \`"visualform-ui"\`, versión \`"2.0"\`).
3. El editor compila automáticamente cada formulario a **HTML5 autónomo** (con soporte opcional por CDN para **Tailwind CSS**, **Bootstrap 5**, **jQuery** y **Font Awesome 6**), genera una **Vista previa en vivo**, permite **Exportar ZIP** (un \`.html\` por formulario + imágenes locales) y **Publicar por FTP**.
4. También incluye **inferencia automática de datos**: a partir del nombre del formulario (\`frmClientes\` → entidad \`Clientes\`) y del prefijo de 3 letras de cada control de entrada (\`txtNombre\` → campo \`Nombre\`), genera formularios CRUD funcionales y almacenamiento JSON (JSONBin.io → JsonStorage.net → JsonStorage.com → FTP).

---

## 2. Catálogo completo de controles

Usa exactamente el valor de la columna \`type\`. Cada control debe tener un \`id\` único y un \`name\` único dentro de su formulario (el \`name\` también se usa como atributo \`id\` en el HTML generado, por lo que desde jQuery se accede con \`$("#" + name)\`).

${catalogSections}

---

## 3. Propiedades de cada control (\`ControlItem\`)

### 3.1 Propiedades comunes (obligatorias o recomendadas)

| Propiedad | Tipo | Por defecto | Descripción |
| :--- | :--- | :--- | :--- |
| \`id\` | \`string\` | único | Identificador interno único (ej. \`"ctl_btn_1"\`). |
| \`name\` | \`string\` | único | Identificador VB6 y \`id\` DOM en HTML5 (sin espacios, ej. \`"cmdGuardar"\`). |
| \`type\` | \`ControlType\` | — | Uno de los valores exactos de la tabla de la sección 2. |
| \`left\`, \`top\` | \`number\` | \`0\` | Posición X e Y en píxeles dentro del formulario. |
| \`width\`, \`height\` | \`number\` | según control | Ancho y alto en píxeles. |
| \`zIndex\` | \`number\` | \`1\` | Orden de apilado. Usa valores bajos (\`0\`–\`1\`) para \`Frame\` y mayores para sus hijos. |
| \`text\` | \`string\` | \`""\` | Texto visible, etiqueta o valor por defecto (según el tipo de control). |
| \`backColor\` | \`string\` | \`"transparent"\` | Color CSS hex (\`"#ffffff"\`) o \`"transparent"\`. |
| \`foreColor\` | \`string\` | \`"#0f172a"\` | Color del texto o icono. |
| \`borderColor\` | \`string\` | \`"#cbd5e1"\` | Color del borde. |
| \`borderWidth\` | \`number\` | \`0\` o \`1\` | Grosor del borde en px. |
| \`borderRadius\` | \`number\` | \`6\` | Radio de esquina en px. |
| \`opacity\` | \`number\` | \`1\` | Opacidad entre \`0\` y \`1\`. |
| \`shadow\` | \`string\` | \`"none"\` | \`"none"\` \\| \`"sm"\` \\| \`"md"\` \\| \`"lg"\`. |
| \`fontFamily\` | \`string\` | \`"DM Sans"\` | Opciones recomendadas: ${fontsList}. |
| \`fontSize\` | \`number\` | \`13\` | Tamaño de fuente en px. |
| \`fontWeight\` | \`string\` | \`"400"\` | \`"400"\` \\| \`"500"\` \\| \`"600"\` \\| \`"700"\`. |
| \`textAlign\` | \`string\` | \`"left"\` | \`"left"\` \\| \`"center"\` \\| \`"right"\`. |
| \`variant\` | \`VariantStyle\` | \`"primary"\` | Uno de: ${variantList}. |
| \`enabled\` | \`boolean\` | \`true\` | Si es \`false\`, el control se renderiza deshabilitado y bloquea clics en botones. |
| \`visible\` | \`boolean\` | \`true\` | Si es \`false\`, permanece oculto (útil para alternar con \`toggleVisible\`). |
| \`locked\` | \`boolean\` | \`false\` | Bloquea mover/redimensionar el control solo en el diseñador. |
| \`customClass\` | \`string\` | \`""\` | Clases CSS adicionales (Bootstrap/Tailwind/propias). |
| \`customCss\` | \`string\` | \`""\` | Declaraciones CSS opcionales para estado normal (ej. \`"transition: transform 0.3s;"\`). |
| \`customHoverCss\` | \`string\` | \`""\` | Declaraciones CSS opcionales en \`:hover\` (ej. \`"transform: scale(1.2);"\`). |
| \`onClickAction\` | \`OnClickAction\` | \`"none"\` | Acción del botón (ver sección 4). |

### 3.2 Propiedades específicas por control

- **\`TextBox\`**: \`placeholder\`, \`inputType\` (\`"text"\` | \`"email"\` | \`"password"\` | \`"number"\` | \`"tel"\` | \`"url"\`), \`required\` (\`boolean\`).
- **\`PhoneInput\`, \`EmailInput\`, \`AccountInput\`, \`TextArea\`**: \`placeholder\`, \`required\`, \`iconClass\` (opcional).
- **\`AgeInput\`**: \`placeholder\`, \`min\` (\`number\`), \`max\` (\`number\`), \`required\`.
- **\`CommandButton\`**: \`iconClass\`, \`onClickAction\`, \`actionMessage\`, \`actionTarget\`, \`href\`, \`emailTo\`, \`emailSubject\`, \`emailBody\`, \`customJs\`.
- **\`Link\`**: \`href\` (URL externa, página relativa o \`"#nombreMarcador"\`), \`actionTarget\` (nombre de otro formulario para abrirlo), \`underline\` (\`boolean\`, por defecto \`true\`), \`hoverForeColor\` (\`string\`), \`hoverBackColor\` (\`string\`).
- **\`Image\`**: \`src\` (URL o nombre de asset en \`doc.assets\`), \`alt\`, \`href\` (opcional: URL, página relativa o \`"#marcador"\` — **sin subrayado ni marca visual**), \`actionTarget\` (opcional: nombre de otro formulario).
- **\`Icon\`**: \`iconClass\` (clase Font Awesome).
- **\`Anchor\`**: \`name\` (será el destino \`#name\`), \`text\` (nota visible solo en diseño; en HTML5 es invisible).
- **\`CheckBox\` / \`Toggle\`**: \`checked\` (\`boolean\`).
- **\`RadioButton\`**: \`groupName\` (\`string\`), \`checked\` (\`boolean\`).
- **\`ComboBox\`**: \`items\` (\`string[]\`), \`text\` (opción seleccionada por defecto), \`required\`.
- **\`ListBox\`**: \`items\` (\`string[]\`), \`text\` (seleccionada si es \`select\`), \`listKind\` (\`"select"\` | \`"ul"\` | \`"ol"\`), \`listUlCss\` (CSS opcional exclusivo para \`<ul>\`), \`listOlCss\` (CSS opcional exclusivo para \`<ol>\`).
- **\`DateInput\`**: \`text\` en formato \`"YYYY-MM-DD"\`, \`required\`.
- **\`TimePicker\`**: \`text\` en formato 24h \`"HH:MM"\` (ej. \`"10:45"\`, \`"22:50"\`, \`"23:30"\`), \`step\` (\`10\` | \`15\` | \`30\`, minutos entre opciones), \`required\`.
- **\`ColorPicker\`**: \`text\` en formato hexadecimal \`"#rrggbb"\` (ej. \`"#1d4ed8"\`).
- **\`Range\` / \`ProgressBar\`**: \`min\`, \`max\`, \`step\` (solo \`Range\`), \`value\` (\`number\`).
- **\`Card\`**: \`text\` (título), \`subText\` (cifra/subtítulo), \`iconClass\`, \`variant\`.
- **\`Product\`**: \`src\`, \`alt\`, \`text\` (título), \`subText\` (categoría), \`productDescription\`, \`items\` (lista de características), \`productImageId\`, \`productPrimaryBtn\`, \`productPrimaryBtnId\`, \`productDetailsBtn\`, \`productDetailsBtnId\`, \`productDetailsTitle\`, \`productDetailsText\`.
- **\`Table\` (DataGrid)**: \`columns\` (\`string[]\`), \`rows\` (\`string[][]\`), \`dataEntity\` (\`string\`), \`dataRefreshOnLoad\` (\`boolean\`), \`showRowActions\` (\`boolean\`), \`editFormTarget\` (\`string\`).
- **\`SimpleTable\` (Tabla básica)**: \`columns\` (\`string[]\`), \`rows\` (\`string[][]\`), \`tableStyle\` (uno de los temas de abajo), \`tableHeaderCss\`, \`tableOddRowCss\`, \`tableEvenRowCss\`.
  - Temas válidos de \`tableStyle\`:
${tablePresetsList}
- **\`HtmlBlock\`**: \`htmlContent\` (HTML5/CSS/JS arbitrario).

---

## 4. Cómo funcionan las interacciones entre controles

### 4.1 Acciones declarativas de \`CommandButton\` (\`onClickAction\`)

| Valor | Qué hace | Propiedades relacionadas |
| :--- | :--- | :--- |
| \`"none"\` | Sin acción automática (ideal si se controla desde un \`HtmlBlock\` con jQuery). | — |
| \`"saveRecord"\` | Valida campos obligatorios, lee todos los inputs del formulario y guarda un registro JSON en la entidad inferida del formulario. | \`actionMessage\` |
| \`"loadRecords"\` | Descarga registros y rellena el DataGrid destino. | \`actionTarget\` (nombre del \`Table\`) |
| \`"openForm"\` | Navega a otro formulario del mismo proyecto (usa \`vfOpenForm\` en vista previa y \`NombreFormulario.html\` al exportar). | \`actionTarget\` (propiedad \`form.name\` del destino) |
| \`"alert"\` | Muestra un aviso visual (toast). | \`actionMessage\` |
| \`"validateForm"\` | Comprueba todos los campos con \`required: true\`. | \`actionMessage\` |
| \`"resetForm"\` | Limpia todos los campos de entrada del formulario. | — |
| \`"toggleVisible"\` | Muestra u oculta otro control. | \`actionTarget\` (propiedad \`name\` del control) |
| \`"openUrl"\` | Abre una URL externa o página relativa. | \`href\` |
| \`"sendEmail"\` | Abre enlace \`mailto:\`. | \`emailTo\`, \`emailSubject\`, \`emailBody\` |
| \`"customJs"\` | Ejecuta JavaScript / jQuery al hacer clic en el botón. | \`customJs\` |

### 4.2 Acceso desde jQuery / JavaScript

Cada control gráfico se exporta al HTML con su \`name\` como \`id\` real del elemento (\`#txtNombre\`, \`#cmdSaludar\`, \`#lblResultado\`, \`#horCita\`, \`#clrTema\`, etc.):

- Leer o escribir inputs (\`TextBox\`, \`ComboBox\`, \`DateInput\`, \`TimePicker\`, \`ColorPicker\`, \`Range\`, etc.): \`$('#txtNombre').val()\` / \`$('#horCita').val()\`.
- Leer/escribir texto de etiquetas o botones: \`$('#lblResultado').text('Hola')\` / \`$('#cmd1').text('Listo')\`.
- Desactivar un botón en tiempo de ejecución: \`document.getElementById('cmd1').disabled = true;\`.
- En un \`HtmlBlock\`, envuelve siempre el código jQuery en \`$(function () { ... });\` para esperar a que todos los controles existan en el DOM.

### 4.3 Navegación entre formularios y marcadores

- **Entre formularios:** usa \`form.name\` (por ejemplo \`"frmContacto"\`) en \`actionTarget\` de un \`CommandButton\` (\`onClickAction: "openForm"\`), \`Link\` o \`Image\`. El archivo HTML generado será \`frmContacto.html\`.
- **Scroll suave a marcador:** coloca un control \`Anchor\` con \`name: "mrcPrecios"\` y apunta un \`Link\` o \`Image\` con \`href: "#mrcPrecios"\`.

### 4.4 Reglas de inferencia de datos (prefijos VB6)

- El nombre de la entidad sale de quitar las 3 primeras letras a \`form.name\`: \`frmClientes\` → \`Clientes\`.
- El nombre de cada campo sale de quitar las 3 primeras letras a \`control.name\`: \`txtNombre\` → \`Nombre\`.
- Prefijos de tipo: \`chk\`/\`tgl\`/\`opt\` → booleano · \`num\`/\`eda\`/\`rng\` → numero · \`dat\`/\`fec\` → fecha · \`tel\` → telefono · \`ema\`/\`eml\` → email · \`iba\`/\`ccc\`/\`cue\` → cuenta · \`txt\`/\`txa\`/\`cbo\`/\`lst\`/\`hor\`/\`clr\` → texto.

---

## 5. Estructura del archivo \`.ui\` (JSON v2.0)

El editor lee y guarda un objeto JSON con esta raíz:

\`\`\`json
{
  "format": "visualform-ui",
  "version": "2.0",
  "projectName": "MiProyecto",
  "updatedAt": "2026-12-23T12:00:00.000Z",
  "libraries": {
    "tailwind": true,
    "bootstrap": true,
    "jquery": true,
    "fontawesome": true
  },
  "storage": {
    "provider": "jsonstorage",
    "mode": "auto",
    "apiKey": "",
    "collections": {}
  },
  "assets": {},
  "activeFormId": "frm_principal",
  "forms": [
    {
      "id": "frm_principal",
      "form": {
        "name": "frmPrincipal",
        "caption": "Título del formulario",
        "pageTitle": "Título de la pestaña",
        "width": 960,
        "height": 540,
        "backColor": "#f8fafc",
        "pageBackground": "#e2e8f0",
        "titleBarColor": "#0f172a",
        "titleTextColor": "#ffffff",
        "borderColor": "#cbd5e1",
        "borderRadius": 10,
        "fullScreen": false,
        "showHeader": true,
        "headerTitle": "Encabezado",
        "headerSubtitle": "Subtítulo opcional",
        "headerImage": "",
        "headerBgColor": "#0f172a",
        "headerTextColor": "#ffffff",
        "headerHeight": 68,
        "showTitleBar": false,
        "showWindowButtons": true,
        "showStatusBar": false,
        "statusBarText": "Listo",
        "gridSize": 10,
        "snapToGrid": true,
        "showGrid": true,
        "exportMode": "responsive-scaled",
        "fontFamily": "DM Sans"
      },
      "controls": []
    }
  ]
}
\`\`\`

### Modos de exportación (\`form.exportMode\`)
- \`"responsive-scaled"\` (recomendado): conserva el diseño exacto escalando proporcionalmente al ancho disponible.
- \`"fixed"\`: tamaño fijo en píxeles.
- \`"bootstrap-flow"\`: flujo apilado responsive con Bootstrap.

### Reglas críticas para evitar errores al importar
1. Devuelve **únicamente JSON válido** (sin comentarios \`//\` ni comas finales).
2. \`format\` debe ser \`"visualform-ui"\` y \`version\` debe ser \`"2.0"\`.
3. \`forms\` debe ser un array no vacío y \`activeFormId\` debe coincidir con el \`id\` de uno de sus formularios.
4. No superpongas controles innecesariamente; calcula \`left\`, \`top\`, \`width\` y \`height\` dentro de \`form.width\` × \`form.height\`.
5. No inventes valores para \`type\`, \`onClickAction\`, \`variant\` ni \`tableStyle\`; usa exactamente los listados aquí.
6. Mantén \`assets: {}\` y \`storage.apiKey: ""\` (salvo que el usuario te proporcione credenciales reales; nunca inventes claves).

---

## 6. Ejemplo 1 — Formulario único con Hora 24h, Selector de Color y JS

Guarda este JSON como \`ejemplo_basico.ui\` e impórtalo con **Abrir .ui**:

\`\`\`json
${JSON.stringify(EXAMPLE_MINIMAL_UI, null, 2)}
\`\`\`

---

## 7. Ejemplo 2 — Proyecto multipágina con Tabla básica (\`SimpleTable\`)

Este ejemplo contiene dos formularios (\`frmInicio\` y \`frmContacto\`) enlazados mediante \`openForm\` y una tabla básica con tema \`modern-blue\` y CSS personalizado:

\`\`\`json
${JSON.stringify(EXAMPLE_MULTIFORM_TABLE_UI, null, 2)}
\`\`\`

${counterExampleSection}
---

## ${sanitizedCounterDoc ? '9' : '8'}. Prompt rápido recomendado para pedirle interfaces a tu LLM

> *"Usando la especificación de VisualBasic Reloaded adjunta, genera un archivo JSON \`.ui\` completo y válido (formato \`visualform-ui\` v2.0) que pueda importar directamente. Quiero una aplicación llamada **[NOMBRE]** con **[N]** formularios que incluya: **[describe los controles, estilos y acciones]**. Devuelve solo el bloque JSON listo para guardar como \`.ui\`."*
`;
}
