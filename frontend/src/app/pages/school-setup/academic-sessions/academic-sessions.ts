import { Component, OnInit, signal, computed, inject, effect, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { DataTableComponent, TableColumn, TableStatCard, TableRowAction, DynamicFormField } from '../../../core/shared/data-table';
import { AcademicSession, AcademicSessionInput } from '../../../core/interfaces';
import {
  GET_ACADEMIC_SESSIONS_QUERY,
  CREATE_ACADEMIC_SESSION_MUTATION,
  UPDATE_ACADEMIC_SESSION_MUTATION,
  DELETE_ACADEMIC_SESSION_MUTATION,
  SET_CURRENT_ACADEMIC_SESSION_MUTATION,
  TOGGLE_ARCHIVE_ACADEMIC_SESSION_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-academic-sessions',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './academic-sessions.html',
})
export class AcademicSessionsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  constructor() {
    effect(() => {
      this.currentOrg();
      untracked(() => {
        this.fetchSessions();
      });
    });
  }

  // Data signals
  readonly sessions = signal<AcademicSession[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Modals
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingSession = signal<AcademicSession | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // Reference to DataTable for programmatic modal open
  editSessionData: AcademicSession | null = null;

  // ─── Table Columns Configuration ──────────────────────────────────────────
  readonly tableColumns: TableColumn<AcademicSession>[] = [
    {
      key: 'name',
      header: 'SESSION',
      sortable: true,
      formatter: (val, row) => row.isCurrent ? `${val} (Current)` : val,
    },
    {
      key: 'startDate',
      header: 'START',
      sortable: true,
      formatter: (val) => this.formatDate(val),
    },
    {
      key: 'endDate',
      header: 'END',
      sortable: true,
      formatter: (val) => this.formatDate(val),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      type: 'badge',
      badgeConfig: {
        Active: 'app-badge app-badge-success',
        ACTIVE: 'app-badge app-badge-success',
        Inactive: 'app-badge app-badge-neutral',
        INACTIVE: 'app-badge app-badge-neutral',
        Upcoming: 'app-badge app-badge-accent',
        UPCOMING: 'app-badge app-badge-accent',
        Archived: 'app-badge app-badge-purple',
        ARCHIVED: 'app-badge app-badge-purple',
      },
      formatter: (val) => {
        if (!val) return 'Active';
        return val.charAt(0).toUpperCase() + val.slice(1).toLowerCase();
      },
    },
  ];

  // ─── Row Actions ───────────────────────────────────────────────────────────
  readonly tableRowActions: TableRowAction<AcademicSession>[] = [
    {
      id: 'set-current',
      label: 'Set as Current Session',
      icon: 'ri-checkbox-circle-line',
      visible: (row) => !row.isCurrent,
    },
    {
      id: 'edit',
      label: 'Edit Session',
      icon: 'ri-edit-line',
    },
    {
      id: 'toggle-archive',
      label: 'Archive / Restore',
      icon: 'ri-archive-line',
    },
    {
      id: 'delete',
      label: 'Delete Session',
      icon: 'ri-delete-bin-line',
      danger: true,
      divider: true,
    },
  ];

  // ─── Dynamic Add / Edit Form Schema ────────────────────────────────────────
  readonly dynamicFormFields: DynamicFormField[] = [
    {
      name: 'name',
      label: 'Academic Session Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. 2026-27 or 2027-28',
      colSpan: 1,
    },
    {
      name: 'code',
      label: 'Session Code',
      type: 'text',
      required: false,
      placeholder: 'e.g. AY-2026-27',
      colSpan: 1,
    },
    {
      name: 'startDate',
      label: 'Start Date',
      type: 'date',
      required: false,
      colSpan: 1,
    },
    {
      name: 'endDate',
      label: 'End Date',
      type: 'date',
      required: false,
      colSpan: 1,
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      required: true,
      defaultValue: 'ACTIVE',
      options: [
        { label: 'Active', value: 'ACTIVE' },
        { label: 'Inactive', value: 'INACTIVE' },
        { label: 'Upcoming', value: 'UPCOMING' },
      ],
      colSpan: 1,
    },
    {
      name: 'isCurrent',
      label: 'Designate as Current Active Academic Year',
      type: 'switch',
      required: false,
      defaultValue: false,
      helpText: 'Set as the institution default session for class rosters and enrollment.',
      colSpan: 2,
    },
    {
      name: 'description',
      label: 'Session Description & Remarks',
      type: 'textarea',
      required: false,
      placeholder: 'Optional notes regarding academic term dates or registration policies...',
      colSpan: 2,
    },
  ];

  // ─── Stat Cards Computed ───────────────────────────────────────────────────
  readonly statCards = computed<TableStatCard[]>(() => {
    const list = this.sessions();
    const total = list.length;
    const active = list.filter((s) => s.status === 'ACTIVE' || s.status === 'Active').length;
    const inactive = list.filter((s) => s.status === 'INACTIVE' || s.status === 'Inactive').length;
    const archived = list.filter((s) => s.isArchived || s.status === 'ARCHIVED').length;
    const inView = total; // dynamically aligned with current filtered count in child component

    return [
      { label: 'TOTAL', value: total, color: 'blue' },
      { label: 'ACTIVE', value: active, color: 'emerald' },
      { label: 'INACTIVE', value: inactive, color: 'amber' },
      { label: 'ARCHIVED', value: archived, color: 'purple' },
      { label: 'IN VIEW', value: inView, color: 'sky' },
    ];
  });

  ngOnInit() {
    this.fetchSessions();
  }

  fetchSessions() {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ academicSessions: AcademicSession[] }>(GET_ACADEMIC_SESSIONS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.sessions.set(res?.academicSessions || []);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Error fetching academic sessions:', err);
          this.errorMessage.set('Could not load academic sessions. Please refresh or try again.');
        },
      });
  }

  // ─── Dynamic Form Submit Handler (Add or Edit) ─────────────────────────────
  onFormSubmit(event: { mode: 'add' | 'edit'; data: Record<string, any>; rowId?: any }) {
    const input: AcademicSessionInput = {
      name: event.data['name'],
      code: event.data['code'],
      startDate: event.data['startDate'] || null,
      endDate: event.data['endDate'] || null,
      status: event.data['status'] || 'ACTIVE',
      isCurrent: Boolean(event.data['isCurrent']),
      isArchived: false,
      description: event.data['description'] || null,
      organizationId: this.currentOrg()?.id,
    };

    if (event.mode === 'add') {
      this.graphql
        .mutate<{ createAcademicSession: AcademicSession }>(CREATE_ACADEMIC_SESSION_MUTATION, { input })
        .subscribe({
          next: (res) => {
            this.errorMessage.set('');
            this.showToast(`Academic session '${res.createAcademicSession.name}' created successfully!`);
            this.fetchSessions();
          },
          error: (err) => {
            console.error('Error creating academic session:', err);
            this.errorMessage.set(err?.message || 'Failed to create academic session.');
          },
        });
    } else if (event.mode === 'edit' && event.rowId) {
      this.graphql
        .mutate<{ updateAcademicSession: AcademicSession }>(UPDATE_ACADEMIC_SESSION_MUTATION, {
          id: event.rowId,
          input,
        })
        .subscribe({
          next: (res) => {
            this.errorMessage.set('');
            this.showToast(`Academic session '${res.updateAcademicSession.name}' updated successfully!`);
            this.fetchSessions();
          },
          error: (err) => {
            console.error('Error updating academic session:', err);
            this.errorMessage.set(err?.message || 'Failed to update academic session.');
          },
        });
    }
  }

  // ─── Row Action Dispatcher ─────────────────────────────────────────────────
  onRowAction(event: { action: string; row: AcademicSession }) {
    const { action, row } = event;

    if (action === 'set-current') {
      this.setCurrentSession(row);
    } else if (action === 'toggle-archive') {
      this.toggleArchiveSession(row);
    } else if (action === 'delete') {
      this.deletingSession.set(row);
      this.isDeleteModalOpen.set(true);
    }
  }

  setCurrentSession(session: AcademicSession) {
    this.graphql
      .mutate<{ setCurrentAcademicSession: AcademicSession }>(SET_CURRENT_ACADEMIC_SESSION_MUTATION, {
        id: session.id,
      })
      .subscribe({
        next: (res) => {
          this.showToast(`'${res.setCurrentAcademicSession.name}' is now the current active session.`);
          this.fetchSessions();
        },
        error: (err) => {
          console.error('Error setting current academic session:', err);
          this.errorMessage.set(err?.message || 'Failed to set current session.');
        },
      });
  }

  toggleArchiveSession(session: AcademicSession) {
    this.graphql
      .mutate<{ toggleArchiveAcademicSession: AcademicSession }>(TOGGLE_ARCHIVE_ACADEMIC_SESSION_MUTATION, {
        id: session.id,
      })
      .subscribe({
        next: (res) => {
          const actionText = res.toggleArchiveAcademicSession.isArchived ? 'archived' : 'restored';
          this.showToast(`Session '${session.name}' has been ${actionText}.`);
          this.fetchSessions();
        },
        error: (err) => {
          console.error('Error toggling archive on session:', err);
          this.errorMessage.set(err?.message || 'Failed to archive session.');
        },
      });
  }

  confirmDelete() {
    const session = this.deletingSession();
    if (!session) return;

    this.isDeleting.set(true);
    this.graphql
      .mutate<{ deleteAcademicSession: boolean }>(DELETE_ACADEMIC_SESSION_MUTATION, {
        id: session.id,
      })
      .subscribe({
        next: () => {
          this.isDeleting.set(false);
          this.isDeleteModalOpen.set(false);
          this.showToast(`Session '${session.name}' deleted successfully.`);
          this.fetchSessions();
        },
        error: (err) => {
          this.isDeleting.set(false);
          console.error('Error deleting academic session:', err);
          this.errorMessage.set(err?.message || 'Failed to delete academic session.');
        },
      });
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────
  showToast(msg: string) {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 4000);
  }

  formatDate(dateStr?: string | null): string {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }
}
