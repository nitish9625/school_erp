import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { AuthService } from '../../core/services/auth.service';
import { MenuService } from '../../core/services/menu.service';
import { TEACHER_DASHBOARD_QUERY, CLOCK_IN_OUT_TEACHER_MUTATION } from '../../graphql/teacher-portal.gql';

interface ScheduleSlot {
  id: string;
  gradeLevel: string;
  section: string;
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

interface TeacherDashboardData {
  assignedClassesCount: number;
  totalStudentsCount: number;
  todayPeriodsCount: number;
  activeHomeworkCount: number;
  pendingGradingCount: number;
  pendingStudentLeavesCount: number;
  todayStaffStatus: string;
  myAttendanceRate: number;
  teacher: {
    id: string;
    employeeId: string;
    fullName: string;
    designation: string;
    department: string;
    qualification: string;
    status: string;
  } | null;
  organization: {
    id: string;
    name: string;
    code: string;
    affiliationBoard: string;
  } | null;
  todaySchedule: ScheduleSlot[];
  pinnedNotices: NoticeItem[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="space-y-6">
      <!-- Faculty Hero Banner -->
      <div class="rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-sky-600 text-white p-6 shadow-md">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-3">
              <i class="ri-user-star-line"></i>
              <span>{{ dashboard()?.organization?.name || authService.currentOrganization()?.name || 'Teacher Portal' }}</span>
            </div>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome, {{ dashboard()?.teacher?.fullName || (authService.currentUser()?.firstName + ' ' + (authService.currentUser()?.lastName || '')).trim() || 'Faculty' }}
            </h1>
            <p class="text-sm text-blue-100 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              @if (dashboard()?.teacher) {
                <span><i class="ri-briefcase-line mr-1"></i>{{ dashboard()!.teacher!.designation || 'Teacher' }} • {{ dashboard()!.teacher!.department || 'Academics' }}</span>
                <span><i class="ri-id-card-line mr-1"></i>Emp ID: {{ dashboard()!.teacher!.employeeId }}</span>
              } @else if (isLoading()) {
                <span>Loading faculty workspace...</span>
              }
              <span>
                <i class="ri-time-line mr-1"></i>Today Punch: <strong>{{ dashboard()?.todayStaffStatus || 'NOT_MARKED' }}</strong>
              </span>
            </p>
          </div>

          <div class="flex flex-wrap gap-2.5">
            <button
              type="button"
              [disabled]="isClocking()"
              (click)="punchAttendance(dashboard()?.todayStaffStatus === 'PRESENT' ? 'CLOCK_OUT' : 'CLOCK_IN')"
              class="px-4 py-2 rounded-xl bg-white text-blue-700 font-semibold text-xs sm:text-sm shadow-sm hover:bg-blue-50 transition-colors inline-flex items-center gap-2">
              <i [class]="dashboard()?.todayStaffStatus === 'PRESENT' ? 'ri-logout-circle-line' : 'ri-fingerprint-line'"></i>
              <span>{{ dashboard()?.todayStaffStatus === 'PRESENT' ? 'Punch Out' : 'Clock In Now' }}</span>
            </button>
            <a routerLink="/student-attendance" class="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-semibold text-xs sm:text-sm transition-colors inline-flex items-center gap-2">
              <i class="ri-user-follow-line"></i>
              <span>Mark Class Roll Call</span>
            </a>
          </div>
        </div>
      </div>

