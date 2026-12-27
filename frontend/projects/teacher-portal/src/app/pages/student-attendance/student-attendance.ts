import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import {
  TEACHER_CLASS_COHORTS_QUERY,
  TEACHER_CLASS_ATTENDANCE_QUERY,
  SAVE_CLASS_ATTENDANCE_MUTATION,
} from '../../graphql/teacher-portal.gql';

interface AttendanceRow {
  studentId: string;
  admissionNumber: string;
  rollNumber: string;
  studentName: string;
  gradeLevel: string;
  section: string;
  date: string;
  status: string;
  remarks: string;
}

@Component({
  selector: 'app-student-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Student Class Attendance</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Mark daily student roll call and sync immediately to Student Portal &amp; Admin ERP.</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" (click)="markAllPresent()" class="app-btn-secondary">Mark All Present</button>
          <button type="button" [disabled]="isSaving() || rows().length === 0" (click)="saveAttendance()" class="app-btn-primary">
            <i class="ri-save-3-line"></i><span>{{ isSaving() ? 'Saving...' : 'Save Roll Call' }}</span>
          </button>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      <!-- Filter Bar -->
      <div class="app-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label class="block text-xs font-semibold mb-1">Grade / Class</label>
          <input type="text" [(ngModel)]="gradeLevel" class="app-input" />
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Section</label>
          <input type="text" [(ngModel)]="section" class="app-input" />
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Date</label>
          <input type="date" [(ngModel)]="dateStr" class="app-input" />
        </div>
        <button type="button" (click)="loadSheet()" class="app-btn-secondary justify-center">
          <i class="ri-refresh-line"></i> Load Class Sheet
        </button>
      </div>

      <!-- Attendance Table -->
      <div class="app-card overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-slate-400">
            <i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading students...
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Roll #</th>
                  <th>Admission #</th>
                  <th>Student Name</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                @for (r of rows(); track r.studentId) {
                  <tr>
                    <td class="font-bold">{{ r.rollNumber || '—' }}</td>
                    <td class="font-mono text-xs">{{ r.admissionNumber }}</td>
                    <td class="font-semibold">{{ r.studentName }}</td>
                    <td>
                      <select [(ngModel)]="r.status" class="app-input w-36 text-xs">
                        <option value="PRESENT">PRESENT</option>
                        <option value="ABSENT">ABSENT</option>
                        <option value="HALF_DAY">HALF DAY</option>
                        <option value="LEAVE">LEAVE</option>
                      </select>
                    </td>
                    <td>
                      <input type="text" [(ngModel)]="r.remarks" placeholder="Optional note..." class="app-input text-xs" />
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="text-center py-8 text-slate-400">No students found for {{ gradeLevel }} - {{ section }}.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class StudentAttendancePage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly isSaving = signal<boolean>(false);
  readonly rows = signal<AttendanceRow[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  gradeLevel = 'Grade 10';
  section = 'A';
  dateStr = new Date().toISOString().slice(0, 10);

  ngOnInit(): void {
    this.graphql.query<{ teacherClassCohorts: { gradeLevel: string; section: string }[] }>(TEACHER_CLASS_COHORTS_QUERY).subscribe({
      next: (res) => {
        const first = res.teacherClassCohorts?.[0];
        if (first) {
          this.gradeLevel = first.gradeLevel;
          this.section = first.section;
        }
        this.loadSheet();
      },
      error: () => this.loadSheet(),
    });
  }

  loadSheet(): void {
    this.isLoading.set(true);
    this.graphql
      .query<{ teacherClassAttendance: AttendanceRow[] }>(TEACHER_CLASS_ATTENDANCE_QUERY, {
        gradeLevel: this.gradeLevel.trim(),
        section: this.section.trim(),
        dateStr: this.dateStr,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.rows.set((res.teacherClassAttendance || []).map((r) => ({ ...r })));
        },
        error: () => this.isLoading.set(false),
      });
  }

  markAllPresent(): void {
    for (const r of this.rows()) r.status = 'PRESENT';
  }

  saveAttendance(): void {
    this.isSaving.set(true);
    const payload = this.rows().map((r) => ({
      studentId: r.studentId,
      status: r.status,
      remarks: r.remarks,
    }));
    this.graphql
      .mutate<{ saveClassStudentAttendance: { studentId: string }[] }>(SAVE_CLASS_ATTENDANCE_MUTATION, {
        gradeLevel: this.gradeLevel.trim(),
        section: this.section.trim(),
        dateStr: this.dateStr,
        entriesJson: JSON.stringify(payload),
      })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.feedbackMsg.set(`Saved attendance for ${res.saveClassStudentAttendance?.length || 0} students.`);
        },
        error: () => this.isSaving.set(false),
      });
  }
}
