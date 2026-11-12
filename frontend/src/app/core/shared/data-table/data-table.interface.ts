export type TableViewMode = 'default' | 'compact' | 'grid';

export interface TableColumn<T = any> {
  key: string;
  header: string;
  sortable?: boolean;
  type?: 'text' | 'badge' | 'date' | 'boolean' | 'custom';
  align?: 'left' | 'center' | 'right';
  width?: string;
  visible?: boolean;
  badgeConfig?: Record<string, string>; // e.g. { 'Active': 'app-badge-success', 'Inactive': 'app-badge-neutral' }
  formatter?: (value: any, row: T) => string;
  subFormatter?: (value: any, row: T) => string;
  iconFormatter?: (value: any, row: T) => string;
}

export interface TableStatCard {
  label: string;
  value: number | string;
  color?: 'blue' | 'emerald' | 'amber' | 'purple' | 'sky' | 'rose' | string;
}

export interface TableRowAction<T = any> {
  id: string;
  label: string;
  icon?: string;
  danger?: boolean;
  divider?: boolean;
  visible?: (row: T) => boolean;
}

export interface TableFilterOption {
  label: string;
  value: any;
}

export interface TableFilterDropdown {
  key: string;
  label: string;
  options: TableFilterOption[];
  selectedValue?: any;
}

export interface DynamicFormField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox' | 'switch';
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  options?: TableFilterOption[];
  defaultValue?: any;
  colSpan?: 1 | 2;
}

export interface TableExportEvent {
  format: 'csv' | 'json' | 'print';
  data: any[];
}

export interface TableImportEvent {
  format: 'csv' | 'json';
  data: any[];
  rawFile: File;
}

export interface TableToolbarConfig {
  showSearch?: boolean;
  showAddButton?: boolean;
  showViews?: boolean;
  showColumnsToggle?: boolean;
  showReports?: boolean;
  showExport?: boolean;
  showImport?: boolean;
  showPrint?: boolean;
  showRefresh?: boolean;
  showMoreOptions?: boolean;
  showArchivedFilter?: boolean;
  showVisibilityFilter?: boolean;
}
