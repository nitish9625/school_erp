import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { AcademicStream, AcademicStreamInput } from '../../../core/interfaces';
import {
  GET_ACADEMIC_STREAMS_QUERY,
  SAVE_ACADEMIC_STREAM_MUTATION,
  DELETE_ACADEMIC_STREAM_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-streams',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './streams.html',
})
export class StreamsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly streams = signal<AcademicStream[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  readonly searchQuery = signal<string>('');
  readonly isModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly editingStream = signal<AcademicStream | null>(null);
  readonly deletingStream = signal<AcademicStream | null>(null);

  readonly formCode = signal<string>('');
  readonly formName = signal<string>('');
  readonly formDescription = signal<string>('');
  readonly formOrder = signal<number>(1);

  readonly filteredStreams = computed(() => {
    const list = this.streams();
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(query) ||
        s.code.toLowerCase().includes(query) ||
        (s.description && s.description.toLowerCase().includes(query))
    );
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadStreams();
      }
    });
  }

  ngOnInit(): void {
    this.loadStreams();
  }

  loadStreams(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    this.isLoading.set(true);

    this.graphql
      .query<{ academicStreams: AcademicStream[] }>(GET_ACADEMIC_STREAMS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.streams.set(res?.academicStreams || []);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Error loading streams:', err);
        },
      });
  }

  openCreate(): void {
    this.editingStream.set(null);
    this.formCode.set('');
    this.formName.set('');
    this.formDescription.set('');
    this.formOrder.set(this.streams().length + 1);
    this.errorMessage.set('');
    this.isModalOpen.set(true);
  }

  openEdit(st: AcademicStream): void {
    this.editingStream.set(st);
    this.formCode.set(st.code);
    this.formName.set(st.name);
    this.formDescription.set(st.description || '');
    this.formOrder.set(st.displayOrder || 1);
    this.errorMessage.set('');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingStream.set(null);
  }

  saveStream(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const code = this.formCode().trim();
    const name = this.formName().trim();

    if (!code || !name) {
      this.errorMessage.set('Code and Name are required.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const input: AcademicStreamInput = {
      id: this.editingStream()?.id ? String(this.editingStream()!.id) : undefined,
      organizationId: orgId,
      code,
      name,
      description: this.formDescription().trim() || null,
      displayOrder: this.formOrder(),
    };

    this.graphql
      .mutate<{ saveAcademicStream: AcademicStream }>(SAVE_ACADEMIC_STREAM_MUTATION, { input })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.showToast('Academic stream saved successfully');
          this.closeModal();
          this.loadStreams();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error saving stream:', err);
          this.errorMessage.set(err.message || 'Failed to save stream.');
        },
      });
  }

  confirmDelete(st: AcademicStream): void {
    this.deletingStream.set(st);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingStream.set(null);
  }

  deleteStream(): void {
    const target = this.deletingStream();
    if (!target) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteAcademicStream: boolean }>(DELETE_ACADEMIC_STREAM_MUTATION, {
        id: String(target.id),
      })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showToast('Academic stream deleted');
          this.closeDeleteModal();
          this.loadStreams();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error deleting stream:', err);
          this.errorMessage.set('Failed to delete stream');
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

