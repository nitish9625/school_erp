import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { AuthService } from '../../core/services/auth.service';
import { MenuService } from '../../core/services/menu.service';
import { PermissionService } from '../../core/services/permission.service';
import { STUDENT_DASHBOARD_QUERY } from '../../graphql/student-portal.gql';

interface TimetableSlot {
  id: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  roomNumber: string;
  isBreak: boolean;
}

interface NoticeItem {
  id: string;
  title: string;
  content: string;
  category: string;
  publishedBy: string;
  isPinned: boolean;
  publishedAt: string;
}

interface DashboardData {
  attendancePercentage: number;
  presentDays: number;
  totalAttendanceDays: number;
  pendingHomeworkCount: number;
  submittedHomeworkCount: number;
  pendingFeeAmount: number;
  paidFeeAmount: number;
  averagePercentage: number;
  overallGrade: string;
  upcomingExamCount: number;
  pendingLeaveCount: number;
  unreadNoticesCount: number;
  student: {
    id: string;
    admissionNumber: string;
    rollNumber: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    gradeLevel: string;
    section: string;
    status: string;
    guardianName: string;
  } | null;
  organization: {
    id: string;
    name: string;
    code: string;
    affiliationBoard: string;
    currencyCode: string;
  } | null;
  todaySchedule: TimetableSlot[];
  pinnedNotices: NoticeItem[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="space-y-6">
      <!-- Top Welcome Hero -->
      <div class="rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-sky-600 text-white p-6 shadow-md relative overflow-hidden">
        <div class="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-3">
              <i class="ri-sparkling-line"></i>
              <span>{{ dashboard()?.organization?.name || authService.currentOrganization()?.name || 'Student Portal' }}</span>
            </div>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight">
              Hello, {{ dashboard()?.student?.fullName || (authService.currentUser()?.firstName + ' ' + (authService.currentUser()?.lastName || '')).trim() || 'Student' }}
            </h1>
            <p class="text-sm text-blue-100 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              @if (dashboard()?.student) {
                <span><i class="ri-book-open-line mr-1"></i>{{ dashboard()?.student?.gradeLevel }} • {{ dashboard()?.student?.section }}</span>
                <span><i class="ri-hashtag mr-1"></i>Roll No: {{ dashboard()?.student?.rollNumber || 'N/A' }}</span>
                <span><i class="ri-id-card-line mr-1"></i>Adm: {{ dashboard()?.student?.admissionNumber }}</span>
              } @else if (isLoading()) {
                <span>Loading your academic profile...</span>
              } @else {
                <span>Role: {{ authService.currentUser()?.role?.name || 'Portal Preview' }}</span>
              }
            </p>
          </div>

          <div class="flex flex-wrap gap-2.5">
            <a routerLink="/profile" class="px-4 py-2 rounded-xl bg-white text-blue-700 font-semibold text-xs sm:text-sm shadow-sm hover:bg-blue-50 transition-colors inline-flex items-center gap-2">
              <i class="ri-id-card-line"></i>
              <span>ID Card &amp; Profile</span>
            </a>
            <a routerLink="/documents" class="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-semibold text-xs sm:text-sm transition-colors inline-flex items-center gap-2">
              <i class="ri-download-2-line"></i>
              <span>Admit Card &amp; Docs</span>
            </a>
            <a routerLink="/homework" class="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-semibold text-xs sm:text-sm transition-colors inline-flex items-center gap-2">
              <i class="ri-task-line"></i>
              <span>Pending Tasks ({{ dashboard()?.pendingHomeworkCount ?? 0 }})</span>
            </a>
          </div>
        </div>
      </div>

      @if (errorMsg()) {
        <div class="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-sm flex items-center justify-between">
          <span><i class="ri-error-warning-line mr-2"></i>{{ errorMsg() }}</span>
          <button type="button" (click)="loadDashboard()" class="text-xs font-semibold underline">Retry</button>
        </div>
      }

