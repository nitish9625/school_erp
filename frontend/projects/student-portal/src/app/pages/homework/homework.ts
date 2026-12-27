import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import { STUDENT_HOMEWORKS_QUERY, SUBMIT_HOMEWORK_MUTATION } from '../../graphql/student-portal.gql';
import { downloadCsvFile } from '../../core/utils/document-generator';

interface HomeworkItem {
  id: string;
  subjectName: string;
  title: string;
  description: string;
  teacherName: string;
  assignedDate: string;
  dueDate: string;
  maxMarks: number;
  attachmentUrl: string;
  status: string;
  submissionStatus: string;
  submittedText: string;
  submittedAttachmentUrl: string;
  marksObtained: number | null;
  teacherFeedback: string;
}

@Component({
  selector: 'app-homework',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Homework &amp; Assignments</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Track subject tasks, submit your answers online, and review faculty feedback.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="app-tab-container">
            @for (tab of filterTabs; track tab) {
              <button
                type="button"
                (click)="activeTab.set(tab)"
                [class]="activeTab() === tab ? 'app-tab-btn active' : 'app-tab-btn'">
                {{ tab }}
              </button>
            }
          </div>
          <button type="button" (click)="exportCsv()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download CSV</span>
          </button>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading assignments...
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          @for (hw of filteredHomeworks(); track hw.id) {
            <div class="app-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    {{ hw.subjectName }}
                  </span>
                  <span
                    class="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                    [class]="badgeClass(hw.submissionStatus)">
                    {{ hw.submissionStatus }}
                  </span>
                </div>

                <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ hw.title }}</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{{ hw.description }}</p>

                <div class="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                  <span><i class="ri-user-voice-line mr-1"></i>{{ hw.teacherName || 'Subject Teacher' }}</span>
                  <span><i class="ri-award-line mr-1"></i>Max Marks: {{ hw.maxMarks }}</span>
                  <span><i class="ri-calendar-line mr-1"></i>Assigned: {{ hw.assignedDate }}</span>
                  <span class="font-semibold text-slate-700 dark:text-slate-200">
                    <i class="ri-alarm-warning-line mr-1 text-amber-500"></i>Due: {{ hw.dueDate }}
                  </span>
                </div>

                @if (hw.submissionStatus === 'GRADED' && hw.marksObtained !== null) {
                  <div class="mt-3 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 text-xs">
                    <p class="font-bold text-emerald-700 dark:text-emerald-300">
                      Score: {{ hw.marksObtained }} / {{ hw.maxMarks }}
                    </p>
                    @if (hw.teacherFeedback) {
                      <p class="text-emerald-800/80 dark:text-emerald-200/80 mt-0.5">Feedback: {{ hw.teacherFeedback }}</p>
                    }
                  </div>
                }
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <span class="text-xs text-slate-400">
                  {{ hw.submittedText ? 'Submission recorded' : 'Awaiting submission' }}
                </span>

                @if (permService.canCreate('student_portal.homework.view') || permService.canEdit('student_portal.homework.view')) {
                  <button
                    type="button"
                    (click)="openSubmitModal(hw)"
                    class="app-btn-primary text-xs py-1.5 px-3">
                    <i class="ri-upload-2-line"></i>
                    <span>{{ hw.submissionStatus === 'PENDING' ? 'Submit Work' : 'Update Submission' }}</span>
                  </button>
                }
              </div>
            </div>
          } @empty {
            <div class="md:col-span-2 app-card p-10 text-center text-slate-400">
              No homework items match the selected filter.
            </div>
          }
        </div>
      }

      <!-- Submit Homework Modal -->
      @if (selectedHw()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-3">
              <div>
                <span class="text-xs font-semibold text-blue-600 dark:text-sky-400">{{ selectedHw()!.subjectName }}</span>
                <h3 class="text-lg font-bold text-slate-900 dark:text-white">{{ selectedHw()!.title }}</h3>
              </div>
              <button type="button" (click)="selectedHw.set(null)" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
            </div>

            <form (ngSubmit)="submitWork()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Your Answer / Notes *
                </label>
                <textarea
                  [(ngModel)]="submissionText"
                  name="submissionText"
                  required
                  rows="5"
                  placeholder="Write your solution steps, summary, or notes..."
                  class="app-input"></textarea>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Attachment / Drive Link <span class="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="url"
                  [(ngModel)]="submissionUrl"
                  name="submissionUrl"
                  placeholder="https://..."
                  class="app-input"
                />
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="selectedHw.set(null)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="isSubmitting() || !submissionText.trim()" class="app-btn-primary">
                  {{ isSubmitting() ? 'Submitting...' : 'Submit Assignment' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class HomeworkPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  readonly permService = inject(PermissionService);

  readonly filterTabs = ['ALL', 'PENDING', 'SUBMITTED', 'GRADED'];
  readonly activeTab = signal<string>('ALL');
  readonly isLoading = signal<boolean>(true);
  readonly isSubmitting = signal<boolean>(false);
  readonly items = signal<HomeworkItem[]>([]);
  readonly selectedHw = signal<HomeworkItem | null>(null);
  readonly feedbackMsg = signal<string | null>(null);

  submissionText = '';
  submissionUrl = '';

  readonly filteredHomeworks = computed(() => {
    const tab = this.activeTab();
    if (tab === 'ALL') return this.items();
    return this.items().filter((i) => i.submissionStatus === tab);
  });

  ngOnInit(): void {
    this.loadHomeworks();
  }

  badgeClass(status: string): string {
    if (status === 'GRADED') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    if (status === 'SUBMITTED') return 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
  }

  loadHomeworks(): void {
    this.isLoading.set(true);
    this.graphql.query<{ studentHomeworks: HomeworkItem[] }>(STUDENT_HOMEWORKS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.items.set(res.studentHomeworks || []);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  openSubmitModal(hw: HomeworkItem): void {
    this.selectedHw.set(hw);
    this.submissionText = hw.submittedText || '';
    this.submissionUrl = hw.submittedAttachmentUrl || '';
  }

  submitWork(): void {
    const target = this.selectedHw();
    if (!target || !this.submissionText.trim()) return;
    this.isSubmitting.set(true);
    this.graphql
      .mutate<{ submitStudentHomework: { id: string; submissionStatus: string } | null }>(SUBMIT_HOMEWORK_MUTATION, {
        assignmentId: target.id,
        submittedText: this.submissionText.trim(),
        attachmentUrl: this.submissionUrl.trim() || null,
      })
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          if (res.submitStudentHomework?.id) {
            this.selectedHw.set(null);
            this.feedbackMsg.set('Homework submitted successfully.');
            this.loadHomeworks();
          }
        },
        error: () => {
          this.isSubmitting.set(false);
        },
      });
  }

  exportCsv(): void {
    downloadCsvFile(
      ['Subject', 'Title', 'Faculty', 'Assigned Date', 'Due Date', 'Max Marks', 'Status', 'Marks Obtained'],
      this.filteredHomeworks().map((h) => [
        h.subjectName,
        h.title,
        h.teacherName,
        h.assignedDate,
        h.dueDate,
        h.maxMarks,
        h.submissionStatus,
        h.marksObtained ?? '',
      ]),
      'Student-Homework-Assignments.csv'
    );
  }
}
