import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { Section, SectionInput } from '../../../core/interfaces';
import {
  GET_SECTIONS_QUERY,
  CREATE_SECTION_MUTATION,
  UPDATE_SECTION_MUTATION,
  DELETE_SECTION_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-sections',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sections.html',
})
export class SectionsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly sections = signal<Section[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  readonly searchQuery = signal<string>('');
  readonly isModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly editingSection = signal<Section | null>(null);
  readonly deletingSection = signal<Section | null>(null);

  readonly formName = signal<string>('');
  readonly formOrder = signal<number>(1);
  readonly formCapacity = signal<number>(40);

  readonly filteredSections = computed(() => {
    const list = this.sections();
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return list;
    return list.filter((s) => s.name.toLowerCase().includes(query));
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadSections();
      }
    });
  }

  ngOnInit(): void {
    this.loadSections();
  }

  loadSections(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    this.isLoading.set(true);

    this.graphql
      .query<{ sections: Section[] }>(GET_SECTIONS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.sections.set(res?.sections || []);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Error loading sections:', err);
        },
      });
  }

  openCreate(): void {
    this.editingSection.set(null);
    this.formName.set('');
    this.formOrder.set(this.sections().length + 1);
    this.formCapacity.set(40);
    this.errorMessage.set('');
    this.isModalOpen.set(true);
  }

  openEdit(sec: Section): void {
    this.editingSection.set(sec);
    this.formName.set(sec.name);
    this.formOrder.set(sec.displayOrder || 1);
    this.formCapacity.set(sec.capacity || 40);
    this.errorMessage.set('');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingSection.set(null);
  }

  saveSection(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const name = this.formName().trim();

    if (!name) {
      this.errorMessage.set('Section name is required.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const input: SectionInput = {
      organizationId: orgId,
      name,
      displayOrder: this.formOrder(),
      capacity: this.formCapacity(),
    };

    const editing = this.editingSection();
    const request$ = editing?.id
      ? this.graphql.mutate<any>(UPDATE_SECTION_MUTATION, {
          id: String(editing.id),
          input,
        })
      : this.graphql.mutate<any>(CREATE_SECTION_MUTATION, {
          input,
        });

    request$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.showToast('Section saved successfully');
        this.closeModal();
        this.loadSections();
      },
      error: (err: any) => {
        this.isSaving.set(false);
        console.error('Error saving section:', err);
        this.errorMessage.set(err?.message || 'Failed to save section.');
      },
    });
  }

  confirmDelete(sec: Section): void {
    this.deletingSection.set(sec);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingSection.set(null);
  }

  deleteSection(): void {
    const target = this.deletingSection();
    if (!target) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteSection: boolean }>(DELETE_SECTION_MUTATION, { id: String(target.id) })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showToast('Section deleted');
          this.closeDeleteModal();
          this.loadSections();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error deleting section:', err);
          this.errorMessage.set('Failed to delete section');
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