      <!-- 4 Live KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <a routerLink="/attendance" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Attendance Rate</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ (dashboard()?.attendancePercentage ?? 0) | number:'1.0-1' }}%
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ dashboard()?.presentDays ?? 0 }} / {{ dashboard()?.totalAttendanceDays ?? 0 }} days present
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl">
              <i class="ri-calendar-check-line"></i>
            </div>
          </div>
        </a>

        <a routerLink="/homework" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Homework &amp; Tasks</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ dashboard()?.pendingHomeworkCount ?? 0 }} Pending
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ dashboard()?.submittedHomeworkCount ?? 0 }} submitted / graded
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xl">
              <i class="ri-task-line"></i>
            </div>
          </div>
        </a>

        <a routerLink="/report-card" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Academic Score</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ (dashboard()?.averagePercentage ?? 0) | number:'1.0-1' }}% ({{ dashboard()?.overallGrade || 'N/A' }})
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ dashboard()?.upcomingExamCount ?? 0 }} upcoming exams
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-sky-400 flex items-center justify-center text-xl">
              <i class="ri-award-line"></i>
            </div>
          </div>
        </a>

        <a routerLink="/fees" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Pending Fees</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ currencySymbol() }}{{ (dashboard()?.pendingFeeAmount ?? 0) | number:'1.0-0' }}
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ currencySymbol() }}{{ (dashboard()?.paidFeeAmount ?? 0) | number:'1.0-0' }} paid this session
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center text-xl">
              <i class="ri-bank-card-line"></i>
            </div>
          </div>
        </a>
      </div>

      <!-- Main Content Split: Today Schedule + Notices & Quick Actions -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Today's Timetable -->
        <div class="lg:col-span-7 app-card p-5">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <i class="ri-calendar-2-line text-blue-600 dark:text-sky-400"></i>
                Today's Class Schedule
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">Periods &amp; assigned faculty for today</p>
            </div>
            <a routerLink="/timetable" class="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline">
              Full Timetable &rarr;
            </a>
          </div>

          @if (isLoading()) {
            <div class="py-10 text-center text-slate-400 text-sm">
              <i class="ri-loader-4-line animate-spin text-2xl block mb-2"></i>
              Loading today's schedule...
            </div>
          } @else if ((dashboard()?.todaySchedule?.length ?? 0) === 0) {
            <div class="py-10 text-center text-slate-400 text-sm border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              <i class="ri-cup-line text-2xl block mb-1"></i>
              No periods scheduled for today. Check the weekly timetable for Mon–Sat classes.
            </div>
          } @else {
            <div class="space-y-2.5">
              @for (slot of dashboard()?.todaySchedule || []; track slot.id) {
                <div
                  class="p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3"
                  [class]="slot.isBreak
                    ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/70 dark:border-amber-800/40'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/70'">
                  <div class="flex items-center gap-3.5 min-w-0">
                    <div
                      class="w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 text-xs font-bold"
                      [class]="slot.isBreak
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-sky-300'">
                      @if (slot.isBreak) {
                        <i class="ri-cup-line text-base"></i>
                      } @else {
                        <span>P{{ slot.periodNumber }}</span>
                      }
                    </div>
                    <div class="min-w-0">
                      <p class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                        {{ slot.subjectName }}
                        @if (slot.subjectCode) {
                          <span class="text-xs font-normal text-slate-400 ml-1">({{ slot.subjectCode }})</span>
                        }
                      </p>
                      <p class="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @if (!slot.isBreak) {
                          <span><i class="ri-user-voice-line mr-1"></i>{{ slot.teacherName || 'Assigned Faculty' }}</span>
                          <span class="mx-2">•</span>
                        }
                        <span><i class="ri-map-pin-line mr-1"></i>{{ slot.roomNumber || 'Main Wing' }}</span>
                      </p>
                    </div>
                  </div>
                  <div class="text-right shrink-0">
                    <span class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      {{ slot.startTime }} – {{ slot.endTime }}
                    </span>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Pinned Notices + Quick Shortcuts -->
        <div class="lg:col-span-5 space-y-6">
          <div class="app-card p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <i class="ri-megaphone-line text-blue-600 dark:text-sky-400"></i>
                Pinned Notices
              </h2>
              <a routerLink="/notices" class="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline">
                View All ({{ dashboard()?.unreadNoticesCount ?? 0 }}) &rarr;
              </a>
            </div>

            <div class="space-y-3">
              @for (n of dashboard()?.pinnedNotices || []; track n.id) {
                <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-sky-300">
                      {{ n.category }}
                    </span>
                    <span class="text-[11px] text-slate-400">{{ n.publishedAt | date:'mediumDate' }}</span>
                  </div>
                  <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">{{ n.title }}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{{ n.content }}</p>
                </div>
              } @empty {
                <p class="text-xs text-slate-400 py-4 text-center">No pinned notices right now.</p>
              }
            </div>
          </div>

          <!-- Student Role Access Summary Card -->
          <div class="app-card p-5">
            <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <i class="ri-shield-check-line text-emerald-600 dark:text-emerald-400"></i>
              Portal Access &amp; Quick Actions
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Signed in as <strong>{{ authService.currentUser()?.roleName || 'Student' }}</strong>.
              Active dynamic modules: <strong>{{ menuService.rawMenus().length }}</strong> groups.
            </p>
            <div class="grid grid-cols-2 gap-2.5 text-xs">
              <a routerLink="/leave" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <i class="ri-calendar-close-line text-blue-600"></i>
                <span>Apply Leave ({{ dashboard()?.pendingLeaveCount ?? 0 }})</span>
              </a>
              <a routerLink="/services" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <i class="ri-bus-line text-sky-600"></i>
                <span>Campus Services</span>
              </a>
              <a routerLink="/calendar" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <i class="ri-calendar-todo-line text-indigo-600"></i>
                <span>Academic Calendar</span>
              </a>
              <a routerLink="/syllabus" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <i class="ri-book-mark-line text-emerald-600"></i>
                <span>Syllabus &amp; Books</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DashboardPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  readonly authService = inject(AuthService);
  readonly menuService = inject(MenuService);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly errorMsg = signal<string | null>(null);
  readonly dashboard = signal<DashboardData | null>(null);

  ngOnInit(): void {
    this.loadDashboard();
  }

  currencySymbol(): string {
    const code = this.dashboard()?.organization?.currencyCode || 'INR';
    return code === 'USD' ? '$' : code === 'EUR' ? '€' : '₹';
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMsg.set(null);
    this.graphql.query<{ studentPortalDashboard: DashboardData }>(STUDENT_DASHBOARD_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.dashboard.set(res.studentPortalDashboard);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.message || 'Unable to load dashboard data.');
      },
    });
  }
}
