import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { TEACHER_LESSON_PLANS_QUERY, SAVE_LESSON_PLAN_MUTATION } from '../../graphql/teacher-portal.gql';

interface LessonPlanRow {
  id: string;
  gradeLevel: string;
  section: string;
  subjectName: string;
  unitNumber: number;
  unitTitle: string;
  topicsSummary: string;
  targetDate: string;
  completionPct: number;
  status: string;
  teacherName: string;
}

@Component({
  selector: 'app-lesson-plans',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Lesson Plans &amp; Syllabus Tracker</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Plan unit milestones and update completion % synced live with Student Portal.</p>
        </div>
        <button type="button" (click)="showModal.set(true)" class="app-btn-primary">
          <i class="ri-add-line"></i><span>Add Syllabus Unit</span>
        </button>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading lesson plans...</div>
      } @else {
        <div class="space-y-4">
          @for (u of units(); track u.id) {
            <div class="app-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div class="space-y-1 flex-1">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    {{ u.subjectName }} • Unit {{ u.unitNumber }}
                  </span>
                  <span class="text-xs text-slate-400">{{ u.gradeLevel }} {{ u.section }}</span>
                  <span class="text-xs font-bold px-2 py-0.5 rounded-full" [class]="u.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">
                    {{ u.status }}
                  </span>
                </div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ u.unitTitle }}</h3>
                <p class="text-xs text-slate-500">{{ u.topicsSummary }}</p>
              </div>

              <div class="flex items-center gap-3 shrink-0">
                <div class="w-40">
                  <div class="flex justify-between text-xs font-semibold mb-1">
                    <span>Progress</span><span>{{ u.completionPct }}%</span>
                  </div>
                  <input type="range" min="0" max="100" step="5" [(ngModel)]="u.completionPct" class="w-full accent-blue-600" />
                </div>
                <button type="button" (click)="updateUnit(u)" class="app-btn-primary text-xs py-1.5 px-3">Update</button>
              </div>
            </div>
          } @empty {
            <div class="app-card p-10 text-center text-slate-400">No syllabus lesson plans added yet.</div>
          }
        </div>
      }

      @if (showModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Add Syllabus Unit</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="createUnit()" class="space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-xs font-semibold mb-1">Subject *</label><input type="text" [(ngModel)]="newSubject" name="newSubject" required class="app-input" /></div>
                <div><label class="block text-xs font-semibold mb-1">Unit # *</label><input type="number" [(ngModel)]="newUnitNo" name="newUnitNo" required class="app-input" /></div>
              </div>
              <div><label class="block text-xs font-semibold mb-1">Unit Title *</label><input type="text" [(ngModel)]="newTitle" name="newTitle" required class="app-input" /></div>
              <div><label class="block text-xs font-semibold mb-1">Topics Covered</label><textarea [(ngModel)]="newTopics" name="newTopics" rows="2" class="app-input"></textarea></div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="!newTitle.trim()" class="app-btn-primary">Save Unit</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class LessonPlansPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly units = signal<LessonPlanRow[]>([]);
  readonly showModal = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  newSubject = 'Mathematics';
  newUnitNo = 3;
  newTitle = '';
  newTopics = '';

  ngOnInit(): void {
    this.loadPlans();
  }

  loadPlans(): void {
    this.isLoading.set(true);
    this.graphql.query<{ teacherLessonPlans: LessonPlanRow[] }>(TEACHER_LESSON_PLANS_QUERY).subscribe({
      next: (res) => { this.isLoading.set(false); this.units.set((res.teacherLessonPlans || []).map((u) => ({ ...u }))); },
      error: () => this.isLoading.set(false),
    });
  }

  updateUnit(u: LessonPlanRow): void {
    this.graphql
      .mutate<{ saveLessonPlan: { status: string; completionPct: number } }>(SAVE_LESSON_PLAN_MUTATION, {
        subjectName: u.subjectName,
        unitNumber: u.unitNumber,
        unitTitle: u.unitTitle,
        topicsSummary: u.topicsSummary,
        gradeLevel: u.gradeLevel,
        section: u.section,
        targetDate: u.targetDate,
        completionPct: Number(u.completionPct),
        status: u.status,
        planId: u.id,
      })
      .subscribe({
        next: (res) => {
          u.status = res.saveLessonPlan.status;
          this.feedbackMsg.set(`Updated ${u.subjectName} Unit ${u.unitNumber} to ${u.completionPct}%.`);
        },
      });
  }

  createUnit(): void {
    if (!this.newTitle.trim()) return;
    this.graphql
      .mutate(SAVE_LESSON_PLAN_MUTATION, {
        subjectName: this.newSubject.trim(),
        unitNumber: Number(this.newUnitNo),
        unitTitle: this.newTitle.trim(),
        topicsSummary: this.newTopics.trim(),
        gradeLevel: 'Grade 10',
        section: 'A',
        completionPct: 0,
        status: 'PLANNED',
      })
      .subscribe({
        next: () => {
          this.showModal.set(false);
          this.newTitle = '';
          this.newTopics = '';
          this.feedbackMsg.set('New syllabus unit added.');
          this.loadPlans();
        },
      });
  }
}
