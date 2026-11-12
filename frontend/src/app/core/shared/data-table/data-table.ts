import {
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
  computed,
  effect,
  HostListener,
  ElementRef,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  TableColumn,
  TableStatCard,
  TableRowAction,
  TableFilterDropdown,
  DynamicFormField,
  TableExportEvent,
  TableImportEvent,
  TableToolbarConfig,
  TableViewMode,
} from './data-table.interface';
import { PermissionService, MenuToolbarService } from '../../services';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './data-table.html',
})
export class DataTableComponent<T extends Record<string, any> = any> {
  private readonly elementRef = inject(ElementRef);
  private readonly permissionService = inject(PermissionService, { optional: true });
  private readonly menuToolbarService = inject(MenuToolbarService, { optional: true });
  private readonly router = inject(Router, { optional: true });

  @ViewChild('importFileInput') importFileInput?: ElementRef<HTMLInputElement>;

  // ─── Header & Metadata Inputs ──────────────────────────────────────────────
  @Input() title: string = '';
  @Input() subtitle: string = '';
  @Input() breadcrumb: string = '';
  @Input() helpText: string = 'Help — step by step';
  @Input() showHelp: boolean = true;
  @Input() overviewTitle: string = '';

  // ─── Stat Cards ────────────────────────────────────────────────────────────
  @Input() set statCards(cards: TableStatCard[]) {
    this._statCards.set(cards || []);
  }
  get statCards(): TableStatCard[] {
    return this._statCards();
  }
  readonly _statCards = signal<TableStatCard[]>([]);

  readonly displayedStatCards = computed<TableStatCard[]>(() => {
    return this._statCards().map((stat) => {
      if (stat.label && stat.label.toUpperCase() === 'IN VIEW') {
        return { ...stat, value: this.totalRecords() };
      }
      return stat;
    });
  });

  trackByStatLabel(_index: number, stat: TableStatCard): string {
    return stat.label;
  }

  // ─── Columns & Data ────────────────────────────────────────────────────────
  @Input() set columns(cols: TableColumn<T>[]) {
    this._columns.set(cols);
    const map: Record<string, boolean> = {};
    cols.forEach((c) => {
      map[c.key] = c.visible !== false;
    });
    this.columnVisibility.set(map);
  }
  get columns(): TableColumn<T>[] {
    return this._columns();
  }
  readonly _columns = signal<TableColumn<T>[]>([]);
  readonly columnVisibility = signal<Record<string, boolean>>({});

  @Input() set data(rows: T[]) {
    this._rawData.set(rows || []);
  }
  get data(): T[] {
    return this._rawData();
  }
  readonly _rawData = signal<T[]>([]);

  // ─── Global Toolbar Configuration & Permissions ─────────────────────────────
  @Input() toolbarConfig?: TableToolbarConfig;
  @Input() permissionCode?: string;

  @Input() searchPlaceholder: string = 'Search...';
  @Input() addButtonLabel: string = 'Add Item';
  @Input() showSearch: boolean = true;
  @Input() showAddButton: boolean = true;
  @Input() showViews: boolean = true;
  @Input() showColumnsToggle: boolean = true;
  @Input() showReports: boolean = true;
  @Input() showExport: boolean = true;
  @Input() showImport: boolean = true;
  @Input() showPrint: boolean = true;
  @Input() showRefresh: boolean = true;
  @Input() showMoreOptions: boolean = true;

  @Input() showArchivedFilter: boolean = true;
  @Input() showVisibilityFilter: boolean = true;
  @Input() customFilterConfigs: TableFilterDropdown[] = [];

  @Input() rowActions: TableRowAction<T>[] = [];
  @Input() rowIdKey: string = 'id';
  @Input() selectable: boolean = true;
  @Input() pageSizeOptions: number[] = [10, 25, 50, 100];
  @Input() defaultPageSize: number = 25;