      @if (punchFeedback()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ punchFeedback() }}</span>
          <button type="button" (click)="punchFeedback.set(null)" class="font-bold">&times;</button>
        </div>
      }

      <!-- 4 Live KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <a routerLink="/my-classes" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Classes &amp; Students</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ dashboard()?.assignedClassesCount ?? 0 }} Classes
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ dashboard()?.totalStudentsCount ?? 0 }} active students enrolled
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-sky-400 flex items-center justify-center text-xl">
              <i class="ri-group-line"></i>
            </div>
          </div>
        </a>

        <a routerLink="/homework" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Homework Grading</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ dashboard()?.pendingGradingCount ?? 0 }} To Grade
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ dashboard()?.activeHomeworkCount ?? 0 }} active assignments
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xl">
              <i class="ri-task-line"></i>
            </div>
          </div>
        </a>

        <a routerLink="/student-leaves" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Student Leave Queue</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ dashboard()?.pendingStudentLeavesCount ?? 0 }} Pending
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Awaiting class teacher review
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center text-xl">
              <i class="ri-survey-line"></i>
            </div>
          </div>
        </a>

        <a routerLink="/my-attendance" class="app-stat-card hover:border-blue-400 transition-colors block">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">My Attendance Rate</p>
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {{ (dashboard()?.myAttendanceRate ?? 100) | number:'1.0-1' }}%
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ dashboard()?.todayPeriodsCount ?? 0 }} teaching periods today
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl">
              <i class="ri-calendar-check-line"></i>
            </div>
          </div>
        </a>
      </div>

      <!-- Today's Lectures + Notices & Quick Workbench -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 app-card p-5">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <i class="ri-calendar-2-line text-blue-600 dark:text-sky-400"></i>
                Today's Teaching Periods
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">Scheduled classes, subjects, and rooms</p>
            </div>
            <a routerLink="/timetable" class="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline">
              Weekly Schedule &rarr;
            </a>
          </div>

          @if (isLoading()) {
            <div class="py-10 text-center text-slate-400 text-sm">
              <i class="ri-loader-4-line animate-spin text-2xl block mb-2"></i>
              Loading teaching schedule...
            </div>
          } @else {
            <div class="space-y-2.5">
              @for (slot of dashboard()?.todaySchedule || []; track slot.id) {
                <div class="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3.5 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-sky-300 flex items-center justify-center shrink-0 text-xs font-bold">
                      P{{ slot.periodNumber }}
                    </div>
                    <div class="min-w-0">
                      <p class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                        {{ slot.subjectName }} • {{ slot.gradeLevel }} {{ slot.section }}
                      </p>
                      <p class="text-xs text-slate-500 dark:text-slate-400 truncate">
                        <i class="ri-map-pin-line mr-1"></i>{{ slot.roomNumber || 'Main Wing' }}
                        <span class="mx-2">•</span>
                        <span>{{ slot.teacherName }}</span>
                      </p>
                    </div>
                  </div>
                  <span class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 shrink-0">
                    {{ slot.startTime }} – {{ slot.endTime }}
                  </span>
                </div>
              } @empty {
                <div class="py-8 text-center text-slate-400 text-sm">No teaching periods assigned today.</div>
              }
            </div>
          }
        </div>

        <div class="lg:col-span-5 space-y-6">
          <div class="app-card p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <i class="ri-megaphone-line text-blue-600 dark:text-sky-400"></i>
                Recent Circulars &amp; Notices
              </h2>
              <a routerLink="/notices" class="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline">
                Post / View &rarr;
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
                <p class="text-xs text-slate-400 py-4 text-center">No circulars posted yet.</p>
              }
            </div>
          </div>

          <div class="app-card p-5">
            <h2 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <i class="ri-shield-check-line text-emerald-600 dark:text-emerald-400"></i>
              Faculty Workbench &amp; Access
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Role: <strong>{{ authService.currentUser()?.role?.name || 'Faculty' }}</strong> •
              <strong>{{ menuService.rawMenus().length }}</strong> portal groups enabled via dynamic RBAC.
            </p>
            <div class="grid grid-cols-2 gap-2.5 text-xs">
              <a routerLink="/marks-entry" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold">
                <i class="ri-edit-box-line text-blue-600"></i><span>Enter Marks</span>
              </a>
              <a routerLink="/homework" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold">
                <i class="ri-task-line text-sky-600"></i><span>Assign Homework</span>
              </a>
              <a routerLink="/my-leave" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold">
                <i class="ri-calendar-close-line text-indigo-600"></i><span>Apply Leave</span>
              </a>
              <a routerLink="/profile" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 font-semibold">
                <i class="ri-id-card-line text-emerald-600"></i><span>Staff ID Card</span>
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

  readonly isLoading = signal<boolean>(true);
  readonly isClocking = signal<boolean>(false);
  readonly dashboard = signal<TeacherDashboardData | null>(null);
  readonly punchFeedback = signal<string | null>(null);

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.graphql.query<{ teacherPortalDashboard: TeacherDashboardData }>(TEACHER_DASHBOARD_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.dashboard.set(res.teacherPortalDashboard);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  punchAttendance(action: 'CLOCK_IN' | 'CLOCK_OUT'): void {
    this.isClocking.set(true);
    this.graphql
      .mutate<{ clockInOutTeacher: { id: string; status: string; inTime: string; outTime: string } }>(
        CLOCK_IN_OUT_TEACHER_MUTATION,
        { action, remarks: 'Self-service faculty punch' }
      )
      .subscribe({
        next: (res) => {
          this.isClocking.set(false);
          const rec = res.clockInOutTeacher;
          this.punchFeedback.set(
            action === 'CLOCK_IN'
              ? `Clocked in at ${rec.inTime || 'now'} (${rec.status}).`
              : `Clocked out at ${rec.outTime || 'now'}.`
          );
          this.loadDashboard();
        },
        error: () => {
          this.isClocking.set(false);
        },
      });
  }
}
