import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { GraphQLService, AuthService } from '../../../core/services';
import { Subject, SubjectInput, SubjectCategory } from '../../../core/interfaces';
import {
  GET_SUBJECTS_QUERY,
  GET_SUBJECT_CATEGORIES_QUERY,
  SAVE_SUBJECT_MUTATION,
  DELETE_SUBJECT_MUTATION,
  TOGGLE_SUBJECT_STATUS_MUTATION,
  TOGGLE_SUBJECT_ARCHIVE_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-subjects',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './subjects.html',
})
export class SubjectsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly subjects = signal<Subject[]>([]);
  readonly categories = signal<SubjectCategory[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Search & Filter
  readonly searchQuery = signal<string>('');
  readonly filterCategory = signal<string>('ALL');
  readonly filterView = signal<string>('ALL'); // 'ALL' | 'ACTIVE' | 'ARCHIVED'
  readonly selectedIds = signal<Set<string>>(new Set());
  readonly activeActionMenuId = signal<string | null>(null);

  // Pagination
  readonly rowsPerPage = signal<number>(25);
  readonly currentPage = signal<number>(1);

  // Drawer & Modals state
  readonly isDrawerOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly isColumnModalOpen = signal<boolean>(false);
  readonly editingSubject = signal<Subject | null>(null);
  readonly deletingSubject = signal<Subject | null>(null);

  // Form Fields (matching Screenshot 5)
  readonly formCode = signal<string>('');
  readonly formName = signal<string>('');
  readonly formShortName = signal<string>('');
  readonly formCategory = signal<string>('Core');
  readonly formStatus = signal<string>('ACTIVE'); // 'ACTIVE' | 'INACTIVE'
  readonly formDescription = signal<string>('');

  // Column visibility
  readonly visibleColumns = signal<{ [key: string]: boolean }>({
    code: true,
    name: true,
    shortName: true,
    category: true,
    status: true,
    description: true,
  });

  // Filtered List
  readonly filteredSubjects = computed(() => {
    let list = this.subjects();
    const query = this.searchQuery().trim().toLowerCase();
    const cat = this.filterCategory();
    const view = this.filterView();

    // 1. View / Status Filter
    if (view === 'ACTIVE') {
      list = list.filter((s) => s.status === 'ACTIVE' || (s.isActive && !s.isArchived));
    } else if (view === 'ARCHIVED') {
      list = list.filter((s) => s.isArchived || s.status === 'ARCHIVED');
    }

    // 2. Category Filter
    if (cat !== 'ALL') {
      list = list.filter((s) => s.category?.toLowerCase() === cat.toLowerCase());
    }

    // 3. Search query (code or name)
    if (query) {
      list = list.filter(
        (s) =>
          s.code.toLowerCase().includes(query) ||
          s.name.toLowerCase().includes(query) ||
          (s.shortName && s.shortName.toLowerCase().includes(query)) ||
          (s.description && s.description.toLowerCase().includes(query))
      );
    }

    return list;
  });

  // Paginated List
  readonly paginatedSubjects = computed(() => {
    const list = this.filteredSubjects();
    const perPage = this.rowsPerPage();
    const page = this.currentPage();
    const start = (page - 1) * perPage;
    return list.slice(start, start + perPage);
  });

  readonly allSelected = computed(() => {
    const visible = this.paginatedSubjects();
    if (visible.length === 0) return false;
    const selected = this.selectedIds();
    return visible.every((s) => selected.has(s.id));
  });

  readonly selectedCount = computed(() => this.selectedIds().size);

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadCategories();
        this.loadSubjects();
      }
    });
  }

  ngOnInit(): void {
    // Check query params for preset category filter
    this.route.queryParams.subscribe((params) => {
      if (params['category']) {
        this.filterCategory.set(params['category']);
      }
    });

    this.loadCategories();
    this.loadSubjects();
  }

  loadCategories(): void {
    const org = this.currentOrg();
    this.graphql
      .query<{ subjectCategories: SubjectCategory[] }>(GET_SUBJECT_CATEGORIES_QUERY, {
        organizationId: org?.id ? String(org.id) : null,
      })
      .subscribe({
        next: (res) => {
          const raw = res?.subjectCategories || [];
          const seen = new Set<string>();
          const unique = raw.filter((c) => {
            const k = (c.name || '').trim().toLowerCase();
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
          });
          this.categories.set(unique);
        },
        error: (err) => console.error('Failed to load categories:', err),
      });
  }

  loadSubjects(): void {
    const org = this.currentOrg();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.graphql
      .query<{ subjects: Subject[] }>(GET_SUBJECTS_QUERY, {
        organizationId: org?.id ? String(org.id) : null,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const data = res?.subjects || [];
          this.subjects.set(data);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to load subjects:', err);
          this.errorMessage.set('Failed to load subjects. Please try again.');
        },
      });
  }

  openCreateDrawer(): void {
    this.editingSubject.set(null);
    this.formCode.set('');
    this.formName.set('');
    this.formShortName.set('');
    const firstCat = this.categories()[0];
    this.formCategory.set(firstCat ? firstCat.name : 'Core');
    this.formStatus.set('ACTIVE');
    this.formDescription.set('');
    this.errorMessage.set('');
    this.isDrawerOpen.set(true);
  }

  openEditDrawer(subject: Subject): void {
    this.editingSubject.set(subject);
    this.formCode.set(subject.code);
    this.formName.set(subject.name);
    this.formShortName.set(subject.shortName || '');
    this.formCategory.set(subject.category || 'Core');
    this.formStatus.set(subject.status || (subject.isActive ? 'ACTIVE' : 'INACTIVE'));
    this.formDescription.set(subject.description || '');
    this.errorMessage.set('');
    this.isDrawerOpen.set(true);
    this.activeActionMenuId.set(null);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
    this.editingSubject.set(null);
  }

  saveSubject(): void {
    const code = this.formCode().trim();
    const name = this.formName().trim();

    if (!code) {
      this.errorMessage.set('Subject code is required.');
      return;
    }
    if (!name) {
      this.errorMessage.set('Subject name is required.');
      return;
    }

    const org = this.currentOrg();
    if (!org?.id) {
      this.errorMessage.set('No active organization selected.');
      return;
    }

    const input: SubjectInput = {
      organizationId: String(org.id),
      code,
      name,
      shortName: this.formShortName().trim() || null,
      category: this.formCategory() || 'Core',
      status: this.formStatus(),
      description: this.formDescription().trim() || null,
    };

    const editing = this.editingSubject();
    if (editing) {
      input.id = editing.id;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.graphql
      .mutate<{ saveSubject: Subject }>(SAVE_SUBJECT_MUTATION, { input })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          if (res?.saveSubject?.id) {
            this.showToast(editing ? 'Subject updated successfully' : 'Subject created successfully');
            this.closeDrawer();
            this.loadSubjects();
          } else {
            this.errorMessage.set('Failed to save subject.');
          }
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error saving subject:', err);
          this.errorMessage.set(err.message || 'An error occurred while saving.');
        },
      });
  }

  toggleStatus(subject: Subject): void {
    this.graphql
      .mutate<{ toggleSubjectStatus: Subject }>(TOGGLE_SUBJECT_STATUS_MUTATION, { id: subject.id })
      .subscribe({
        next: (res) => {
          if (res?.toggleSubjectStatus?.id) {
            this.showToast(`Subject status updated`);
            this.loadSubjects();
          }
        },
        error: (err) => console.error('Error toggling subject status:', err),
      });
    this.activeActionMenuId.set(null);
  }

  toggleArchive(subject: Subject): void {
    this.graphql
      .mutate<{ toggleSubjectArchive: Subject }>(TOGGLE_SUBJECT_ARCHIVE_MUTATION, { id: subject.id })
      .subscribe({
        next: (res) => {
          if (res?.toggleSubjectArchive?.id) {
            this.showToast(res.toggleSubjectArchive.isArchived ? 'Subject archived' : 'Subject restored');
            this.loadSubjects();
          }
        },
        error: (err) => console.error('Error archiving subject:', err),
      });
    this.activeActionMenuId.set(null);
  }

  confirmDelete(subject: Subject): void {
    this.deletingSubject.set(subject);
    this.isDeleteModalOpen.set(true);
    this.activeActionMenuId.set(null);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingSubject.set(null);
  }

  deleteSubject(): void {
    const target = this.deletingSubject();
    if (!target) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteSubject: boolean }>(DELETE_SUBJECT_MUTATION, {
        id: target.id,
      })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          if (res?.deleteSubject) {
            this.showToast('Subject deleted successfully');
            this.closeDeleteModal();
            this.loadSubjects();
          } else {
            this.errorMessage.set('Failed to delete subject.');
          }
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error deleting subject:', err);
          this.errorMessage.set(err.message || 'An error occurred while deleting.');
        },
      });
  }

  toggleSelectAll(): void {
    const visible = this.paginatedSubjects();
    const current = new Set(this.selectedIds());
    if (this.allSelected()) {
      visible.forEach((s) => current.delete(s.id));
    } else {
      visible.forEach((s) => current.add(s.id));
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

  toggleActionMenu(id: string, event: Event): void {
    event.stopPropagation();
    this.activeActionMenuId.update((curr) => (curr === id ? null : id));
  }

  exportCsv(): void {
    const list = this.filteredSubjects();
    const headers = ['Code', 'Subject Name', 'Short Name', 'Category', 'Status', 'Description'];
    const rows = list.map((s) => [
      `"${s.code.replace(/"/g, '""')}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${(s.shortName || '').replace(/"/g, '""')}"`,
      `"${(s.category || '').replace(/"/g, '""')}"`,
      `"${s.status || (s.isActive ? 'Active' : 'Inactive')}"`,
      `"${(s.description || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `subjects_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.showToast('CSV export downloaded');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 3500);
  }
}
