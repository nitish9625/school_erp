import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  Holiday,
  HolidayInput,
  HolidayScope,
  HolidayStatus,
  AcademicSession,
  Campus,
} from '../../../core/interfaces';
import {
  GET_HOLIDAYS_QUERY,
  GET_ACADEMIC_SESSIONS_QUERY,
  GET_CAMPUSES_QUERY,
  SAVE_HOLIDAY_MUTATION,
  TOGGLE_ARCHIVE_HOLIDAY_MUTATION,
  DELETE_HOLIDAY_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-holidays',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './holidays.html',
})
export class HolidaysPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly holidays = signal<Holiday[]>([]);
  readonly academicSessions = signal<AcademicSession[]>([]);
  readonly campuses = signal<Campus[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Filter signals (matching Screenshot 2)
  readonly searchQuery = signal<string>('');
  readonly filterArchived = signal<string>('HIDE'); // 'HIDE' | 'SHOW' | 'ONLY'
  readonly filterVisibility = signal<string>('ACTIVE_VIEW'); // 'ACTIVE_VIEW' | 'ALL' | 'INACTIVE_VIEW'
  readonly filterScope = signal<string>('ALL'); // 'ALL' | 'SCHOOL' | 'NATIONAL' | 'STATE' | 'REGIONAL' | 'CAMPUS'
  readonly selectedIds = signal<Set<string>>(new Set());

  // Modals state
  readonly isModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly editingHoliday = signal<Holiday | null>(null);
  readonly deletingHoliday = signal<Holiday | null>(null);

  // Form Fields (matching Screenshot 1)
  readonly formName = signal<string>('');
  readonly formDate = signal<string>('');
  readonly formScope = signal<string>('SCHOOL');
  readonly formRecurring = signal<string>('no'); // 'no' | 'yes'
  readonly formOptional = signal<string>('no'); // 'no' | 'yes'
  readonly formStatus = signal<string>('ACTIVE');
  readonly formDescription = signal<string>('');
  readonly formSessionId = signal<string>('');
  readonly formCampusId = signal<string>('');

  // Overview Counts (matching Screenshot 2: TOTAL, ACTIVE, INACTIVE, ARCHIVED, IN VIEW)
  readonly totalCount = computed(() => this.holidays().length);
  readonly activeCount = computed(() => this.holidays().filter(h => h.status === 'ACTIVE' && !h.isArchived).length);
  readonly inactiveCount = computed(() => this.holidays().filter(h => h.status === 'INACTIVE' && !h.isArchived).length);
  readonly archivedCount = computed(() => this.holidays().filter(h => h.isArchived).length);

  // Filtered in-view list
  readonly filteredHolidays = computed(() => {
    let list = this.holidays();
    const query = this.searchQuery().trim().toLowerCase();
    const archivedFilter = this.filterArchived();
    const visFilter = this.filterVisibility();
    const scopeFilter = this.filterScope();

    // 1. Archived filter
    if (archivedFilter === 'HIDE') {
      list = list.filter(h => !h.isArchived);
    } else if (archivedFilter === 'ONLY') {
      list = list.filter(h => h.isArchived);
    }

    // 2. Visibility / Status filter
    if (visFilter === 'ACTIVE_VIEW') {
      list = list.filter(h => h.status === 'ACTIVE');
    } else if (visFilter === 'INACTIVE_VIEW') {
      list = list.filter(h => h.status === 'INACTIVE');
    }

    // 3. Scope filter
    if (scopeFilter !== 'ALL') {
      list = list.filter(h => h.scope?.toUpperCase() === scopeFilter);
    }

    // 4. Search query
    if (query) {
      list = list.filter(h =>
        h.name.toLowerCase().includes(query) ||
        (h.dayOfWeek && h.dayOfWeek.toLowerCase().includes(query)) ||
        (h.description && h.description.toLowerCase().includes(query)) ||
        (h.scope && h.scope.toLowerCase().includes(query)) ||
        (h.formattedDate && h.formattedDate.toLowerCase().includes(query)) ||
        h.date.toLowerCase().includes(query)
      );
    }

    return list;
  });

  readonly inViewCount = computed(() => this.filteredHolidays().length);

  readonly isAllSelected = computed(() => {
    const visible = this.filteredHolidays();
    return visible.length > 0 && visible.every(h => this.selectedIds().has(h.id));
  });

  constructor() {
    effect(() => {
      this.currentOrg();
      this.loadHolidays();
    });
  }

  ngOnInit(): void {
    this.loadHolidays();
    this.loadAcademicSessions();
    this.loadCampuses();
  }

  // ─── Data Loading ──────────────────────────────────────────────────────────

  loadHolidays(): void {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;

    this.graphql.query<{ holidays: Holiday[] }>(GET_HOLIDAYS_QUERY, {
      organizationId: orgId,
      includeArchived: true,
    }).subscribe({
      next: res => {
        this.holidays.set(res?.holidays || []);
        this.isLoading.set(false);
      },
      error: err => {
        this.showError('Unable to load holiday calendar records.');
        this.isLoading.set(false);
      },
    });
  }

  loadAcademicSessions(): void {
    const orgId = this.currentOrg()?.id;
    this.graphql.query<{ academicSessions: AcademicSession[] }>(GET_ACADEMIC_SESSIONS_QUERY, {
      organizationId: orgId,
    }).subscribe({
      next: res => {
        this.academicSessions.set(res?.academicSessions || []);
      },
      error: err => console.warn('Could not load academic sessions:', err),
    });
  }

  loadCampuses(): void {
    const orgId = this.currentOrg()?.id;
    this.graphql.query<{ campuses: Campus[] }>(GET_CAMPUSES_QUERY, {
      organizationId: orgId,
    }).subscribe({
      next: res => {
        this.campuses.set(res?.campuses || []);
      },
      error: err => console.warn('Could not load campuses:', err),
    });
  }

  // ─── Modal Actions ─────────────────────────────────────────────────────────

  openAddModal(): void {
    this.editingHoliday.set(null);
    this.formName.set('');
    // Default date to today in YYYY-MM-DD
    const today = new Date().toISOString().split('T')[0];
    this.formDate.set(today);
    this.formScope.set('SCHOOL');
    this.formRecurring.set('no');
    this.formOptional.set('no');
    this.formStatus.set('ACTIVE');
    this.formDescription.set('');
    this.formSessionId.set('');
    this.formCampusId.set('');
    this.isModalOpen.set(true);
  }

  openEditModal(holiday: Holiday): void {
    this.editingHoliday.set(holiday);
    this.formName.set(holiday.name);
    this.formDate.set(holiday.date);
    this.formScope.set(holiday.scope?.toUpperCase() || 'SCHOOL');
    this.formRecurring.set(holiday.isRecurring ? 'yes' : 'no');
    this.formOptional.set(holiday.isOptional ? 'yes' : 'no');
    this.formStatus.set(holiday.status?.toUpperCase() || 'ACTIVE');
    this.formDescription.set(holiday.description || '');
    this.formSessionId.set(holiday.academicSession?.id || '');
    this.formCampusId.set(holiday.campus?.id || '');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingHoliday.set(null);
  }

  saveHoliday(): void {
    const name = this.formName().trim();
    const date = this.formDate().trim();

    if (!name) {
      this.showError('Holiday Name is required.');
      return;
    }
    if (!date) {
      this.showError('Date is required.');
      return;
    }

    this.isSaving.set(true);
    const orgId = this.currentOrg()?.id;
    const input: HolidayInput = {
      id: this.editingHoliday()?.id || null,
      name,
      date,
      scope: this.formScope(),
      isRecurring: this.formRecurring() === 'yes',
      isOptional: this.formOptional() === 'yes',
      status: this.formStatus(),
      description: this.formDescription().trim() || null,
      academicSessionId: this.formSessionId() || null,
      campusId: this.formCampusId() || null,
      organizationId: orgId,
    };

    this.graphql.mutate<{ saveHoliday: Holiday }>(SAVE_HOLIDAY_MUTATION, { input }).subscribe({
      next: res => {
        this.isSaving.set(false);
        if (res?.saveHoliday) {
          this.showToast(this.editingHoliday() ? 'Holiday updated successfully.' : 'Holiday added successfully.');
          this.closeModal();
          this.loadHolidays();
        }
      },
      error: err => {
        this.isSaving.set(false);
        console.error('Failed to save holiday:', err);
        this.showError(err.message || 'Failed to save holiday record.');
      },
    });
  }

  // ─── Archive & Delete ──────────────────────────────────────────────────────

  toggleArchive(holiday: Holiday): void {
    this.graphql.mutate<{ toggleArchiveHoliday: Holiday }>(TOGGLE_ARCHIVE_HOLIDAY_MUTATION, {
      id: holiday.id,
    }).subscribe({
      next: res => {
        if (res?.toggleArchiveHoliday) {
          const isArch = res.toggleArchiveHoliday.isArchived;
          this.showToast(isArch ? `Holiday '${holiday.name}' archived.` : `Holiday '${holiday.name}' restored.`);
          this.loadHolidays();
        }
      },
      error: err => {
        console.error('Failed to toggle archive:', err);
        this.showError('Could not update archive status.');
      },
    });
  }

  promptDelete(holiday: Holiday): void {
    this.deletingHoliday.set(holiday);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingHoliday.set(null);
  }

  confirmDelete(): void {
    const item = this.deletingHoliday();
    if (!item) return;

    this.graphql.mutate<{ deleteHoliday: boolean }>(DELETE_HOLIDAY_MUTATION, {
      id: item.id,
    }).subscribe({
      next: res => {
        if (res?.deleteHoliday) {
          this.showToast(`Holiday '${item.name}' deleted successfully.`);
          this.closeDeleteModal();
          this.loadHolidays();
        }
      },
      error: err => {
        console.error('Failed to delete holiday:', err);
        this.showError('Could not delete holiday record.');
      },
    });
  }

  // ─── Table Selections ──────────────────────────────────────────────────────

  toggleSelectAll(): void {
    const current = new Set(this.selectedIds());
    const visible = this.filteredHolidays();

    if (this.isAllSelected()) {
      visible.forEach(h => current.delete(h.id));
    } else {
      visible.forEach(h => current.add(h.id));
    }
    this.selectedIds.set(current);
  }

  toggleSelectRow(id: string): void {
    const current = new Set(this.selectedIds());
    if (current.has(id)) {
      current.delete(id);
    } else {
      current.add(id);
    }
    this.selectedIds.set(current);
  }

  // ─── Export & Print ────────────────────────────────────────────────────────

  exportCSV(): void {
    const items = this.filteredHolidays();
    if (items.length === 0) {
      this.showError('No holiday data to export.');
      return;
    }

    const headers = ['Holiday Name', 'Date', 'Day of Week', 'Scope', 'Recurring', 'Optional', 'Status'];
    const rows = items.map(h => [
      `"${h.name.replace(/"/g, '""')}"`,
      h.formattedDate || h.date,
      h.dayOfWeek || '',
      h.scope,
      h.isRecurring ? 'Yes' : 'No',
      h.isOptional ? 'Yes' : 'No',
      h.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `holidays_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.showToast('CSV export downloaded successfully.');
  }

  printCalendar(): void {
    window.print();
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  formatScope(scope: string): string {
    switch (scope?.toUpperCase()) {
      case 'NATIONAL': return 'National';
      case 'STATE': return 'State';
      case 'SCHOOL': return 'School';
      case 'REGIONAL': return 'Regional';
      case 'CAMPUS': return 'Campus';
      default: return scope || 'School';
    }
  }

  formatDateDisplay(dateStr: string): string {
    if (!dateStr) return '—';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3500);
  }

  showError(err: string): void {
    this.errorMessage.set(err);
    setTimeout(() => this.errorMessage.set(''), 4500);
  }
}
