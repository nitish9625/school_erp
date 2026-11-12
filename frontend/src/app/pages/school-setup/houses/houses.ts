import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { House, HouseInput } from '../../../core/interfaces';
import {
  GET_HOUSES_QUERY,
  SAVE_HOUSE_MUTATION,
  DELETE_HOUSE_MUTATION,
  TOGGLE_HOUSE_STATUS_MUTATION,
  TOGGLE_HOUSE_ARCHIVE_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-houses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './houses.html',
})
export class HousesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly houses = signal<House[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Filters (matching Screenshot 2)
  readonly searchQuery = signal<string>('');
  readonly filterArchived = signal<string>('HIDE'); // 'HIDE' | 'SHOW' | 'ONLY'
  readonly filterVisibility = signal<string>('ACTIVE_VIEW'); // 'ACTIVE_VIEW' | 'ALL' | 'INACTIVE_VIEW'
  readonly selectedIds = signal<Set<string>>(new Set());

  // Modals state
  readonly isModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly editingHouse = signal<House | null>(null);
  readonly deletingHouse = signal<House | null>(null);
  readonly activeActionMenuId = signal<string | null>(null);

  // Form Fields (matching Screenshot 3)
  readonly formName = signal<string>('');
  readonly formColor = signal<string>('#2563eb');
  readonly formMentor = signal<string>('');
  readonly formStatus = signal<string>('ACTIVE'); // 'Active' | 'Inactive'

  // Overview Counts (matching Screenshot 2: TOTAL, ACTIVE, INACTIVE, ARCHIVED, IN VIEW)
  readonly totalCount = computed(() => this.houses().length);
  readonly activeCount = computed(
    () => this.houses().filter((h) => (h.status === 'ACTIVE' || h.isActive) && !h.isArchived).length
  );
  readonly inactiveCount = computed(
    () => this.houses().filter((h) => (h.status === 'INACTIVE' || !h.isActive) && !h.isArchived).length
  );
  readonly archivedCount = computed(
    () => this.houses().filter((h) => h.isArchived || h.status === 'ARCHIVED').length
  );

  // Filtered in-view list
  readonly filteredHouses = computed(() => {
    let list = this.houses();
    const query = this.searchQuery().trim().toLowerCase();
    const archivedFilter = this.filterArchived();
    const visFilter = this.filterVisibility();

    // 1. Archived filter
    if (archivedFilter === 'HIDE') {
      list = list.filter((h) => !h.isArchived && h.status !== 'ARCHIVED');
    } else if (archivedFilter === 'ONLY') {
      list = list.filter((h) => h.isArchived || h.status === 'ARCHIVED');
    }

    // 2. Visibility / Status filter
    if (visFilter === 'ACTIVE_VIEW') {
      list = list.filter((h) => h.status === 'ACTIVE' || (h.isActive && !h.isArchived));
    } else if (visFilter === 'INACTIVE_VIEW') {
      list = list.filter((h) => h.status === 'INACTIVE' || (!h.isActive && !h.isArchived));
    }

    // 3. Search query
    if (query) {
      list = list.filter(
        (h) =>
          h.name.toLowerCase().includes(query) ||
          (h.mentor && h.mentor.toLowerCase().includes(query)) ||
          h.color.toLowerCase().includes(query)
      );
    }

    return list;
  });

  readonly inViewCount = computed(() => this.filteredHouses().length);

  readonly isAllSelected = computed(() => {
    const visible = this.filteredHouses();
    return visible.length > 0 && visible.every((h) => this.selectedIds().has(h.id));
  });

  constructor() {
    effect(() => {
      this.currentOrg();
      this.loadHouses();
    });
  }

  ngOnInit(): void {
    this.loadHouses();
  }

  // ─── Data Loading ──────────────────────────────────────────────────────────

  loadHouses(): void {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ houses: House[] }>(GET_HOUSES_QUERY, {
        organizationId: orgId ? String(orgId) : null,
        includeArchived: true,
      })
      .subscribe({
        next: (res) => {
          this.houses.set(res?.houses || []);
          this.isLoading.set(false);
        },
        error: (err: any) => {
          console.error('Failed to load houses:', err);
          this.showError('Unable to load houses from server.');
          this.isLoading.set(false);
        },
      });
  }

  // ─── Selection Management ──────────────────────────────────────────────────

  toggleSelectAll(): void {
    const current = new Set(this.selectedIds());
    const visible = this.filteredHouses();

    if (this.isAllSelected()) {
      visible.forEach((h) => current.delete(h.id));
    } else {
      visible.forEach((h) => current.add(h.id));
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
    this.editingHouse.set(null);
    this.formName.set('');
    this.formColor.set('#2563eb');
    this.formMentor.set('');
    this.formStatus.set('ACTIVE');
    this.isModalOpen.set(true);
  }

  openEditModal(house: House): void {
    this.closeActionMenu();
    this.editingHouse.set(house);
    this.formName.set(house.name);
    this.formColor.set(house.color || '#2563eb');
    this.formMentor.set(house.mentor || '');
    this.formStatus.set(house.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingHouse.set(null);
  }

  // ─── CRUD Actions ──────────────────────────────────────────────────────────

  saveHouse(): void {
    const name = this.formName().trim();
    if (!name) {
      this.showError('House name is required.');
      return;
    }

    this.isSaving.set(true);
    const orgId = this.currentOrg()?.id;
    const editing = this.editingHouse();

    const input: HouseInput = {
      id: editing ? editing.id : null,
      name,
      color: this.formColor() || '#2563eb',
      mentor: this.formMentor().trim() || null,
      status: this.formStatus(),
      organizationId: orgId ? String(orgId) : null,
    };

    this.graphql
      .mutate<{ saveHouse: House }>(SAVE_HOUSE_MUTATION, { input })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeModal();
          this.showToast(editing ? 'House updated successfully.' : 'House created successfully.');
          this.loadHouses();
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to save house:', err);
          this.showError(err?.message || 'Error saving house.');
        },
      });
  }

  confirmDelete(house: House): void {
    this.closeActionMenu();
    this.deletingHouse.set(house);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingHouse.set(null);
  }

  deleteHouse(): void {
    const house = this.deletingHouse();
    if (!house) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteHouse: boolean }>(DELETE_HOUSE_MUTATION, { id: house.id })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeDeleteModal();
          this.showToast(`House "${house.name}" deleted.`);
          this.loadHouses();
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to delete house:', err);
          this.showError(err?.message || 'Error deleting house.');
        },
      });
  }

  toggleStatus(house: House): void {
    this.closeActionMenu();
    this.graphql
      .mutate<{ toggleHouseStatus: House }>(TOGGLE_HOUSE_STATUS_MUTATION, { id: house.id })
      .subscribe({
        next: (res: any) => {
          const newStatus = res?.toggleHouseStatus?.status || 'UPDATED';
          this.showToast(`House status set to ${newStatus}.`);
          this.loadHouses();
        },
        error: (err: any) => {
          console.error('Error toggling status:', err);
          this.showError('Unable to toggle house status.');
        },
      });
  }

  toggleArchive(house: House): void {
    this.closeActionMenu();
    this.graphql
      .mutate<{ toggleHouseArchive: House }>(TOGGLE_HOUSE_ARCHIVE_MUTATION, { id: house.id })
      .subscribe({
        next: (res: any) => {
          const isArchived = res?.toggleHouseArchive?.isArchived;
          this.showToast(isArchived ? 'House archived.' : 'House restored from archive.');
          this.loadHouses();
        },
        error: (err: any) => {
          console.error('Error toggling archive:', err);
          this.showError('Unable to toggle archive.');
        },
      });
  }

  exportCSV(): void {
    const data = this.filteredHouses();
    if (!data.length) {
      this.showError('No houses to export.');
      return;
    }

    const headers = ['House Name', 'Color', 'Mentor', 'Status'];
    const rows = data.map((h) => [
      `"${h.name.replace(/"/g, '""')}"`,
      `"${h.color}"`,
      `"${(h.mentor || '').replace(/"/g, '""')}"`,
      `"${h.status || (h.isActive ? 'Active' : 'Inactive')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `houses_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.showToast('Houses exported to CSV.');
  }

  printList(): void {
    window.print();
  }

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

