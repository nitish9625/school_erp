import { Component, OnInit, signal, computed, inject, effect, untracked, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { DataTableComponent, TableColumn, TableStatCard, TableRowAction, DynamicFormField } from '../../../core/shared/data-table';
import { Campus, CampusInput } from '../../../core/interfaces';
import {
  GET_CAMPUSES_QUERY,
  CREATE_CAMPUS_MUTATION,
  UPDATE_CAMPUS_MUTATION,
  DELETE_CAMPUS_MUTATION,
  TOGGLE_ARCHIVE_CAMPUS_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-campuses',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './campuses.html',
})
export class CampusesPage implements OnInit {
  @ViewChild('campusesDataTable') campusesDataTable?: DataTableComponent<Campus>;

  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  constructor() {
    effect(() => {
      this.currentOrg();
      untracked(() => {
        this.fetchCampuses();
      });
    });
  }

  // Data signals
  readonly campuses = signal<Campus[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Modals
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingCampus = signal<Campus | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // ─── Table Columns Configuration ──────────────────────────────────────────
  readonly tableColumns: TableColumn<Campus>[] = [
    {
      key: 'code',
      header: 'CODE',
      sortable: true,
      width: '120px',
    },
    {
      key: 'name',
      header: 'CAMPUS',
      sortable: true,
      formatter: (val, row) => (row.isMain ? `${val} (Main)` : val),
    },
    {
      key: 'description',
      header: 'DESCRIPTION',
      sortable: false,
      formatter: (val) => val || '—',
    },
    {
      key: 'displayOrder',
      header: 'ORDER',
      sortable: true,
      align: 'center',
      width: '90px',
      formatter: (val) => String(val ?? 1),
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
      },
      formatter: (_val, row) => (row.isActive ? 'Active' : 'Inactive'),
    },
  ];

  // ─── Stat Cards Metrics ───────────────────────────────────────────────────
  readonly statCards = computed<TableStatCard[]>(() => {
    const list = this.campuses();
    const total = list.length;
    const active = list.filter((c) => c.isActive && !c.isArchived).length;
    const inactive = list.filter((c) => !c.isActive && !c.isArchived).length;
    const archived = list.filter((c) => c.isArchived).length;

    return [
      { label: 'TOTAL', value: total, color: 'blue' },
      { label: 'ACTIVE', value: active, color: 'emerald' },
      { label: 'INACTIVE', value: inactive, color: 'amber' },
      { label: 'ARCHIVED', value: archived, color: 'purple' },
      { label: 'IN VIEW', value: total, color: 'sky' },
    ];
  });

  // ─── Dynamic Add / Edit Modal Form Fields (Exact match to Image 2) ─────────
  readonly dynamicFormFields: DynamicFormField[] = [
    {
      name: 'code',
      label: 'Campus Code',
      type: 'text',
      required: true,
      placeholder: 'e.g. MAIN, NORTH-01',
      colSpan: 1,
    },
    {
      name: 'name',
      label: 'Campus Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Main Campus, North Campus',
      colSpan: 1,
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      colSpan: 2,
      placeholder: 'Optional branch location notes or address remarks...',
    },
    {
      name: 'displayOrder',
      label: 'Display Order',
      type: 'number',
      defaultValue: 1,
      colSpan: 1,
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      required: true,
      defaultValue: 'Active',
      options: [
        { label: 'Active', value: 'Active' },
        { label: 'Inactive', value: 'Inactive' },
      ],
      colSpan: 1,
    },
  ];

  // ─── Table Row Actions ─────────────────────────────────────────────────────
  readonly tableRowActions: TableRowAction<Campus>[] = [
    {
      id: 'edit',
      label: 'Edit Campus',
      icon: 'ri-edit-line',
    },
    {
      id: 'toggle-archive',
      label: 'Archive / Unarchive',
      icon: 'ri-archive-line',
    },
    {
      id: 'delete',
      label: 'Delete Campus',
      icon: 'ri-delete-bin-line',
      danger: true,
      divider: true,
    },
  ];

  ngOnInit(): void {
    this.fetchCampuses();
  }

