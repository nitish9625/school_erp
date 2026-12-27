import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  Teacher,
  Department,
  Designation,
  STANDARD_DEPARTMENTS,
  STANDARD_DESIGNATIONS,
} from '../../../core/interfaces';
import {
  GET_TEACHERS_QUERY,
  DELETE_TEACHER_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './employees.html',
})
export class EmployeesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly employees = signal<Teacher[]>([]);
  readonly departments = signal<Department[]>(STANDARD_DEPARTMENTS);
  readonly designations = signal<Designation[]>(STANDARD_DESIGNATIONS);
  readonly isLoading = signal<boolean>(false);

  // Filters & Search
  readonly searchQuery = signal<string>('');
  readonly selectedDepartment = signal<string>('');
  readonly selectedDesignation = signal<string>('');
  readonly selectedStatus = signal<string>('');
  readonly selectedCategory = signal<string>('');
  readonly activeStatFilter = signal<string | null>(null);

  readonly viewMode = signal<'table' | 'cards'>('table');
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Selected row IDs for bulk actions
  readonly selectedIds = signal<Set<string>>(new Set());

  // View details modal
  readonly viewingEmployee = signal<Teacher | null>(null);
  readonly isViewModalOpen = signal<boolean>(false);

  // Delete modal
  readonly deletingEmployee = signal<Teacher | null>(null);
  readonly isDeleteModalOpen = signal<boolean>(false);

  // Statistics KPI computation
  readonly totalCount = computed(() => this.employees().length);
  readonly activeCount = computed(
    () => this.employees().filter((e) => (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length
  );
  readonly onLeaveCount = computed(
    () => this.employees().filter((e) => (e.status || '').toUpperCase() === 'ON_LEAVE').length
  );
  readonly resignedCount = computed(
    () =>
      this.employees().filter((e) =>
        ['RESIGNED', 'TERMINATED', 'RETIRED'].includes((e.status || '').toUpperCase())
      ).length
  );

  readonly filteredEmployees = computed(() => {
    let list = this.employees();
    const query = this.searchQuery().trim().toLowerCase();
    const dept = this.selectedDepartment();
    const desig = this.selectedDesignation();
    const stat = this.selectedStatus();
    const statFilter = this.activeStatFilter();

    if (statFilter) {
      if (statFilter === 'active') {
        list = list.filter((e) => (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE');
      } else if (statFilter === 'on_leave') {
        list = list.filter((e) => (e.status || '').toUpperCase() === 'ON_LEAVE');
      } else if (statFilter === 'resigned') {
        list = list.filter((e) =>
          ['RESIGNED', 'TERMINATED', 'RETIRED'].includes((e.status || '').toUpperCase())
        );
      }
    } else if (stat) {
      list = list.filter((e) => (e.status || '').toUpperCase() === stat.toUpperCase());
    }

    if (dept) {
      list = list.filter((e) => e.department === dept);
    }

    if (desig) {
      list = list.filter((e) => e.designation === desig);
    }

    if (query) {
      list = list.filter(
        (e) =>
          e.firstName.toLowerCase().includes(query) ||
          e.lastName.toLowerCase().includes(query) ||
          e.employeeId.toLowerCase().includes(query) ||
          (e.email && e.email.toLowerCase().includes(query)) ||
          (e.phoneNumber && e.phoneNumber.includes(query))
      );
    }

    return list;
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadEmployees();
      }
    });
  }

  ngOnInit(): void {
    this.departments.set(STANDARD_DEPARTMENTS);
    this.designations.set(STANDARD_DESIGNATIONS);
    this.loadEmployees();
  }

  loadEmployees(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    this.isLoading.set(true);

    this.graphql
      .query<{ teachers: Teacher[] }>(GET_TEACHERS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res: { teachers: Teacher[] }) => {
          this.isLoading.set(false);
          this.employees.set(res?.teachers || []);
        },
        error: (err: any) => {
          this.isLoading.set(false);
          console.error('Failed to load employees:', err);
        },
      });
  }

  setStatFilter(type: string): void {
    if (this.activeStatFilter() === type) {
      this.activeStatFilter.set(null);
    } else {
      this.activeStatFilter.set(type);
    }
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedDepartment.set('');
    this.selectedDesignation.set('');
    this.selectedStatus.set('');
    this.selectedCategory.set('');
    this.activeStatFilter.set(null);
  }

  toggleSelectAll(): void {
    const all = this.filteredEmployees();
    const current = this.selectedIds();
    if (current.size === all.length) {
      this.selectedIds.set(new Set());
    } else {
      this.selectedIds.set(new Set(all.map((e) => String(e.id))));
    }
  }

  toggleSelect(id: string): void {
    const set = new Set(this.selectedIds());
    if (set.has(id)) {
      set.delete(id);
    } else {
      set.add(id);
    }
    this.selectedIds.set(set);
  }

  isSelected(id: string): boolean {
    return this.selectedIds().has(String(id));
  }

  viewEmployee(emp: Teacher): void {
    this.viewingEmployee.set(emp);
    this.isViewModalOpen.set(true);
  }

  parsedCustomFields(emp: Teacher | null): { label: string; value: string }[] {
    if (!emp?.customFieldsJson) return [];
    try {
      const parsed = JSON.parse(emp.customFieldsJson);
      if (!parsed || typeof parsed !== 'object') return [];
      const ignoreEmpty = (v: any) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
      return Object.entries(parsed)
        .filter(([, v]) => !ignoreEmpty(v))
        .map(([k, v]) => ({
          label: k.replace(/^custom_/, '').replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          value: Array.isArray(v) ? v.join(', ') : String(v),
        }));
    } catch {
      return [];
    }
  }

  closeViewModal(): void {
    this.isViewModalOpen.set(false);
    this.viewingEmployee.set(null);
  }

  confirmDelete(emp: Teacher): void {
    this.deletingEmployee.set(emp);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingEmployee.set(null);
  }

  deleteEmployee(): void {
    const emp = this.deletingEmployee();
    if (!emp) return;

    this.graphql.mutate(DELETE_TEACHER_MUTATION, { id: emp.id }).subscribe({
      next: () => {
        this.closeDeleteModal();
        this.showToast(`Employee ${emp.firstName} ${emp.lastName} deleted successfully`);
        this.loadEmployees();
      },
      error: (err: any) => {
        console.error('Delete error:', err);
        this.errorMessage.set(err.message || 'Failed to delete employee.');
      },
    });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3500);
  }
}