  // ─── Dynamic Add/Edit Form Inputs ──────────────────────────────────────────
  @Input() addFormFields: DynamicFormField[] = [];
  @Input() addModalTitle: string = 'Add New Record';
  @Input() addModalSubtitle: string = 'Fill in the information below to create a new entry.';
  @Input() editModalTitle: string = 'Edit Record';

  // ─── Outputs ───────────────────────────────────────────────────────────────
  @Output() addClick = new EventEmitter<void>();
  @Output() formSubmit = new EventEmitter<{ mode: 'add' | 'edit'; data: Record<string, any>; rowId?: any }>();
  @Output() rowAction = new EventEmitter<{ action: string; row: T }>();
  @Output() rowSelect = new EventEmitter<T[]>();
  @Output() refresh = new EventEmitter<void>();
  @Output() export = new EventEmitter<TableExportEvent>();
  @Output() import = new EventEmitter<TableImportEvent>();
  @Output() viewChange = new EventEmitter<TableViewMode>();
  @Output() reportClick = new EventEmitter<string>();
  @Output() helpClick = new EventEmitter<void>();

  // ─── Dynamic Show/Hide Evaluation ──────────────────────────────────────────
  effectiveShow(part: keyof TableToolbarConfig): boolean {
    if ((this as any)[part] === false) {
      return false;
    }
    if (this.toolbarConfig && this.toolbarConfig[part] !== undefined) {
      return !!this.toolbarConfig[part];
    }
    if (this.menuToolbarService) {
      const routeUrl = this.router ? this.router.url : undefined;
      const menuConfig = this.menuToolbarService.getToolbarConfig(routeUrl, this.permissionCode);
      if (menuConfig && menuConfig[part] !== undefined) {
        return !!menuConfig[part];
      }
    }
    return (this as any)[part] !== false;
  }

  // Permission-aware visibility for actions
  readonly effectiveShowAddButton = computed(() => {
    if (!this.effectiveShow('showAddButton')) return false;
    if (this.permissionCode && this.permissionService) {
      return this.permissionService.canCreate(this.permissionCode);
    }
    return true;
  });

  readonly effectiveShowExport = computed(() => {
    if (!this.effectiveShow('showExport')) return false;
    if (this.permissionCode && this.permissionService) {
      return this.permissionService.canExport(this.permissionCode);
    }
    return true;
  });

  readonly effectiveShowPrint = computed(() => {
    if (!this.effectiveShow('showPrint')) return false;
    if (this.permissionCode && this.permissionService) {
      return this.permissionService.canExport(this.permissionCode);
    }
    return true;
  });

  readonly effectiveShowImport = computed(() => {
    if (!this.effectiveShow('showImport')) return false;
    if (this.permissionCode && this.permissionService) {
      return this.permissionService.canCreate(this.permissionCode);
    }
    return true;
  });

  readonly effectiveShowReports = computed(() => {
    if (!this.effectiveShow('showReports')) return false;
    if (this.permissionCode && this.permissionService) {
      return this.permissionService.canView(this.permissionCode);
    }
    return true;
  });

  // Clean button label without redundant '+' signs
  readonly cleanAddButtonLabel = computed(() => {
    return (this.addButtonLabel || 'Add Item').replace(/^\+\s*/, '');
  });

  // ─── Reactive Signals for Table State ──────────────────────────────────────
  readonly searchQuery = signal<string>('');
  readonly sortKey = signal<string | null>(null);
  readonly sortDirection = signal<'asc' | 'desc' | null>(null);
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(25);
  readonly selectedRowIds = signal<Set<string | number>>(new Set());

  // View mode signal: default (table), compact (dense table), grid (cards)
  readonly viewMode = signal<TableViewMode>('default');

  readonly viewModeLabel = computed(() => {
    switch (this.viewMode()) {
      case 'compact':
        return 'Compact';
      case 'grid':
        return 'Cards';
      default:
        return 'Default';
    }
  });

  // Filter signals
  readonly archivedFilter = signal<'hide' | 'show' | 'only'>('hide');
  readonly visibilityFilter = signal<'active' | 'inactive' | 'all'>('active');
  readonly customFilters = signal<Record<string, any>>({});

