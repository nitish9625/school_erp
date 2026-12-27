import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { MY_TEACHER_STAFF_ATTENDANCE_QUERY, CLOCK_IN_OUT_TEACHER_MUTATION } from '../../graphql/teacher-portal.gql';

interface StaffAttRecord {
  id: string;
  date: string;
  status: string;
  inTime: string;
  outTime: string;
  remarks: string;
}

@Component({
  selector: 'app-my-attendance',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">My Staff Attendance</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Daily biometric/self-service punch logs synced with HR Administration.</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" [disabled]="isPunching()" (click)="punch('CLOCK_IN')" class="app-btn-primary">
            <i class="ri-fingerprint-line"></i><span>Clock In</span>
          </button>
          <button type="button" [disabled]="isPunching()" (click)="punch('CLOCK_OUT')" class="app-btn-secondary">
            <i class="ri-logout-circle-line"></i><span>Clock Out</span>
          </button>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 uppercase">Presence Rate</p>
          <h3 class="text-2xl font-bold text-blue-600 dark:text-sky-400 mt-1">{{ stats().rate | number:'1.0-1' }}%</h3>
        </div>
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 uppercase">Days Present</p>
          <h3 class="text-2xl font-bold text-emerald-600 mt-1">{{ stats().present }}</h3>
        </div>
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Logs</p>
          <h3 class="text-2xl font-bold mt-1">{{ stats().total }}</h3>
        </div>
      </div>

      <div class="app-card overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading...</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                  <th>In Time</th>
                  <th>Out Time</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                @for (r of records(); track r.id) {
                  <tr>
                    <td class="font-semibold">{{ r.date | date:'mediumDate' }}</td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                        {{ r.status }}
                      </span>
                    </td>
                    <td>{{ r.inTime || '—' }}</td>
                    <td>{{ r.outTime || '—' }}</td>
                    <td class="text-slate-500">{{ r.remarks || '—' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="text-center py-8 text-slate-400">No attendance punches recorded yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class MyAttendancePage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly isPunching = signal<boolean>(false);
  readonly records = signal<StaffAttRecord[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  readonly stats = computed(() => {
    const list = this.records();
    const total = list.length;
    const present = list.filter((r) => r.status === 'PRESENT' || r.status === 'HALF_DAY').length;
    const rate = total > 0 ? (present / total) * 100 : 100;
    return { total, present, rate };
  });

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.isLoading.set(true);
    this.graphql.query<{ myTeacherStaffAttendance: StaffAttRecord[] }>(MY_TEACHER_STAFF_ATTENDANCE_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.records.set(res.myTeacherStaffAttendance || []);
      },
      error: () => this.isLoading.set(false),
    });
  }

  punch(action: 'CLOCK_IN' | 'CLOCK_OUT'): void {
    this.isPunching.set(true);
    this.graphql
      .mutate<{ clockInOutTeacher: { inTime: string; outTime: string } }>(CLOCK_IN_OUT_TEACHER_MUTATION, {
        action,
        remarks: 'Self-service faculty punch',
      })
      .subscribe({
        next: (res) => {
          this.isPunching.set(false);
          this.feedbackMsg.set(
            action === 'CLOCK_IN'
              ? `Punched IN at ${res.clockInOutTeacher.inTime}`
              : `Punched OUT at ${res.clockInOutTeacher.outTime}`
          );
          this.loadLogs();
        },
        error: () => this.isPunching.set(false),
      });
  }
}
