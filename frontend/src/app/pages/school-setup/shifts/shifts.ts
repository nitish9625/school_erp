import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { Shift, ShiftInput } from '../../../core/interfaces';
import {
  GET_SHIFTS_QUERY,
  SAVE_SHIFT_MUTATION,
  DELETE_SHIFT_MUTATION,
  TOGGLE_SHIFT_STATUS_MUTATION,
  TOGGLE_SHIFT_ARCHIVE_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-shifts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './shifts.html',
})
export class ShiftsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly shifts = signal<Shift[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Filter signals (matching Screenshot)
  readonly searchQuery = signal<string>('');
  readonly filterArchived = signal<string>('HIDE'); // 'HIDE' | 'SHOW' | 'ONLY'
  readonly filterVisibility = signal<string>('ACTIVE_VIEW'); // 'ACTIVE_VIEW' | 'ALL' | 'INACTIVE_VIEW'
  readonly selectedIds = signal<Set<string>>(new Set());

  // Modals state
  readonly isModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly editingShift = signal<Shift | null>(null);
  readonly deletingShift = signal<Shift | null>(null);
  readonly activeActionMenuId = signal<string | null>(null);

  // Form Fields (matching Screenshot 2 Modal: Add Shift)
  readonly formName = signal<string>('');
  readonly formShiftType = signal<string>('Morning'); // 'Morning' | 'Evening' | 'Custom'
  readonly formStartTime = signal<string>('07:30');
  readonly formEndTime = signal<string>('13:30');
  readonly formLateThreshold = signal<string>('07:45');
  readonly formStatus = signal<string>('ACTIVE'); // 'Active' | 'Inactive'

  // Overview Counts (matching Screenshot 1: TOTAL, ACTIVE, INACTIVE, ARCHIVED, IN VIEW)
  readonly totalCount = computed(() => this.shifts().length);
  readonly activeCount = computed(
    () => this.shifts().filter((s) => (s.status === 'ACTIVE' || s.isActive) && !s.isArchived).length
  );
  readonly inactiveCount = computed(
    () => this.shifts().filter((s) => (s.status === 'INACTIVE' || !s.isActive) && !s.isArchived).length
  );
  readonly archivedCount = computed(
    () => this.shifts().filter((s) => s.isArchived || s.status === 'ARCHIVED').length
  );

  // Filtered in-view list
  readonly filteredShifts = computed(() => {
    let list = this.shifts();
    const query = this.searchQuery().trim().toLowerCase();
    const archivedFilter = this.filterArchived();
    const visFilter = this.filterVisibility();

    // 1. Archived filter
    if (archivedFilter === 'HIDE') {
      list = list.filter((s) => !s.isArchived && s.status !== 'ARCHIVED');
    } else if (archivedFilter === 'ONLY') {
      list = list.filter((s) => s.isArchived || s.status === 'ARCHIVED');
    }

    // 2. Visibility / Status filter
    if (visFilter === 'ACTIVE_VIEW') {
      list = list.filter((s) => s.status === 'ACTIVE' || (s.isActive && !s.isArchived));
    } else if (visFilter === 'INACTIVE_VIEW') {
      list = list.filter((s) => s.status === 'INACTIVE' || (!s.isActive && !s.isArchived));
    }

    // 3. Search query
    if (query) {
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          (s.shiftType && s.shiftType.toLowerCase().includes(query)) ||
          (s.hoursDisplay && s.hoursDisplay.toLowerCase().includes(query)) ||
          (s.startTimeStr && s.startTimeStr.toLowerCase().includes(query)) ||
          (s.endTimeStr && s.endTimeStr.toLowerCase().includes(query)) ||
          (s.status && s.status.toLowerCase().includes(query))
      );
    }

    return list;
  });

  readonly inViewCount = computed(() => this.filteredShifts().length);

  readonly isAllSelected = computed(() => {
    const visible = this.filteredShifts();
    return visible.length > 0 && visible.every((s) => this.selectedIds().has(s.id));
  });

  constructor() {
    effect(() => {
      this.currentOrg();
      this.loadShifts();
    });
  }

  ngOnInit(): void {
    this.loadShifts();
  }

  // ─── Data Loading ──────────────────────────────────────────────────────────

  loadShifts(): void {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ shifts: Shift[] }>(GET_SHIFTS_QUERY, {
        organizationId: orgId ? String(orgId) : null,
        includeArchived: true,
      })
      .subscribe({
        next: (res) => {
          this.shifts.set(res?.shifts || []);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load shifts:', err);
          this.showError('Unable to load shifts from server.');
          this.isLoading.set(false);
        },
      });
  }

  // ─── Selection Management ──────────────────────────────────────────────────

  toggleSelectAll(): void {
    const current = new Set(this.selectedIds());
    const visible = this.filteredShifts();

    if (this.isAllSelected()) {
      visible.forEach((s) => current.delete(s.id));
    } else {
      visible.forEach((s) => current.add(s.id));
    }
    this.selectedIds.set(current);
  }

  toggleSelect(id: string): void {
    const current = new Set(this.selectedIds());
    if (current.has(id)) {
      current.delete(id);
    } else {
      current.add(id);
    }
    this.selectedIds.set(current);
  }

  // ─── Action Menu ───────────────────────────────────────────────────────────

  toggleActionMenu(id: string, event: Event): void {
    event.stopPropagation();
    this.activeActionMenuId.update((curr) => (curr === id ? null : id));
  }

  closeActionMenu(): void {
    this.activeActionMenuId.set(null);
  }

  // ─── Modal Management ──────────────────────────────────────────────────────

  openAddModal(): void {
    this.closeActionMenu();
    this.editingShift.set(null);
    this.formName.set('');
    this.formShiftType.set('Morning');
    this.formStartTime.set('07:30');
    this.formEndTime.set('13:30');
    this.formLateThreshold.set('07:45');
    this.formStatus.set('ACTIVE');
    this.isModalOpen.set(true);
  }

  openEditModal(shift: Shift): void {
    this.closeActionMenu();
    this.editingShift.set(shift);
    this.formName.set(shift.name);
    this.formShiftType.set(shift.shiftType || 'Morning');
    this.formStartTime.set(this.formatTimeToInput(shift.startTime || shift.startTimeStr) || '07:30');
    this.formEndTime.set(this.formatTimeToInput(shift.endTime || shift.endTimeStr) || '13:30');
    this.formLateThreshold.set(this.formatTimeToInput(shift.lateThreshold || shift.lateThresholdStr) || '07:45');
    this.formStatus.set(shift.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingShift.set(null);
  }

  // Convert time string (e.g. "07:30:00" or "07:30 AM") to "HH:mm" for HTML time input
  private formatTimeToInput(val?: string | null): string {
    if (!val) return '';
    const clean = val.trim();
    if (clean.includes(':')) {
      const parts = clean.split(' ');
      const timePart = parts[0];
      const modifier = parts[1]?.toUpperCase();

      let [hours, minutes] = timePart.split(':').map((num) => parseInt(num, 10));
      if (isNaN(hours)) hours = 0;
      if (isNaN(minutes)) minutes = 0;

      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;

      const hh = hours < 10 ? `0${hours}` : `${hours}`;
      const mm = minutes < 10 ? `0${minutes}` : `${minutes}`;
      return `${hh}:${mm}`;
    }
    return clean;
  }

  // Format HTML time input "07:30" or "13:30" to "07:30 AM" / "01:30 PM"
  private formatTimeForDisplay(val?: string | null): string {
    if (!val) return '';
    if (val.includes('AM') || val.includes('PM')) return val;
    const [hh, mm] = val.split(':').map((n) => parseInt(n, 10));
    if (isNaN(hh)) return val;
    const hours = hh % 12 || 12;
    const ampm = hh >= 12 ? 'PM' : 'AM';
    const minStr = mm < 10 ? `0${mm}` : `${mm}`;
    const hrStr = hours < 10 ? `0${hours}` : `${hours}`;
    return `${hrStr}:${minStr} ${ampm}`;
  }

  // ─── CRUD Actions ──────────────────────────────────────────────────────────

  saveShift(): void {
    const name = this.formName().trim();
    if (!name) {
      this.showError('Shift name is required.');
      return;
    }

    this.isSaving.set(true);
    const orgId = this.currentOrg()?.id;
    const editing = this.editingShift();

    const input: ShiftInput = {
      id: editing ? editing.id : null,
      name,
      shiftType: this.formShiftType(),
      startTime: this.formatTimeForDisplay(this.formStartTime()),
      endTime: this.formatTimeForDisplay(this.formEndTime()),
      lateThreshold: this.formatTimeForDisplay(this.formLateThreshold()),
      status: this.formStatus(),
      isActive: this.formStatus() === 'ACTIVE',
      organizationId: orgId ? String(orgId) : null,
    };

    this.graphql
      .mutate<{ saveShift: Shift }>(SAVE_SHIFT_MUTATION, { input })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.closeModal();
          this.showToast(editing ? 'Shift updated successfully.' : 'Shift created successfully.');
          this.loadShifts();
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to save shift:', err);
          this.showError(err?.message || 'Error saving shift.');
        },
      });
  }

  confirmDelete(shift: Shift): void {
    this.closeActionMenu();
    this.deletingShift.set(shift);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingShift.set(null);
  }

  deleteShift(): void {
    const shift = this.deletingShift();
    if (!shift) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteShift: boolean }>(DELETE_SHIFT_MUTATION, { id: shift.id })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeDeleteModal();
          this.showToast(`Shift "${shift.name}" deleted.`);
          this.loadShifts();
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to delete shift:', err);
          this.showError(err?.message || 'Error deleting shift.');
        },
      });
  }

  toggleStatus(shift: Shift): void {
    this.closeActionMenu();
    this.graphql
      .mutate<{ toggleShiftStatus: Shift }>(TOGGLE_SHIFT_STATUS_MUTATION, { id: shift.id })
      .subscribe({
        next: (res) => {
          const newStatus = res?.toggleShiftStatus?.status || 'UPDATED';
          this.showToast(`Shift status set to ${newStatus}.`);
          this.loadShifts();
        },
        error: (err: any) => {
          console.error('Error toggling status:', err);
          this.showError('Unable to toggle status.');
        },
      });
  }

  toggleArchive(shift: Shift): void {
    this.closeActionMenu();
    this.graphql
      .mutate<{ toggleShiftArchive: Shift }>(TOGGLE_SHIFT_ARCHIVE_MUTATION, { id: shift.id })
      .subscribe({
        next: (res) => {
          const isArchived = res?.toggleShiftArchive?.isArchived;
          this.showToast(isArchived ? 'Shift archived.' : 'Shift restored from archive.');
          this.loadShifts();
        },
        error: (err: any) => {
          console.error('Error toggling archive:', err);
          this.showError('Unable to toggle archive.');
        },
      });
  }

  // ─── Export & Print ────────────────────────────────────────────────────────

  exportCSV(): void {
    const data = this.filteredShifts();
    if (!data.length) {
      this.showError('No shifts to export.');
      return;
    }

    const headers = ['Shift Name', 'Shift Type', 'Start Time', 'End Time', 'Late Threshold', 'Status'];
    const rows = data.map((s) => [
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.shiftType || 'Morning'}"`,
      `"${s.startTimeStr || ''}"`,
      `"${s.endTimeStr || ''}"`,
      `"${s.lateThresholdStr || ''}"`,
      `"${s.status || (s.isActive ? 'Active' : 'Inactive')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `shifts_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.showToast('Shifts exported to CSV.');
  }

  printList(): void {
    window.print();
  }

  // ─── Badges & Formatting ───────────────────────────────────────────────────

  getStatusBadgeClass(status?: string | null): string {
    const s = status?.toUpperCase();
    if (s === 'ACTIVE') {
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800';
    }
    if (s === 'INACTIVE') {
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800';
    }
    if (s === 'ARCHIVED') {
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700';
    }
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800';
  }

  // ─── Toasts & Alerts ───────────────────────────────────────────────────────

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 3500);
  }

  showError(msg: string): void {
    this.errorMessage.set(msg);
    setTimeout(() => {
      this.errorMessage.set('');
    }, 4000);
  }
}