  // ─── Fetch Campuses ───────────────────────────────────────────────────────
  fetchCampuses(): void {
    const org = this.currentOrg();
    const orgId = org?.id;

    this.isLoading.set(true);
    this.graphql
      .query<{ campuses: any[] }>(GET_CAMPUSES_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const rawList = res?.campuses || [];
          const normalized: Campus[] = rawList.map((item) => ({
            id: item.id,
            code: item.code,
            name: item.name,
            description: item.description,
            displayOrder: item.displayOrder ?? 1,
            isMain: item.isMain,
            address: item.address,
            phone: item.phone,
            email: item.email,
            isActive: item.isActive,
            isArchived: item.isArchived,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
            organization: item.organization,
          }));
          this.campuses.set(normalized);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to fetch campuses:', err);
          this.errorMessage.set('Could not load campuses. Please check backend connection.');
        },
      });
  }

  // ─── Handle Form Submit (Add or Edit) ──────────────────────────────────────
  onFormSubmit(event: { mode: 'add' | 'edit'; data: Record<string, any>; rowId?: any }): void {
    const { mode, data, rowId } = event;
    const org = this.currentOrg();

    const input: CampusInput = {
      code: data['code']?.trim(),
      name: data['name']?.trim(),
      description: data['description']?.trim() || null,
      displayOrder: Number(data['displayOrder'] || 1),
      isActive: data['status'] === 'Active' || data['status'] === 'ACTIVE' || data['isActive'] === true,
      isArchived: false,
      organizationId: org?.id || null,
    };

    if (mode === 'add') {
      this.graphql.mutate<{ createCampus: any }>(CREATE_CAMPUS_MUTATION, { input }).subscribe({
        next: () => {
          this.showToast('Campus successfully created.');
          this.fetchCampuses();
        },
        error: (err) => {
          console.error('Error creating campus:', err);
          this.errorMessage.set(err?.message || 'Failed to create campus.');
        },
      });
    } else {
      this.graphql.mutate<{ updateCampus: any }>(UPDATE_CAMPUS_MUTATION, { id: rowId, input }).subscribe({
        next: () => {
          this.showToast('Campus successfully updated.');
          this.fetchCampuses();
        },
        error: (err) => {
          console.error('Error updating campus:', err);
          this.errorMessage.set(err?.message || 'Failed to update campus.');
        },
      });
    }
  }

  // ─── Handle Table Row Actions ──────────────────────────────────────────────
  onRowAction(event: { action: string; row: Campus }): void {
    const { action, row } = event;

    if (action === 'edit') {
      this.campusesDataTable?.openEditModal({
        ...row,
        status: row.isActive ? 'Active' : 'Inactive',
      });
    } else if (action === 'toggle-archive') {
      this.toggleArchive(row);
    } else if (action === 'delete') {
      this.deletingCampus.set(row);
      this.isDeleteModalOpen.set(true);
    }
  }

  // ─── Archive / Unarchive Action ────────────────────────────────────────────
  toggleArchive(campus: Campus): void {
    this.graphql.mutate<{ toggleArchiveCampus: any }>(TOGGLE_ARCHIVE_CAMPUS_MUTATION, { id: campus.id }).subscribe({
      next: (res) => {
        const isNowArchived = res?.toggleArchiveCampus?.isArchived;
        this.showToast(`Campus "${campus.name}" is now ${isNowArchived ? 'archived' : 'active'}.`);
        this.fetchCampuses();
      },
      error: (err) => {
        console.error('Error toggling archive for campus:', err);
        this.errorMessage.set('Could not update archive status.');
      },
    });
  }

  // ─── Delete Confirmation ───────────────────────────────────────────────────
  confirmDelete(): void {
    const target = this.deletingCampus();
    if (!target) return;

    this.isDeleting.set(true);
    this.graphql.mutate<{ deleteCampus: boolean }>(DELETE_CAMPUS_MUTATION, { id: target.id }).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.isDeleteModalOpen.set(false);
        this.deletingCampus.set(null);
        this.showToast(`Campus "${target.name}" has been deleted.`);
        this.fetchCampuses();
      },
      error: (err) => {
        this.isDeleting.set(false);
        console.error('Failed to delete campus:', err);
        this.errorMessage.set(err?.message || 'Could not delete campus.');
      },
    });
  }

  // ─── Utility Feedback Helpers ──────────────────────────────────────────────
  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 4000);
  }
}
