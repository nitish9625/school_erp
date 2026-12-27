import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import {
  TEACHER_STUDY_MATERIALS_QUERY,
  CREATE_STUDY_MATERIAL_MUTATION,
  DELETE_STUDY_MATERIAL_MUTATION,
} from '../../graphql/teacher-portal.gql';

interface StudyMaterialItem {
  id: string;
  gradeLevel: string;
  section: string;
  subjectName: string;
  title: string;
  description: string;
  materialType: string;
  resourceUrl: string;
  uploadedBy: string;
  createdAt: string;
}

@Component({
  selector: 'app-study-materials',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Study Materials &amp; Course Resources</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Share notes, lecture slides, recorded videos, lab manuals, and question banks with students.</p>
        </div>
        <button type="button" (click)="showModal.set(true)" class="app-btn-primary">
          <i class="ri-upload-cloud-2-line"></i><span>Publish Material</span>
        </button>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading materials...</div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (m of items(); track m.id) {
            <div class="app-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    {{ m.subjectName }} • {{ m.gradeLevel }}
                  </span>
                  <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">
                    {{ m.materialType.replace('_', ' ') }}
                  </span>
                </div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ m.title }}</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">{{ m.description }}</p>
              </div>
              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                @if (m.resourceUrl) {
                  <a [href]="m.resourceUrl" target="_blank" rel="noopener noreferrer" class="text-blue-600 font-semibold hover:underline">
                    <i class="ri-external-link-line mr-1"></i>View Link
                  </a>
                }
                <button type="button" (click)="removeItem(m.id)" class="text-rose-600 font-semibold hover:underline ml-auto">
                  Delete
                </button>
              </div>
            </div>
          } @empty {
            <div class="md:col-span-3 app-card p-10 text-center text-slate-400">No study materials uploaded yet.</div>
          }
        </div>
      }

      @if (showModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Publish Study Material</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="createMaterial()" class="space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-xs font-semibold mb-1">Subject *</label><input type="text" [(ngModel)]="subjectName" name="subjectName" required class="app-input" /></div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Type</label>
                  <select [(ngModel)]="materialType" name="materialType" class="app-input">
                    <option value="NOTES">Lecture Notes</option>
                    <option value="SLIDES">Presentation Slides</option>
                    <option value="QUESTION_BANK">Question Bank</option>
                    <option value="LAB_MANUAL">Lab Manual</option>
                    <option value="VIDEO">Video Lecture</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-xs font-semibold mb-1">Class / Batch</label><input type="text" [(ngModel)]="gradeLevel" name="gradeLevel" class="app-input" /></div>
                <div><label class="block text-xs font-semibold mb-1">Section</label><input type="text" [(ngModel)]="section" name="section" class="app-input" /></div>
              </div>
              <div><label class="block text-xs font-semibold mb-1">Title *</label><input type="text" [(ngModel)]="title" name="title" required class="app-input" /></div>
              <div><label class="block text-xs font-semibold mb-1">Resource / PDF URL</label><input type="url" [(ngModel)]="resourceUrl" name="resourceUrl" class="app-input" placeholder="https://..." /></div>
              <div><label class="block text-xs font-semibold mb-1">Description</label><textarea [(ngModel)]="description" name="description" rows="2" class="app-input"></textarea></div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="!title.trim()" class="app-btn-primary">Publish</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class StudyMaterialsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly items = signal<StudyMaterialItem[]>([]);
  readonly showModal = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  subjectName = 'Mathematics';
  materialType = 'NOTES';
  gradeLevel = 'Grade 10';
  section = 'A';
  title = '';
  resourceUrl = '';
  description = '';

  ngOnInit(): void {
    this.loadMaterials();
  }

  loadMaterials(): void {
    this.isLoading.set(true);
    this.graphql.query<{ teacherStudyMaterials: StudyMaterialItem[] }>(TEACHER_STUDY_MATERIALS_QUERY).subscribe({
      next: (res) => { this.isLoading.set(false); this.items.set(res.teacherStudyMaterials || []); },
      error: () => this.isLoading.set(false),
    });
  }

  createMaterial(): void {
    if (!this.title.trim()) return;
    this.graphql
      .mutate(CREATE_STUDY_MATERIAL_MUTATION, {
        subjectName: this.subjectName.trim(),
        title: this.title.trim(),
        description: this.description.trim(),
        materialType: this.materialType,
        gradeLevel: this.gradeLevel.trim(),
        section: this.section.trim(),
        resourceUrl: this.resourceUrl.trim(),
      })
      .subscribe({
        next: () => {
          this.showModal.set(false);
          this.title = '';
          this.description = '';
          this.resourceUrl = '';
          this.feedbackMsg.set('Study material published cleanly to Student Portal.');
          this.loadMaterials();
        },
      });
  }

  removeItem(id: string): void {
    this.graphql.mutate(DELETE_STUDY_MATERIAL_MUTATION, { materialId: id }).subscribe({
      next: () => this.loadMaterials(),
    });
  }
}
