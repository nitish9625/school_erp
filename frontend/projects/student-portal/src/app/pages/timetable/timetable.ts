import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { AuthService } from '../../core/services/auth.service';
import { STUDENT_TIMETABLE_QUERY } from '../../graphql/student-portal.gql';
import {
  buildTimetableHtml,
  downloadCsvFile,
  downloadHtmlDocument,
  printDocumentHtml,
} from '../../core/utils/document-generator';

interface TimetableItem {
  id: string;
  dayOfWeek: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  roomNumber: string;
  isBreak: boolean;
}

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DAY_LABELS: Record<string, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
};

@Component({
  selector: 'app-timetable',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {{ viewMode() === 'bell' ? 'School Bell Schedule' : 'Class Timetable' }}
          </h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            {{ viewMode() === 'bell'
              ? 'Standard daily period start, end, and break timings.'
              : 'Weekly Mon–Sat period schedule, subject teachers, and room assignments.' }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="app-tab-container">
            <button
              type="button"
              (click)="viewMode.set('timetable')"
              [class]="viewMode() === 'timetable' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-calendar-2-line mr-1.5"></i>Weekly Timetable
            </button>
            <button
              type="button"
              (click)="viewMode.set('bell')"
              [class]="viewMode() === 'bell' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-time-line mr-1.5"></i>Bell Schedule
            </button>
          </div>
          <button type="button" (click)="downloadSchedule()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download</span>
          </button>
          <button type="button" (click)="printSchedule()" class="app-btn-secondary">
            <i class="ri-printer-line"></i><span>Print</span>
          </button>
          <button type="button" (click)="exportCsv()" class="app-btn-secondary">
            <i class="ri-file-excel-line"></i><span>CSV</span>
          </button>
        </div>
      </div>

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading schedule...
        </div>
      } @else if (viewMode() === 'bell') {
        <!-- Bell Schedule View -->
        <div class="app-card overflow-hidden">
          <div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-800 dark:text-white">Daily Period &amp; Recess Bell Timings</h2>
            <span class="text-xs text-slate-500 dark:text-slate-400">{{ bellPeriods().length }} slots configured</span>
          </div>
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Timing</th>
                  <th>Duration</th>
                  <th>Slot Type</th>
                </tr>
              </thead>
              <tbody>
                @for (slot of bellPeriods(); track slot.periodNumber) {
                  <tr>
                    <td class="font-semibold">
                      {{ slot.isBreak ? 'Recess / Break' : 'Period ' + slot.periodNumber }}
                    </td>
                    <td>{{ slot.startTime }} &ndash; {{ slot.endTime }}</td>
                    <td>{{ computeDuration(slot.startTime, slot.endTime) }}</td>
                    <td>
                      <span
                        class="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        [class]="slot.isBreak
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-sky-300'">
                        {{ slot.isBreak ? 'Break Bell' : 'Teaching Period' }}
                      </span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="text-center py-8 text-slate-400">No bell schedule entries found.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <!-- Day Selector -->
        <div class="flex flex-wrap gap-2">
          @for (day of weekdays; track day) {
            <button
              type="button"
              (click)="selectedDay.set(day)"
              class="px-4 py-2 rounded-xl text-xs font-bold border transition-all"
              [class]="selectedDay() === day
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'">
              {{ dayLabel(day) }}
            </button>
          }
        </div>

        <!-- Periods List for Selected Day -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (slot of daySlots(); track slot.id) {
            <div
              class="app-card p-4 border-l-4"
              [class]="slot.isBreak ? 'border-l-amber-500' : 'border-l-blue-600'">
              <div class="flex items-center justify-between mb-2">
                <span
                  class="text-xs font-bold px-2.5 py-0.5 rounded-full"
                  [class]="slot.isBreak
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                    : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300'">
                  {{ slot.isBreak ? 'Break' : 'Period ' + slot.periodNumber }}
                </span>
                <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {{ slot.startTime }} - {{ slot.endTime }}
                </span>
              </div>
              <h3 class="text-base font-bold text-slate-900 dark:text-white">
                {{ slot.subjectName }}
              </h3>
              @if (slot.subjectCode) {
                <p class="text-xs text-slate-400 font-mono">{{ slot.subjectCode }}</p>
              }
              <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span><i class="ri-user-voice-line mr-1"></i>{{ slot.teacherName || 'Campus Staff' }}</span>
                <span><i class="ri-door-open-line mr-1"></i>{{ slot.roomNumber || 'Room TBD' }}</span>
              </div>
            </div>
          } @empty {
            <div class="md:col-span-2 lg:col-span-3 app-card p-10 text-center text-slate-400">
              No periods scheduled for {{ dayLabel(selectedDay()) }}.
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class TimetablePage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  readonly weekdays = WEEKDAYS;
  readonly isLoading = signal<boolean>(true);
  readonly viewMode = signal<'timetable' | 'bell'>('timetable');
  readonly selectedDay = signal<string>('MON');
  readonly slots = signal<TimetableItem[]>([]);

  readonly daySlots = computed(() =>
    this.slots()
      .filter((s) => s.dayOfWeek === this.selectedDay())
      .sort((a, b) => a.periodNumber - b.periodNumber)
  );

  readonly bellPeriods = computed(() => {
    const map = new Map<number, TimetableItem>();
    for (const s of this.slots()) {
      if (!map.has(s.periodNumber)) {
        map.set(s.periodNumber, s);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.periodNumber - b.periodNumber);
  });

  ngOnInit(): void {
    const mode = this.route.snapshot.data['mode'];
    if (mode === 'bell') {
      this.viewMode.set('bell');
    }
    const jsDay = new Date().getDay();
    if (jsDay >= 1 && jsDay <= 6) {
      this.selectedDay.set(WEEKDAYS[jsDay - 1] || 'MON');
    }
    this.loadTimetable();
  }

  dayLabel(code: string): string {
    return DAY_LABELS[code] || code;
  }

  computeDuration(start: string, end: string): string {
    const parseMin = (t: string): number | null => {
      const m = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)?\s*$/i.exec(t || '');
      if (!m) return null;
      let hh = parseInt(m[1], 10);
      const mm = parseInt(m[2], 10);
      const ap = (m[3] || '').toUpperCase();
      if (ap === 'PM' && hh < 12) hh += 12;
      if (ap === 'AM' && hh === 12) hh = 0;
      return hh * 60 + mm;
    };
    const sMin = parseMin(start);
    const eMin = parseMin(end);
    if (sMin !== null && eMin !== null && eMin > sMin) {
      return `${eMin - sMin} mins`;
    }
    return '—';
  }

  loadTimetable(): void {
    this.isLoading.set(true);
    this.graphql.query<{ studentTimetable: TimetableItem[] }>(STUDENT_TIMETABLE_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.slots.set(res.studentTimetable || []);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  private getScheduleHtml(): string {
    const title = this.viewMode() === 'bell' ? 'Bell & Period Schedule' : 'Weekly Class Timetable';
    return buildTimetableHtml(this.authService.currentOrganization(), title, this.slots());
  }

  downloadSchedule(): void {
    downloadHtmlDocument(this.getScheduleHtml(), `${this.viewMode() === 'bell' ? 'Bell-Schedule' : 'Class-Timetable'}.html`);
  }

  printSchedule(): void {
    printDocumentHtml(this.getScheduleHtml());
  }

  exportCsv(): void {
    downloadCsvFile(
      ['Day', 'Period', 'Start', 'End', 'Subject', 'Code', 'Teacher', 'Room'],
      this.slots().map((s) => [s.dayOfWeek, s.periodNumber, s.startTime, s.endTime, s.subjectName, s.subjectCode, s.teacherName, s.roomNumber]),
      'Student-Timetable.csv'
    );
  }
}
