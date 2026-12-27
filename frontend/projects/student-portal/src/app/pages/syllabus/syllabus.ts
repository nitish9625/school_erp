import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GraphQLService } from '../../core/services/graphql.service';
import { AuthService } from '../../core/services/auth.service';
import { STUDENT_CALENDAR_AND_HOLIDAYS_QUERY, STUDENT_LESSON_PLANS_QUERY } from '../../graphql/student-portal.gql';
import { downloadCsvFile } from '../../core/utils/document-generator';

interface SubjectItem {
  id: string;
  name: string;
  code: string;
  shortName: string;
  description: string;
  category: string;
}

interface LessonUnit {
  id: string;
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
  selector: 'app-syllabus',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Syllabus, Course Units &amp; Books</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Active subjects, prescribed textbooks, and live chapter/unit completion updated by faculty.</p>
        </div>
        <button type="button" (click)="exportSyllabusCsv()" class="app-btn-secondary">
          <i class="ri-download-line"></i><span>Download Syllabus CSV</span>
        </button>
      </div>

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading syllabus &amp; lesson units...
        </div>
      } @else {
        <!-- Curriculum Subjects -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (sub of subjects(); track sub.id) {
            <div class="app-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    {{ sub.code }}
                  </span>
                  <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {{ sub.category || sub.shortName || 'CORE' }}
                  </span>
                </div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ sub.name }}</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  {{ sub.description || 'Prescribed textbook, reference modules & lab manual for current session.' }}
                </p>
              </div>
              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span><i class="ri-book-open-line mr-1 text-blue-600"></i>Course Textbook</span>
                <span class="text-emerald-600 dark:text-emerald-400 font-semibold">Active</span>
              </div>
            </div>
          }
        </div>

        <!-- Live Lesson Plan / Unit Progress -->
        <div class="app-card p-5">
          <h2 class="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <i class="ri-list-check-3 text-blue-600 dark:text-sky-400"></i>
            Unit-by-Unit Teaching Progress
          </h2>
          <div class="space-y-3">
            @for (u of units(); track u.id) {
              <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div>
                    <span class="text-xs font-bold text-blue-600 dark:text-sky-400">{{ u.subjectName }} • Unit {{ u.unitNumber }}</span>
                    <h3 class="text-sm font-bold text-slate-900 dark:text-white">{{ u.unitTitle }}</h3>
                  </div>
                  <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-sky-300">
                    {{ u.completionPct }}% • {{ u.status }}
                  </span>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 mb-2.5">{{ u.topicsSummary }}</p>
                <div class="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div class="h-full bg-blue-600 rounded-full transition-all" [style.width.%]="u.completionPct"></div>
                </div>
              </div>
            } @empty {
              <p class="text-xs text-slate-400 text-center py-6">No unit lesson plans published yet.</p>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class SyllabusPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal<boolean>(true);
  readonly subjects = signal<SubjectItem[]>([]);
  readonly units = signal<LessonUnit[]>([]);

  ngOnInit(): void {
    const orgId = this.authService.currentOrganization()?.id || null;
    let pending = 2;
    const done = () => {
      pending -= 1;
      if (pending <= 0) this.isLoading.set(false);
    };

    this.graphql.query<{ subjects: SubjectItem[] }>(STUDENT_CALENDAR_AND_HOLIDAYS_QUERY, { organizationId: orgId }).subscribe({
      next: (res) => { this.subjects.set(res.subjects || []); done(); },
      error: done,
    });
    this.graphql.query<{ studentLessonPlans: LessonUnit[] }>(STUDENT_LESSON_PLANS_QUERY).subscribe({
      next: (res) => { this.units.set(res.studentLessonPlans || []); done(); },
      error: done,
    });
  }

  exportSyllabusCsv(): void {
    downloadCsvFile(
      ['Subject', 'Unit #', 'Unit Title', 'Topics Summary', 'Target Date', 'Completion %', 'Status', 'Teacher'],
      this.units().map((u) => [u.subjectName, u.unitNumber, u.unitTitle, u.topicsSummary, u.targetDate, u.completionPct, u.status, u.teacherName]),
      'Student-Syllabus-Units.csv'
    );
  }
}
