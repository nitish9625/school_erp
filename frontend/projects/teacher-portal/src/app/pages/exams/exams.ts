import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import {
  TEACHER_EXAM_RESULTS_QUERY,
  TEACHER_CLASS_STUDENTS_QUERY,
  SAVE_STUDENT_EXAM_MARK_MUTATION,
} from '../../graphql/teacher-portal.gql';

interface ExamEntryRow {
  id: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  examName: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  maxMarks: number;
  marksObtained: number | null;
  grade: string;
  remarks: string;
  roomNumber: string;
  isPublished: boolean;
}

@Component({
  selector: 'app-exams',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {{ activeTab() === 'entry' ? 'Exam Marks Entry & Publish' : 'Class Results Summary' }}
          </h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Update student exam scores, publish report cards, and inspect class averages.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <div class="app-tab-container">
            <button type="button" (click)="activeTab.set('entry')" [class]="activeTab() === 'entry' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-edit-box-line mr-1"></i>Marks Entry
            </button>
            <button type="button" (click)="activeTab.set('summary')" [class]="activeTab() === 'summary' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-bar-chart-grouped-line mr-1"></i>Results Summary
            </button>
          </div>
          <button type="button" (click)="showAddModal.set(true)" class="app-btn-primary">
            <i class="ri-add-line"></i><span>Record Mark</span>
          </button>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (activeTab() === 'summary') {
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="app-stat-card">
            <p class="text-xs font-semibold text-slate-500 uppercase">Class Average</p>
            <h3 class="text-2xl font-bold text-blue-600 dark:text-sky-400 mt-1">{{ stats().avg | number:'1.0-1' }}%</h3>
          </div>
          <div class="app-stat-card">
            <p class="text-xs font-semibold text-slate-500 uppercase">Published Scores</p>
            <h3 class="text-2xl font-bold text-emerald-600 mt-1">{{ stats().published }}</h3>
          </div>
          <div class="app-stat-card">
            <p class="text-xs font-semibold text-slate-500 uppercase">Total Entries</p>
            <h3 class="text-2xl font-bold mt-1">{{ rows().length }}</h3>
          </div>
        </div>
      }

      <div class="app-card overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading marks...</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Examination</th>
                  <th>Subject</th>
                  <th>Marks / Max</th>
                  <th>Grade</th>
                  <th>Published</th>
                  @if (activeTab() === 'entry') {
                    <th class="text-right">Action</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (r of rows(); track r.id) {
                  <tr>
                    <td>
                      <p class="font-semibold">{{ r.studentName }}</p>
                      <p class="text-xs text-slate-400">Roll {{ r.rollNumber || r.admissionNumber }}</p>
                    </td>
                    <td class="font-semibold text-xs">{{ r.examName }}</td>
                    <td>{{ r.subjectName }} <span class="text-xs text-slate-400">({{ r.subjectCode }})</span></td>
                    <td>
                      @if (activeTab() === 'entry') {
                        <div class="flex items-center gap-1.5">
                          <input type="number" [(ngModel)]="r.marksObtained" class="app-input w-20 text-xs" />
                          <span class="text-xs text-slate-400">/ {{ r.maxMarks }}</span>
                        </div>
                      } @else {
                        <span class="font-bold">{{ r.marksObtained ?? '—' }} / {{ r.maxMarks }}</span>
                      }
                    </td>
                    <td>
                      <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-sky-300">
                        {{ r.grade || 'N/A' }}
                      </span>
                    </td>
                    <td>
                      <input type="checkbox" [(ngModel)]="r.isPublished" [disabled]="activeTab() !== 'entry'" class="w-4 h-4 rounded accent-blue-600 cursor-pointer" />
                    </td>
                    @if (activeTab() === 'entry') {
                      <td class="text-right">
                        <button type="button" (click)="saveRow(r)" class="app-btn-primary text-xs py-1 px-2.5">Save</button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr><td colspan="7" class="text-center py-8 text-slate-400">No exam marks entries found.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      @if (showAddModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Record Student Exam Mark</h3>
              <button type="button" (click)="showAddModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="createMark()" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold mb-1">Student *</label>
                <select [(ngModel)]="newStudentId" name="newStudentId" required class="app-input">
                  @for (s of students(); track s.id) {
                    <option [value]="s.id">{{ s.fullName }} ({{ s.gradeLevel }} {{ s.section }})</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Exam Name *</label>
                <input type="text" [(ngModel)]="newExamName" name="newExamName" required class="app-input" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold mb-1">Subject Name *</label>
                  <input type="text" [(ngModel)]="newSubjectName" name="newSubjectName" required class="app-input" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Subject Code *</label>
                  <input type="text" [(ngModel)]="newSubjectCode" name="newSubjectCode" required class="app-input" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold mb-1">Marks Obtained *</label>
                  <input type="number" [(ngModel)]="newMarks" name="newMarks" required class="app-input" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Max Marks *</label>
                  <input type="number" [(ngModel)]="newMaxMarks" name="newMaxMarks" required class="app-input" />
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showAddModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" class="app-btn-primary">Save Mark</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class ExamsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly route = inject(ActivatedRoute);

  readonly isLoading = signal<boolean>(true);
  readonly activeTab = signal<'entry' | 'summary'>('entry');
  readonly rows = signal<ExamEntryRow[]>([]);
  readonly students = signal<{ id: string; fullName: string; gradeLevel: string; section: string }[]>([]);
  readonly showAddModal = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  newStudentId = '';
  newExamName = 'Mid-Term Assessment 2026-27';
  newSubjectName = 'Mathematics';
  newSubjectCode = 'MATH-10';
  newMarks = 88;
  newMaxMarks = 100;

  readonly stats = computed(() => {
    const list = this.rows().filter((r) => r.marksObtained !== null && r.maxMarks > 0);
    const avg =
      list.length > 0
        ? list.reduce((a, r) => a + ((r.marksObtained ?? 0) / r.maxMarks) * 100, 0) / list.length
        : 0;
    const published = this.rows().filter((r) => r.isPublished && r.marksObtained !== null).length;
    return { avg, published };
  });

  ngOnInit(): void {
    const mode = this.route.snapshot.data['mode'];
    if (mode === 'summary') this.activeTab.set('summary');
    this.loadResults();
    this.graphql.query<{ teacherClassStudents: { id: string; fullName: string; gradeLevel: string; section: string }[] }>(TEACHER_CLASS_STUDENTS_QUERY).subscribe({
      next: (res) => {
        const list = res.teacherClassStudents || [];
        this.students.set(list);
        if (list.length) this.newStudentId = list[0].id;
      },
    });
  }

  loadResults(): void {
    this.isLoading.set(true);
    this.graphql.query<{ teacherExamResults: ExamEntryRow[] }>(TEACHER_EXAM_RESULTS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.rows.set((res.teacherExamResults || []).map((r) => ({ ...r })));
      },
      error: () => this.isLoading.set(false),
    });
  }

  saveRow(r: ExamEntryRow): void {
    this.graphql
      .mutate<{ saveStudentExamMark: { grade: string } }>(SAVE_STUDENT_EXAM_MARK_MUTATION, {
        studentId: r.studentId,
        examName: r.examName,
        subjectCode: r.subjectCode,
        subjectName: r.subjectName,
        examDate: r.examDate,
        maxMarks: Number(r.maxMarks),
        marksObtained: Number(r.marksObtained ?? 0),
        grade: '',
        remarks: r.remarks || '',
        roomNumber: r.roomNumber || 'Hall A',
        isPublished: r.isPublished,
      })
      .subscribe({
        next: (res) => {
          r.grade = res.saveStudentExamMark.grade;
          this.feedbackMsg.set(`Saved marks for ${r.studentName} (${r.subjectName}).`);
        },
      });
  }

  createMark(): void {
    if (!this.newStudentId) return;
    this.graphql
      .mutate(SAVE_STUDENT_EXAM_MARK_MUTATION, {
        studentId: this.newStudentId,
        examName: this.newExamName,
        subjectCode: this.newSubjectCode,
        subjectName: this.newSubjectName,
        examDate: new Date().toISOString().slice(0, 10),
        maxMarks: Number(this.newMaxMarks),
        marksObtained: Number(this.newMarks),
        grade: '',
        remarks: 'Recorded by faculty',
        roomNumber: 'Hall A',
        isPublished: true,
      })
      .subscribe({
        next: () => {
          this.showAddModal.set(false);
          this.feedbackMsg.set('Student exam mark saved & published.');
          this.loadResults();
        },
      });
  }
}
