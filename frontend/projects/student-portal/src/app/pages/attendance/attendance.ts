import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { MY_ATTENDANCE_QUERY, MY_STUDENT_PROFILE_QUERY } from '../../graphql/student-portal.gql';
import {
  buildAttendanceReportHtml,
  downloadCsvFile,
  downloadHtmlDocument,
  printDocumentHtml,
} from '../../core/utils/document-generator';

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  remarks: string;
  classLevel: { name: string } | null;
  section: { name: string } | null;
}

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">My Attendance</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Daily presence log, attendance percentage, and remarks.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" (click)="downloadReport()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download Report</span>
          </button>
          <button type="button" (click)="printReport()" class="app-btn-secondary">
            <i class="ri-printer-line"></i><span>Print</span>
          </button>
          <button type="button" (click)="exportCsv()" class="app-btn-secondary">
            <i class="ri-file-excel-line"></i><span>CSV</span>
          </button>
          <a routerLink="/leave" class="app-btn-primary">
            <i class="ri-calendar-close-line"></i>
            <span>Apply for Leave</span>
          </a>
        </div>
      </div>

      <!-- Attendance KPIs -->
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Overall Rate</p>
          <h3 class="text-2xl font-bold text-blue-600 dark:text-sky-400 mt-1">{{ stats().rate | number:'1.0-1' }}%</h3>
        </div>
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Present</p>
          <h3 class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{{ stats().present }}</h3>
        </div>
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Absent / Leave</p>
          <h3 class="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">{{ stats().absent }}</h3>
        </div>
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Late Arrivals</p>
          <h3 class="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{{ stats().late }}</h3>
        </div>
      </div>

      <!-- Attendance Log Table -->
      <div class="app-card overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 class="text-sm font-bold text-slate-900 dark:text-white">Daily Attendance Register</h2>
          <span class="text-xs text-slate-400">{{ records().length }} recorded days</span>
        </div>

        @if (isLoading()) {
          <div class="p-10 text-center text-slate-400">
            <i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading attendance...
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Class &amp; Section</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                @for (rec of records(); track rec.id) {
                  <tr>
                    <td class="font-semibold">{{ rec.date | date:'mediumDate' }}</td>
                    <td>{{ rec.classLevel?.name || 'Class' }} {{ rec.section?.name ? '- ' + rec.section?.name : '' }}</td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full" [class]="statusClass(rec.status)">
                        {{ rec.status }}
                      </span>
                    </td>
                    <td class="text-slate-500 dark:text-slate-400">{{ rec.remarks || '—' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="text-center py-8 text-slate-400">
                      No attendance records marked yet for this session.
                    </td>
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
export class AttendancePage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly records = signal<AttendanceRecord[]>([]);
  readonly studentProfile = signal<any | null>(null);

  readonly stats = computed(() => {
    const list = this.records();
    const total = list.length;
    const present = list.filter((r) => r.status === 'PRESENT' || r.status === 'HALF_DAY').length;
    const late = list.filter((r) => r.status === 'LATE').length;
    const absent = list.filter((r) => r.status === 'ABSENT' || r.status === 'ON_LEAVE').length;
    const rate = total > 0 ? ((present + late) / total) * 100 : 100;
    return { total, present, absent, late, rate };
  });

  ngOnInit(): void {
    this.graphql.query<{ myStudentProfile: any }>(MY_STUDENT_PROFILE_QUERY).subscribe({
      next: (res) => this.studentProfile.set(res.myStudentProfile),
    });
    this.graphql.query<{ myStudentAttendance: AttendanceRecord[] }>(MY_ATTENDANCE_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.records.set(res.myStudentAttendance || []);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  private getReportHtml(): string {
    const p = this.studentProfile() || { fullName: 'Student', admissionNumber: 'STU' };
    return buildAttendanceReportHtml(
      p.organization,
      p,
      this.records().map((r) => ({
        date: r.date,
        className: `${r.classLevel?.name || 'Class'}${r.section?.name ? ' - ' + r.section.name : ''}`,
        status: r.status,
        remarks: r.remarks || '—',
      }))
    );
  }

  downloadReport(): void {
    const adm = this.studentProfile()?.admissionNumber || 'STU';
    downloadHtmlDocument(this.getReportHtml(), `Attendance-Report-${adm}.html`);
  }

  printReport(): void {
    printDocumentHtml(this.getReportHtml());
  }

  exportCsv(): void {
    downloadCsvFile(
      ['Date', 'Class', 'Section', 'Status', 'Remarks'],
      this.records().map((r) => [r.date, r.classLevel?.name, r.section?.name, r.status, r.remarks]),
      'My-Attendance.csv'
    );
  }

  statusClass(status: string): string {
    if (status === 'PRESENT') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    if (status === 'LATE' || status === 'HALF_DAY') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
    return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
  }
}
