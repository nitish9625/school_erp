import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import { MY_STUDENT_PROFILE_QUERY, STUDENT_EXAMS_QUERY } from '../../graphql/student-portal.gql';
import {
  buildAdmitCardHtml,
  buildReportCardHtml,
  downloadCsvFile,
  downloadHtmlDocument,
  printDocumentHtml,
} from '../../core/utils/document-generator';

interface ExamItem {
  id: string;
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
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {{ activeTab() === 'datesheet' ? 'Examination Datesheet' : 'Report Card & Marks' }}
          </h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            View upcoming exam schedules, seating rooms, published subject marks, and GPA summary.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="app-tab-container">
            <button
              type="button"
              (click)="activeTab.set('datesheet')"
              [class]="activeTab() === 'datesheet' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-calendar-event-line mr-1.5"></i>Datesheet
            </button>
            <button
              type="button"
              (click)="activeTab.set('report')"
              [class]="activeTab() === 'report' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-bar-chart-grouped-line mr-1.5"></i>Report Card
            </button>
          </div>
          @if (activeTab() === 'datesheet') {
            <button type="button" (click)="downloadAdmitCard()" class="app-btn-secondary">
              <i class="ri-download-line"></i><span>Download Admit Card</span>
            </button>
            <button type="button" (click)="exportDatesheetCsv()" class="app-btn-secondary">
              <i class="ri-file-excel-line"></i><span>CSV</span>
            </button>
          } @else {
            <button type="button" (click)="downloadReportCard()" class="app-btn-secondary">
              <i class="ri-download-line"></i><span>Download Report Card</span>
            </button>
            <button type="button" (click)="printReportCard()" class="app-btn-secondary">
              <i class="ri-printer-line"></i><span>Print Report</span>
            </button>
            <button type="button" (click)="exportMarksCsv()" class="app-btn-secondary">
              <i class="ri-file-excel-line"></i><span>CSV</span>
            </button>
          }
        </div>
      </div>

      @if (activeTab() === 'report') {
        <!-- Summary Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="app-stat-card">
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Aggregate Percentage</p>
            <h3 class="text-2xl font-bold text-blue-600 dark:text-sky-400 mt-1">{{ summary().pct | number:'1.0-1' }}%</h3>
          </div>
          <div class="app-stat-card">
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Total Marks Scored</p>
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ summary().obtained }} / {{ summary().max }}</h3>
          </div>
          <div class="app-stat-card">
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Published Subjects</p>
            <h3 class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{{ publishedResults().length }}</h3>
          </div>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-10 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i> Loading examination records...
        </div>
      } @else if (activeTab() === 'datesheet') {
        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Exam Name</th>
                  <th>Subject</th>
                  <th>Exam Date</th>
                  <th>Seating Room</th>
                  <th>Max Marks</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                @for (item of items(); track item.id) {
                  <tr>
                    <td class="font-semibold">{{ item.examName }}</td>
                    <td>{{ item.subjectName }} <span class="text-xs text-slate-400">({{ item.subjectCode }})</span></td>
                    <td>{{ item.examDate | date:'mediumDate' }}</td>
                    <td>{{ item.roomNumber || 'Exam Hall' }}</td>
                    <td>{{ item.maxMarks }}</td>
                    <td>
                      <span
                        class="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        [class]="(item.isPublished && item.marksObtained !== null)
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-sky-300'">
                        {{ (item.isPublished && item.marksObtained !== null) ? 'Completed & Published' : 'Upcoming / Scheduled' }}
                      </span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="text-center py-8 text-slate-400">No exam datesheet records available.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Examination</th>
                  <th>Subject</th>
                  <th>Marks Obtained</th>
                  <th>Max Marks</th>
                  <th>Grade</th>
                  <th>Faculty Remarks</th>
                </tr>
              </thead>
              <tbody>
                @for (res of publishedResults(); track res.id) {
                  <tr>
                    <td class="font-semibold">{{ res.examName }}</td>
                    <td>{{ res.subjectName }}</td>
                    <td class="font-bold text-blue-600 dark:text-sky-400">{{ res.marksObtained ?? 0 }}</td>
                    <td>{{ res.maxMarks }}</td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                        {{ res.grade || 'A' }}
                      </span>
                    </td>
                    <td class="text-slate-500 dark:text-slate-400">{{ res.remarks || 'Good progress' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="text-center py-8 text-slate-400">No published marks yet.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class ExamsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly route = inject(ActivatedRoute);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly activeTab = signal<'datesheet' | 'report'>('datesheet');
  readonly items = signal<ExamItem[]>([]);
  readonly studentProfile = signal<any | null>(null);

  readonly publishedResults = computed(() =>
    this.items().filter((i) => i.isPublished && i.marksObtained !== null)
  );

  readonly summary = computed(() => {
    const list = this.publishedResults();
    const obtained = list.reduce((acc, r) => acc + (r.marksObtained ?? 0), 0);
    const max = list.reduce((acc, r) => acc + (r.maxMarks || 0), 0);
    const pct = max > 0 ? (obtained / max) * 100 : 0;
    return { obtained, max, pct };
  });

  ngOnInit(): void {
    const mode = this.route.snapshot.data['mode'];
    if (mode === 'report') {
      this.activeTab.set('report');
    }
    this.graphql.query<{ myStudentProfile: any }>(MY_STUDENT_PROFILE_QUERY).subscribe({
      next: (res) => this.studentProfile.set(res.myStudentProfile),
    });
    this.graphql.query<{ studentExamResults: ExamItem[] }>(STUDENT_EXAMS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.items.set(res.studentExamResults || []);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  downloadAdmitCard(): void {
    const p = this.studentProfile() || { fullName: 'Student', admissionNumber: 'STU' };
    downloadHtmlDocument(
      buildAdmitCardHtml(p.organization, [p], this.items()),
      `Admit-Card-${p.admissionNumber || 'STU'}.html`
    );
  }

  exportDatesheetCsv(): void {
    downloadCsvFile(
      ['Exam Name', 'Subject Code', 'Subject Name', 'Date', 'Room', 'Max Marks'],
      this.items().map((i) => [i.examName, i.subjectCode, i.subjectName, i.examDate, i.roomNumber, i.maxMarks]),
      'Exam-Datesheet.csv'
    );
  }

  downloadReportCard(): void {
    const p = this.studentProfile() || { fullName: 'Student', admissionNumber: 'STU' };
    downloadHtmlDocument(
      buildReportCardHtml(p.organization, p, this.items()),
      `Report-Card-${p.admissionNumber || 'STU'}.html`
    );
  }

  exportMarksCsv(): void {
    downloadCsvFile(
      ['Exam', 'Code', 'Subject', 'Marks Obtained', 'Max Marks', 'Grade', 'Remarks'],
      this.publishedResults().map((r) => [r.examName, r.subjectCode, r.subjectName, r.marksObtained, r.maxMarks, r.grade, r.remarks]),
      'Exam-Report-Card.csv'
    );
  }

  printReportCard(): void {
    const p = this.studentProfile() || { fullName: 'Student', admissionNumber: 'STU' };
    printDocumentHtml(buildReportCardHtml(p.organization, p, this.items()));
  }
}
