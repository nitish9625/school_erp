import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../../core/services';
import { SubjectCategory, SubjectCategoryInput } from '../../../core/interfaces';
import {
  GET_SUBJECT_CATEGORIES_QUERY,
  SAVE_SUBJECT_CATEGORY_MUTATION,
  DELETE_SUBJECT_CATEGORY_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-subject-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './subject-categories.html',
})
export class SubjectCategoriesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly categories = signal<SubjectCategory[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Search filter
  readonly searchQuery = signal<string>('');

  // Modals state
  readonly isModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly editingCategory = signal<SubjectCategory | null>(null);
  readonly deletingCategory = signal<SubjectCategory | null>(null);

  // Form Fields
  readonly formName = signal<string>('');
  readonly formCode = signal<string>('');
  readonly formDescription = signal<string>('');
  readonly formOrder = signal<number>(0);
  readonly formIsActive = signal<boolean>(true);

  // Filtered categories
  readonly filteredCategories = computed(() => {
    const list = this.categories();
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.code.toLowerCase().includes(query) ||
        (c.description && c.description.toLowerCase().includes(query))
    );
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadCategories();
      }
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    const org = this.currentOrg();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.graphql
      .query<{ subjectCategories: SubjectCategory[] }>(GET_SUBJECT_CATEGORIES_QUERY, {
        organizationId: org?.id ? String(org.id) : null,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const data = res?.subjectCategories || [];
          this.categories.set(data);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to load subject categories:', err);
          this.errorMessage.set('Failed to load subject categories. Please try again.');
        },
      });
  }

  openCreateModal(): void {
    this.editingCategory.set(null);
    this.formName.set('');
    this.formCode.set('');
    this.formDescription.set('');
    this.formOrder.set(this.categories().length + 1);
    this.formIsActive.set(true);
    this.errorMessage.set('');
    this.isModalOpen.set(true);
  }

  openEditModal(cat: SubjectCategory): void {
    this.editingCategory.set(cat);
    this.formName.set(cat.name);
    this.formCode.set(cat.code);
    this.formDescription.set(cat.description || '');
    this.formOrder.set(cat.displayOrder || 0);
    this.formIsActive.set(cat.isActive !== false);
    this.errorMessage.set('');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingCategory.set(null);
  }

  saveCategory(): void {
    const name = this.formName().trim();
    let code = this.formCode().trim();
    if (!name) {
      this.errorMessage.set('Category name is required.');
      return;
    }
    if (!code) {
      code = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    }

    const org = this.currentOrg();
    if (!org?.id) {
      this.errorMessage.set('No active organization selected.');
      return;
    }

    const input: SubjectCategoryInput = {
      organizationId: String(org.id),
      name,
      code,
      description: this.formDescription().trim() || null,
      displayOrder: this.formOrder(),
    };

    const editing = this.editingCategory();
    if (editing) {
      input.id = editing.id;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.graphql
      .mutate<{ saveSubjectCategory: SubjectCategory }>(SAVE_SUBJECT_CATEGORY_MUTATION, { input })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          if (res?.saveSubjectCategory?.id) {
            this.showToast(editing ? 'Subject category updated successfully' : 'Subject category created successfully');
            this.closeModal();
            this.loadCategories();
          } else {
            this.errorMessage.set('Failed to save subject category.');
          }
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error saving subject category:', err);
          this.errorMessage.set(err.message || 'An error occurred while saving.');
        },
      });
  }

  confirmDelete(cat: SubjectCategory): void {
    this.deletingCategory.set(cat);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingCategory.set(null);
  }

  deleteCategory(): void {
    const target = this.deletingCategory();
    if (!target) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteSubjectCategory: boolean }>(DELETE_SUBJECT_CATEGORY_MUTATION, {
        id: target.id,
      })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          if (res?.deleteSubjectCategory) {
            this.showToast('Subject category deleted successfully');
            this.closeDeleteModal();
            this.loadCategories();
          } else {
            this.errorMessage.set('Failed to delete category.');
          }
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error deleting category:', err);
          this.errorMessage.set(err.message || 'An error occurred while deleting.');
        },
      });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 3500);
  }
}