  // Dropdown states
  readonly activeDropdown = signal<string | null>(null);
  readonly isExporting = signal<boolean>(false);
  readonly isRefreshing = signal<boolean>(false);

  // Report Modal State
  readonly isReportModalOpen = signal<boolean>(false);

  // Dynamic Add / Edit Modal State
  readonly isFormModalOpen = signal<boolean>(false);
  readonly formMode = signal<'add' | 'edit'>('add');
  readonly currentEditingRowId = signal<any>(null);
  readonly formData = signal<Record<string, any>>({});
  readonly formErrors = signal<Record<string, string>>({});
  readonly isSubmitting = signal<boolean>(false);

  // Feedback alerts
  readonly importToast = signal<string>('');
  readonly importError = signal<string>('');

  constructor() {
    effect(() => {
      this.pageSize.set(this.defaultPageSize);
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.activeDropdown.set(null);
    }
  }

  toggleDropdown(name: string, event?: Event) {
    if (event) event.stopPropagation();
    this.activeDropdown.update((curr) => (curr === name ? null : name));
  }

  closeDropdowns() {
    this.activeDropdown.set(null);
  }

  // ─── View Modes (Default / Compact / Cards) ────────────────────────────────
  setViewMode(mode: TableViewMode) {
    this.viewMode.set(mode);
    this.activeDropdown.set(null);
    this.viewChange.emit(mode);
  }

  // ─── Column Visibility ─────────────────────────────────────────────────────
  readonly visibleColumns = computed(() => {
    const visibility = this.columnVisibility();
    return this._columns().filter((c) => visibility[c.key] !== false);
  });

  toggleColumnVisibility(key: string, event: Event) {
    event.stopPropagation();
    this.columnVisibility.update((map) => ({
      ...map,
      [key]: !map[key],
    }));
  }

  selectAllColumns() {
    const map: Record<string, boolean> = {};
    this._columns().forEach((c) => {
      map[c.key] = true;
    });
    this.columnVisibility.set(map);
  }

  resetDefaultColumns() {
    const map: Record<string, boolean> = {};
    this._columns().forEach((c) => {
      map[c.key] = c.visible !== false;
    });
    this.columnVisibility.set(map);
  }

  // ─── Filter & Sort Processing ──────────────────────────────────────────────
  readonly filteredData = computed(() => {
    let list = [...this._rawData()];
    const query = this.searchQuery().toLowerCase().trim();
    const archived = this.archivedFilter();
    const visibility = this.visibilityFilter();
    const customs = this.customFilters();

    // 1. Archived Filter
    if (this.effectiveShow('showArchivedFilter')) {
      if (archived === 'hide') {
        list = list.filter((r) => !r['isArchived'] && r['status'] !== 'ARCHIVED');
      } else if (archived === 'only') {
        list = list.filter((r) => r['isArchived'] || r['status'] === 'ARCHIVED');
      }
    }

    // 2. Visibility Filter
    if (this.effectiveShow('showVisibilityFilter')) {
      if (visibility === 'active') {
        list = list.filter((r) => r['status'] !== 'INACTIVE' && r['status'] !== 'Inactive' && r['status'] !== 'ARCHIVED' && !r['isArchived']);
      } else if (visibility === 'inactive') {
        list = list.filter((r) => r['status'] === 'INACTIVE' || r['isActive'] === false || r['status'] === 'Inactive');
      }
    }

    // 3. Custom Filters
    Object.entries(customs).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        list = list.filter((r) => String(r[key]) === String(val));
      }
    });

    // 4. Search Filter
    if (query) {
      list = list.filter((row) => {
        return this.visibleColumns().some((col) => {
          const val = row[col.key];
          if (val === null || val === undefined) return false;
          return String(val).toLowerCase().includes(query);
        });
      });
    }

