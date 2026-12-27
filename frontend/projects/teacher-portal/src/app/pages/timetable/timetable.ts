import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GraphQLService } from '../../core/services/graphql.service';
import { TEACHER_TIMETABLE_QUERY } from '../../graphql/teacher-portal.gql';

interface TimetableItem {
  id: string;
  gradeLevel: string;
  section: string;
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
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Teaching Timetable</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Your weekly lecture schedule across assigned classes and classrooms.</p>
      </div>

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

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading teaching timetable...
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (slot of daySlots(); track slot.id) {
            <div class="app-card p-4 border-l-4" [class]="slot.isBreak ? 'border-l-amber-500' : 'border-l-blue-600'">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                  {{ slot.isBreak ? 'Break' : 'Period ' + slot.periodNumber }}
                </span>
                <span class="text-xs font-semibold text-slate-500">{{ slot.startTime }} - {{ slot.endTime }}</span>
              </div>
              <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ slot.subjectName }}</h3>
              <p class="text-xs text-blue-600 dark:text-sky-400 font-semibold mt-0.5">
                {{ slot.gradeLevel }} • Section {{ slot.section }}
              </p>
              <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span><i class="ri-user-voice-line mr-1"></i>{{ slot.teacherName || 'Faculty' }}</span>
                <span><i class="ri-door-open-line mr-1"></i>{{ slot.roomNumber || 'Room TBD' }}</span>
              </div>
            </div>
          } @empty {
            <div class="md:col-span-3 app-card p-10 text-center text-slate-400">
              No periods assigned on {{ dayLabel(selectedDay()) }}.
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class TimetablePage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly weekdays = WEEKDAYS;
  readonly isLoading = signal<boolean>(true);
  readonly selectedDay = signal<string>('MON');
  readonly slots = signal<TimetableItem[]>([]);

  readonly daySlots = computed(() =>
    this.slots()
      .filter((s) => s.dayOfWeek === this.selectedDay())
      .sort((a, b) => a.periodNumber - b.periodNumber)
  );

  ngOnInit(): void {
    const jsDay = new Date().getDay();
    if (jsDay >= 1 && jsDay <= 6) {
      this.selectedDay.set(WEEKDAYS[jsDay - 1] || 'MON');
    }
    this.graphql.query<{ teacherTimetable: TimetableItem[] }>(TEACHER_TIMETABLE_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.slots.set(res.teacherTimetable || []);
      },
      error: () => this.isLoading.set(false),
    });
  }

  dayLabel(code: string): string {
    return DAY_LABELS[code] || code;
  }
}
