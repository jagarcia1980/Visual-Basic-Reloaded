export type ControlType =
  | 'Label'
  | 'TextBox'
  | 'PhoneInput'
  | 'AccountInput'
  | 'EmailInput'
  | 'AgeInput'
  | 'TextArea'
  | 'CommandButton'
  | 'Link'
  | 'Image'
  | 'Icon'
  | 'Anchor'
  | 'CheckBox'
  | 'RadioButton'
  | 'ComboBox'
  | 'ListBox'
  | 'DateInput'
  | 'TimePicker'
  | 'ColorPicker'
  | 'Range'
  | 'Toggle'
  | 'Frame'
  | 'Card'
  | 'Product'
  | 'Alert'
  | 'Badge'
  | 'ProgressBar'
  | 'Table'
  | 'SimpleTable'
  | 'Divider'
  | 'HtmlBlock';

export type VariantStyle =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'light'
  | 'dark'
  | 'outline';

export type ExportMode = 'responsive-scaled' | 'fixed' | 'bootstrap-flow';

export type SimpleTableStyle =
  | 'classic'
  | 'modern-blue'
  | 'slate-dark'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'minimal'
  | 'bordered';

export type OnClickAction =
  | 'none'
  | 'alert'
  | 'toggleVisible'
  | 'validateForm'
  | 'resetForm'
  | 'openUrl'
  | 'openForm'
  | 'sendEmail'
  | 'saveRecord'
  | 'loadRecords'
  | 'customJs';

export type FieldDataType =
  | 'texto'
  | 'booleano'
  | 'numero'
  | 'fecha'
  | 'telefono'
  | 'email'
  | 'cuenta';

export interface LibraryConfig {
  tailwind: boolean;
  bootstrap: boolean;
  jquery: boolean;
  fontawesome: boolean;
}

export type StorageMode = 'auto' | 'jsonstorage' | 'jsonbin' | 'jsonstorage_com' | 'ftp';

export interface StorageCollectionRef {
  uri: string;
  userId?: string;
  itemId?: string;
  fallbackUri?: string;
  fallbackBinId?: string;
  jsComId?: string;
  jsComUrl?: string;
  jsComKey?: string;
  ftpFile?: string;
  ftpUrl?: string;
  lastProvider?: 'jsonstorage' | 'jsonbin' | 'jsonstorage_com' | 'ftp';
  updatedAt?: string;
}

export interface StorageConfig {
  provider: 'jsonstorage';
  mode?: StorageMode;
  apiKey: string;
  fallbackProvider?: 'jsonbin';
  fallbackApiKey?: string;
  collections: Record<string, StorageCollectionRef>;
}

export interface FormConfig {
  name: string;
  caption: string;
  pageTitle: string;
  width: number;
  height: number;
  backColor: string;
  pageBackground: string;
  titleBarColor: string;
  titleTextColor: string;
  borderColor: string;
  borderRadius: number;
  fullScreen: boolean;
  showHeader: boolean;
  headerTitle: string;
  headerSubtitle: string;
  headerImage: string;
  headerBgColor: string;
  headerTextColor: string;
  headerHeight: number;
  showTitleBar: boolean;
  showWindowButtons: boolean;
  showStatusBar: boolean;
  statusBarText: string;
  gridSize: number;
  snapToGrid: boolean;
  showGrid: boolean;
  exportMode: ExportMode;
  fontFamily: string;
}

export interface ControlItem {
  id: string;
  name: string;
  type: ControlType;
  left: number;
  top: number;
  width: number;
  height: number;
  zIndex: number;
  text: string;
  subText?: string;
  placeholder?: string;
  inputType?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  backColor: string;
  foreColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  opacity: number;
  shadow: 'none' | 'sm' | 'md' | 'lg';
  fontFamily: string;
  fontSize: number;
  fontWeight: '400' | '500' | '600' | '700';
  textAlign: 'left' | 'center' | 'right';
  variant: VariantStyle;
  iconClass?: string;
  bgImage?: string;
  href?: string;
  src?: string;
  alt?: string;
  items?: string[];
  columns?: string[];
  rows?: string[][];
  dataEntity?: string;
  dataRefreshOnLoad?: boolean;
  showRowActions?: boolean;
  editFormTarget?: string;
  groupName?: string;
  checked?: boolean;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  enabled: boolean;
  visible: boolean;
  required?: boolean;
  locked?: boolean;
  customClass?: string;
  onClickAction: OnClickAction;
  actionMessage?: string;
  actionTarget?: string;
  emailTo?: string;
  emailSubject?: string;
  emailBody?: string;
  htmlContent?: string;
  customJs?: string;
  productDescription?: string;
  productImageId?: string;
  productPrimaryBtn?: string;
  productPrimaryBtnId?: string;
  productDetailsBtn?: string;
  productDetailsBtnId?: string;
  productDetailsTitle?: string;
  productDetailsText?: string;
  underline?: boolean;
  hoverBackColor?: string;
  hoverForeColor?: string;
  customCss?: string;
  customHoverCss?: string;
  listKind?: 'select' | 'ul' | 'ol';
  listUlCss?: string;
  listOlCss?: string;
  tableStyle?: SimpleTableStyle;
  tableHeaderCss?: string;
  tableOddRowCss?: string;
  tableEvenRowCss?: string;
}

export interface FormEntry {
  id: string;
  form: FormConfig;
  controls: ControlItem[];
}

export interface UiDocument {
  format: 'visualform-ui';
  version: '2.0';
  projectName: string;
  updatedAt: string;
  libraries: LibraryConfig;
  storage: StorageConfig;
  assets: Record<string, string>;
  activeFormId: string;
  forms: FormEntry[];
}

export type IdeViewMode = 'design' | 'preview' | 'ui-code' | 'html-code' | 'tutorial';
export type PropertySortMode = 'category' | 'alpha';

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'error';
  message: string;
}