    // 5. Sorting
    const sKey = this.sortKey();
    const sDir = this.sortDirection();
    if (sKey && sDir) {
      list.sort((a, b) => {
        let valA = a[sKey];
        let valB = b[sKey];

        if (valA === null || valA === undefined) valA = '';
        if (valB === null || valB === undefined) valB = '';

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sDir === 'asc' ? valA - valB : valB - valA;
        }

        const comp = String(valA).localeCompare(String(valB), undefined, { numeric: true, sensitivity: 'base' });
        return sDir === 'asc' ? comp : -comp;
      });
    }

    return list;
  });

  // ─── Pagination ────────────────────────────────────────────────────────────
  readonly totalRecords = computed(() => this.filteredData().length);

  readonly totalPages = computed(() => {
    const total = this.totalRecords();
    const size = this.pageSize();
    return Math.max(1, Math.ceil(total / size));
  });

  readonly paginatedData = computed(() => {
    const list = this.filteredData();
    const page = Math.min(this.currentPage(), this.totalPages());
    const size = this.pageSize();
    const start = (page - 1) * size;
    return list.slice(start, start + size);
  });

  readonly paginationInfo = computed(() => {
    const total = this.totalRecords();
    if (total === 0) return '0 records';
    const page = Math.min(this.currentPage(), this.totalPages());
    const size = this.pageSize();
    const start = (page - 1) * size + 1;
    const end = Math.min(page * size, total);
    return `${start}–${end} of ${total}`;
  });

  // ─── Selection Logic ───────────────────────────────────────────────────────
  readonly selectedCount = computed(() => this.selectedRowIds().size);

  readonly isAllSelected = computed(() => {
    const rows = this.paginatedData();
    if (rows.length === 0) return false;
    const set = this.selectedRowIds();
    return rows.every((r) => set.has(r[this.rowIdKey]));
  });

  readonly isSomeSelected = computed(() => {
    const rows = this.paginatedData();
    if (rows.length === 0) return false;
    const set = this.selectedRowIds();
    const count = rows.filter((r) => set.has(r[this.rowIdKey])).length;
    return count > 0 && count < rows.length;
  });

  toggleSelectAll() {
    const rows = this.paginatedData();
    const allSelected = this.isAllSelected();

    this.selectedRowIds.update((set) => {
      const newSet = new Set(set);
      rows.forEach((r) => {
        const id = r[this.rowIdKey];
        if (allSelected) {
          newSet.delete(id);
        } else {
          newSet.add(id);
        }
      });
      return newSet;
    });

    this.emitSelectedRows();
  }

  toggleSelectRow(row: T, event?: Event) {
    if (event) event.stopPropagation();
    const id = row[this.rowIdKey];

    this.selectedRowIds.update((set) => {
      const newSet = new Set(set);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });

    this.emitSelectedRows();
  }

  isRowSelected(row: T): boolean {
    return this.selectedRowIds().has(row[this.rowIdKey]);
  }

  private emitSelectedRows() {
    const set = this.selectedRowIds();
    const selected = this._rawData().filter((r) => set.has(r[this.rowIdKey]));
    this.rowSelect.emit(selected);
  }

  clearSelection() {
    this.selectedRowIds.set(new Set());
    this.rowSelect.emit([]);
    this.activeDropdown.set(null);
  }

  // ─── Sorting Logic ─────────────────────────────────────────────────────────
  toggleSort(key: string, col: TableColumn<T>) {
    if (col.sortable === false) return;

    if (this.sortKey() === key) {
      if (this.sortDirection() === 'asc') {
        this.sortDirection.set('desc');
      } else if (this.sortDirection() === 'desc') {
        this.sortKey.set(null);
        this.sortDirection.set(null);
      }
    } else {
      this.sortKey.set(key);
      this.sortDirection.set('asc');
    }
  }

  // ─── Pagination Controls ───────────────────────────────────────────────────
  setPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((p) => p + 1);
    }
  }

  prevPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update((p) => p - 1);
    }
  }

  onPageSizeChange(newSize: number | string) {
    const size = Number(newSize);
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  // ─── Filters & Search Handlers ─────────────────────────────────────────────
  onSearch(query: string) {
    this.searchQuery.set(query);
    this.currentPage.set(1);
  }

  clearSearch() {
    this.searchQuery.set('');
    this.currentPage.set(1);
    this.activeDropdown.set(null);
  }

  setArchivedFilter(val: 'hide' | 'show' | 'only') {
    this.archivedFilter.set(val);
    this.activeDropdown.set(null);
    this.currentPage.set(1);
  }

  setVisibilityFilter(val: 'active' | 'inactive' | 'all') {
    this.visibilityFilter.set(val);
    this.activeDropdown.set(null);
    this.currentPage.set(1);
  }

  setCustomFilter(key: string, val: any) {
    this.customFilters.update((map) => ({ ...map, [key]: val }));
    this.currentPage.set(1);
  }

  resetAllFilters() {
    this.searchQuery.set('');
    this.archivedFilter.set('hide');
    this.visibilityFilter.set('active');
    this.customFilters.set({});
    this.currentPage.set(1);
    this.activeDropdown.set(null);
  }

  // ─── Row Actions ───────────────────────────────────────────────────────────
  onRowAction(action: TableRowAction<T>, row: T, event: Event) {
    event.stopPropagation();
    this.activeDropdown.set(null);
    this.rowAction.emit({ action: action.id, row });
  }

  // ─── Refresh Trigger ───────────────────────────────────────────────────────
  onRefreshClick() {
    this.isRefreshing.set(true);
    this.refresh.emit();
    setTimeout(() => this.isRefreshing.set(false), 600);
  }

  // ─── Export Handlers ───────────────────────────────────────────────────────
  onExport(format: 'csv' | 'json' | 'print') {
    this.activeDropdown.set(null);
    const dataToExport = this.filteredData();

    if (this.export.observed) {
      this.export.emit({ format, data: dataToExport });
      return;
    }

    if (format === 'csv') {
      this.exportToCSV(dataToExport);
    } else if (format === 'json') {
      this.exportToJSON(dataToExport);
    } else if (format === 'print') {
      window.print();
    }
  }

  private exportToCSV(data: T[]) {
    const cols = this.visibleColumns();
    const headers = cols.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
    const rows = data.map((row) =>
      cols
        .map((c) => {
          const val = row[c.key] ?? '';
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(',')
    );
    const csvContent = '\uFEFF' + [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.title || 'data'}_export_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private exportToJSON(data: T[]) {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.title || 'data'}_export_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ─── Import Handlers ───────────────────────────────────────────────────────
  triggerFileInput(format: 'csv' | 'json') {
    this.activeDropdown.set(null);
    if (this.importFileInput) {
      this.importFileInput.nativeElement.accept = format === 'csv' ? '.csv' : '.json';
      this.importFileInput.nativeElement.value = '';
      this.importFileInput.nativeElement.click();
    }
  }

  handleFileSelect(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target?.files?.[0];
    if (!file) return;

    const isJson = file.name.endsWith('.json');
    const format = isJson ? 'json' : 'csv';
    const reader = new FileReader();

    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        let parsedData: any[] = [];
        if (isJson) {
          const json = JSON.parse(text);
          parsedData = Array.isArray(json) ? json : [json];
        } else {
          parsedData = this.parseCSVText(text);
        }

        this.importToast.set(`Successfully parsed ${parsedData.length} records from ${file.name}`);
        setTimeout(() => this.importToast.set(''), 4500);
        this.import.emit({ format, data: parsedData, rawFile: file });
      } catch (err: any) {
        this.importError.set(`Failed to parse ${file.name}: ${err?.message || err}`);
        setTimeout(() => this.importError.set(''), 5000);
      }
    };

    reader.readAsText(file);
  }

  private parseCSVText(csvText: string): any[] {
    const lines = csvText.trim().split(/\r\n|\n/);
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const rows: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const values = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
      const obj: Record<string, any> = {};
      headers.forEach((h, idx) => {
        obj[h] = values[idx] ?? '';
      });
      rows.push(obj);
    }
    return rows;
  }

  downloadSampleTemplate() {
    this.activeDropdown.set(null);
    const cols = this.visibleColumns();
    const headers = cols.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
    const sampleRow = cols.map((c) => `"${c.key}_sample"`).join(',');
    const csvContent = '\uFEFF' + `${headers}\n${sampleRow}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.title || 'template'}_sample.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ─── Reports Modal Handlers ────────────────────────────────────────────────
  readonly reportSummary = computed(() => {
    const list = this.filteredData();
    const total = list.length;
    let active = 0;
    let inactive = 0;
    let archived = 0;

    for (const r of list) {
      if (r['isArchived'] || r['status'] === 'ARCHIVED') {
        archived++;
      } else if (r['status'] === 'INACTIVE' || r['isActive'] === false || r['status'] === 'Inactive') {
        inactive++;
      } else {
        active++;
      }
    }

    return { total, active, inactive, archived };
  });

  openReportModal() {
    this.activeDropdown.set(null);
    this.isReportModalOpen.set(true);
    this.reportClick.emit('summary');
  }

  closeReportModal() {
    this.isReportModalOpen.set(false);
  }

  // ─── Dynamic Add / Edit Modal Logic ────────────────────────────────────────
  onAddButtonClick() {
    if (this.addFormFields.length > 0) {
      this.openAddModal();
    } else {
      this.addClick.emit();
    }
  }

  openAddModal() {
    const initialData: Record<string, any> = {};
    this.addFormFields.forEach((field) => {
      initialData[field.name] = field.defaultValue ?? (field.type === 'checkbox' || field.type === 'switch' ? false : '');
    });
    this.formData.set(initialData);
    this.formErrors.set({});
    this.formMode.set('add');
    this.currentEditingRowId.set(null);
    this.isFormModalOpen.set(true);
  }

  openEditModal(row: T) {
    const initialData: Record<string, any> = {};
    this.addFormFields.forEach((field) => {
      initialData[field.name] = row[field.name] ?? field.defaultValue ?? '';
    });
    this.formData.set(initialData);
    this.formErrors.set({});
    this.formMode.set('edit');
    this.currentEditingRowId.set(row[this.rowIdKey]);
    this.isFormModalOpen.set(true);
  }

  closeFormModal() {
    this.isFormModalOpen.set(false);
    this.formData.set({});
    this.formErrors.set({});
  }

  validateForm(): boolean {
    const errors: Record<string, string> = {};
    const data = this.formData();

    this.addFormFields.forEach((field) => {
      if (field.required) {
        const val = data[field.name];
        if (val === undefined || val === null || String(val).trim() === '') {
          errors[field.name] = `${field.label} is required`;
        }
      }
    });

    this.formErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  submitForm() {
    if (!this.validateForm()) return;

    this.isSubmitting.set(true);
    const mode = this.formMode();
    const data = this.formData();
    const rowId = this.currentEditingRowId();

    this.formSubmit.emit({
      mode,
      data,
      rowId,
    });

    this.closeFormModal();
    this.isSubmitting.set(false);
  }

  // ─── Helper Formatting Methods ─────────────────────────────────────────────
  formatCellValue(col: TableColumn<T>, row: T): string {
    if (col.formatter) {
      return col.formatter(row[col.key], row);
    }
    const val = row[col.key];
    if (val === null || val === undefined) return '';
    return String(val);
  }

  getBadgeClass(col: TableColumn<T>, value: any): string {
    if (!col.badgeConfig) return 'app-badge app-badge-neutral';
    const key = String(value);
    return col.badgeConfig[key] || 'app-badge app-badge-neutral';
  }

  getStatAccentClass(color?: string): string {
    switch (color) {
      case 'blue':
        return 'border-l-4 border-blue-600';
      case 'emerald':
        return 'border-l-4 border-emerald-500';
      case 'amber':
        return 'border-l-4 border-amber-500';
      case 'purple':
        return 'border-l-4 border-purple-500';
      case 'sky':
        return 'border-l-4 border-sky-500';
      case 'rose':
        return 'border-l-4 border-rose-500';
      default:
        return 'border-l-4 border-blue-600';
    }
  }
}
