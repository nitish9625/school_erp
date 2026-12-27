import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import {
  TEACHER_HOMEWORK_LIST_QUERY,
  TEACHER_HOMEWORK_SUBMISSIONS_QUERY,
  CREATE_TEACHER_HOMEWORK_MUTATION,
  GRADE_HOMEWORK_SUBMISSION_MUTATION,
} from '../../graphql/teacher-portal.gql';

interface HomeworkSummary {
  id: string;
  subjectName: string;
  title: string;
  description: string;
  gradeLevel: string;
  section: string;
  teacherName: string;
  assignedDate: string;
  dueDate: string;
  maxMarks: number;
  status: string;
  totalStudents: number;
  submittedCount: number;
  gradedCount: number;
}

interface SubmissionRow {
  submissionId: string | null;
  assignmentId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  submittedText: string;
  attachmentUrl: string;
  status: string;
  marksObtained: number | null;
  teacherFeedback: string;
  submittedAt: string;
}

@Component({
  selector: 'app-homework',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Homework &amp; Submission Grading</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Create class assignments, inspect student submissions, and award marks with feedback.</p>
        </div>

        @if (permService.canCreate('teacher_portal.homework.view')) {
          <button type="button" (click)="openCreateModal()" class="app-btn-primary">
            <i class="ri-add-line"></i><span>Create Homework</span>
          </button>
        }
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i> Loading assignments...
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          @for (hw of homeworks(); track hw.id) {
            <div class="app-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    {{ hw.subjectName }} • {{ hw.gradeLevel }} {{ hw.section }}
                  </span>
                  <span class="text-xs font-semibold text-slate-500">Due: {{ hw.dueDate }}</span>
                </div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ hw.title }}</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">{{ hw.description }}</p>

                <div class="mt-4 grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                  <div><span class="text-slate-400 block">Students</span><strong>{{ hw.totalStudents }}</strong></div>
                  <div><span class="text-slate-400 block">Submitted</span><strong class="text-sky-600">{{ hw.submittedCount }}</strong></div>
                  <div><span class="text-slate-400 block">Graded</span><strong class="text-emerald-600">{{ hw.gradedCount }}</strong></div>
                </div>
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span class="text-xs text-slate-400">Max Marks: {{ hw.maxMarks }}</span>
                <button type="button" (click)="openSubmissions(hw)" class="app-btn-secondary text-xs py-1.5 px-3">
                  <i class="ri-file-list-3-line"></i> Review &amp; Grade Submissions
                </button>
              </div>
            </div>
          } @empty {
            <div class="md:col-span-2 app-card p-10 text-center text-slate-400">No homework assignments created yet.</div>
          }
        </div>
      }

      <!-- Create Homework Modal -->
      @if (showCreateModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Assign Class Homework</h3>
              <button type="button" (click)="showCreateModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="createHomework()" class="space-y-4">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold mb-1">Subject *</label>
                  <input type="text" [(ngModel)]="newSubject" name="newSubject" required class="app-input" placeholder="Mathematics" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Class / Grade *</label>
                  <input type="text" [(ngModel)]="newGrade" name="newGrade" required class="app-input" placeholder="Grade 10" />
                </div>
              </div>
              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold mb-1">Section</label>
                  <input type="text" [(ngModel)]="newSection" name="newSection" class="app-input" placeholder="A" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Due Date *</label>
                  <input type="date" [(ngModel)]="newDueDate" name="newDueDate" required class="app-input" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Max Marks</label>
                  <input type="number" [(ngModel)]="newMaxMarks" name="newMaxMarks" class="app-input" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Title *</label>
                <input type="text" [(ngModel)]="newTitle" name="newTitle" required class="app-input" placeholder="Quadratic Equations Practice Sheet" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Instructions *</label>
                <textarea [(ngModel)]="newDesc" name="newDesc" required rows="3" class="app-input"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showCreateModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="isSaving() || !newTitle.trim()" class="app-btn-primary">
                  {{ isSaving() ? 'Publishing...' : 'Publish Homework' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Submissions & Grading Drawer/Modal -->
      @if (activeHw()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div class="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span class="text-xs font-bold text-blue-600">{{ activeHw()!.subjectName }} • Max {{ activeHw()!.maxMarks }} marks</span>
                <h3 class="text-lg font-bold text-slate-900 dark:text-white">{{ activeHw()!.title }}</h3>
              </div>
              <button type="button" (click)="activeHw.set(null)" class="text-slate-400 text-2xl">&times;</button>
            </div>

            <div class="p-5 overflow-y-auto space-y-3">
              @for (sub of submissions(); track sub.studentId) {
                <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div class="space-y-1 flex-1">
                    <div class="flex items-center gap-2">
                      <span class="font-bold text-sm">{{ sub.studentName }}</span>
                      <span class="text-xs text-slate-400">Roll {{ sub.rollNumber || 'N/A' }}</span>
                      <span class="text-[11px] font-bold px-2 py-0.5 rounded-full" [class]="statusBadge(sub.status)">{{ sub.status }}</span>
                    </div>
                    <p class="text-xs text-slate-600 dark:text-slate-300">
                      {{ sub.submittedText || 'No text submitted yet.' }}
                    </p>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      type="number"
                      [(ngModel)]="sub.marksObtained"
                      placeholder="Marks"
                      class="app-input w-24 text-xs"
                    />
                    <input
                      type="text"
                      [(ngModel)]="sub.teacherFeedback"
                      placeholder="Feedback notes..."
                      class="app-input w-44 text-xs"
                    />
                    <button type="button" (click)="gradeStudent(sub)" class="app-btn-primary text-xs py-1.5 px-3">
                      Save Grade
                    </button>
                  </div>
                </div>
              } @empty {
                <p class="text-center py-8 text-slate-400 text-sm">No students found in this cohort.</p>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class HomeworkPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly isSaving = signal<boolean>(false);
  readonly homeworks = signal<HomeworkSummary[]>([]);
  readonly showCreateModal = signal<boolean>(false);
  readonly activeHw = signal<HomeworkSummary | null>(null);
  readonly submissions = signal<SubmissionRow[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  newSubject = 'Mathematics';
  newGrade = 'Grade 10';
  newSection = 'A';
  newDueDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  newMaxMarks = 20;
  newTitle = '';
  newDesc = '';

  ngOnInit(): void {
    this.loadHomeworks();
  }

  statusBadge(s: string): string {
    if (s === 'GRADED') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    if (s === 'SUBMITTED') return 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
  }

  loadHomeworks(): void {
    this.isLoading.set(true);
    this.graphql.query<{ teacherHomeworkList: HomeworkSummary[] }>(TEACHER_HOMEWORK_LIST_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.homeworks.set(res.teacherHomeworkList || []);
      },
      error: () => this.isLoading.set(false),
    });
  }

  openCreateModal(): void {
    this.newTitle = '';
    this.newDesc = '';
    this.showCreateModal.set(true);
  }

  createHomework(): void {
    if (!this.newTitle.trim()) return;
    this.isSaving.set(true);
    this.graphql
      .mutate<{ createTeacherHomework: { id: string } }>(CREATE_TEACHER_HOMEWORK_MUTATION, {
        subjectName: this.newSubject.trim(),
        title: this.newTitle.trim(),
        description: this.newDesc.trim(),
        gradeLevel: this.newGrade.trim(),
        section: this.newSection.trim(),
        dueDate: this.newDueDate,
        maxMarks: Number(this.newMaxMarks) || 20,
      })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          if (res.createTeacherHomework?.id) {
            this.showCreateModal.set(false);
            this.feedbackMsg.set('Homework published to students.');
            this.loadHomeworks();
          }
        },
        error: () => this.isSaving.set(false),
      });
  }

  openSubmissions(hw: HomeworkSummary): void {
    this.activeHw.set(hw);
    this.graphql
      .query<{ teacherHomeworkSubmissions: SubmissionRow[] }>(TEACHER_HOMEWORK_SUBMISSIONS_QUERY, {
        assignmentId: hw.id,
      })
      .subscribe({
        next: (res) => this.submissions.set((res.teacherHomeworkSubmissions || []).map((s) => ({ ...s }))),
      });
  }

  gradeStudent(sub: SubmissionRow): void {
    this.graphql
      .mutate<{ gradeHomeworkSubmission: { status: string } }>(GRADE_HOMEWORK_SUBMISSION_MUTATION, {
        assignmentId: sub.assignmentId,
        studentId: sub.studentId,
        marksObtained: Number(sub.marksObtained ?? 0),
        teacherFeedback: sub.teacherFeedback || 'Well done',
      })
      .subscribe({
        next: (res) => {
          sub.status = res.gradeHomeworkSubmission.status;
          this.feedbackMsg.set(`Graded ${sub.studentName} (${sub.marksObtained} marks).`);
          this.loadHomeworks();
        },
      });
  }
}
