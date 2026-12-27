import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { AuthService } from '../../core/services/auth.service';
import { CAMPUS_NOTICES_QUERY, STUDENT_CALENDAR_AND_HOLIDAYS_QUERY } from '../../graphql/student-portal.gql';
import { downloadCsvFile } from '../../core/utils/document-generator';

interface NoticeItem {
  id: string;
  title: string;
  content: string;
  category: string;
  targetAudience: string;
  publishedBy: string;
  isPinned: boolean;
  publishedAt: string;
}

interface CalendarEventItem {
  id: string;
  title: string;
  eventType: string;
  startDate: string;
  endDate: string;
  location: string;
  description: string;
  status: string;
}

interface HolidayItem {
  id: string;
  name: string;
  date: string;
  dayOfWeek: string;
  scope: string;
  description: string;
  isOptional: boolean;
}

@Component({
  selector: 'app-notices',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {{ activeTab() === 'notices' ? 'Campus Notice Board' : activeTab() === 'calendar' ? 'Academic Calendar' : 'Official Holidays List' }}
          </h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Stay updated with school circulars, examination events, and annual public holidays.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="app-tab-container">
            <button type="button" (click)="activeTab.set('notices')" [class]="activeTab() === 'notices' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-notification-3-line mr-1"></i>Notices
            </button>
            <button type="button" (click)="activeTab.set('calendar')" [class]="activeTab() === 'calendar' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-calendar-todo-line mr-1"></i>Calendar
            </button>
            <button type="button" (click)="activeTab.set('holidays')" [class]="activeTab() === 'holidays' ? 'app-tab-btn active' : 'app-tab-btn'">
              <i class="ri-star-line mr-1"></i>Holidays
            </button>
          </div>
          <button type="button" (click)="exportActiveTabCsv()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download CSV</span>
          </button>
        </div>
      </div>

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading campus updates...
        </div>
      } @else if (activeTab() === 'notices') {
        <div class="space-y-4">
          @for (n of notices(); track n.id) {
            <div class="app-card p-5 border-l-4" [class]="n.isPinned ? 'border-l-blue-600' : 'border-l-slate-300 dark:border-l-slate-700'">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    {{ n.category }}
                  </span>
                  @if (n.isPinned) {
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                      <i class="ri-pushpin-line mr-1"></i>Pinned
                    </span>
                  }
                </div>
                <span class="text-xs text-slate-400">{{ n.publishedAt | date:'mediumDate' }} • {{ n.publishedBy }}</span>
              </div>
              <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ n.title }}</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">{{ n.content }}</p>
            </div>
          } @empty {
            <div class="app-card p-10 text-center text-slate-400">No campus notices posted yet.</div>
          }
        </div>
      } @else if (activeTab() === 'calendar') {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (ev of events(); track ev.id) {
            <div class="app-card p-5">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
                  {{ ev.eventType }}
                </span>
                <span class="text-xs font-semibold text-slate-500">{{ ev.startDate | date:'mediumDate' }}</span>
              </div>
              <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ ev.title }}</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">{{ ev.description || 'Scheduled campus academic event.' }}</p>
              @if (ev.location) {
                <p class="text-xs text-slate-400 mt-2"><i class="ri-map-pin-line mr-1"></i>{{ ev.location }}</p>
              }
            </div>
          } @empty {
            <div class="md:col-span-2 app-card p-10 text-center text-slate-400">No academic calendar events scheduled.</div>
          }
        </div>
      } @else {
        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Holiday Name</th>
                  <th>Date</th>
                  <th>Day</th>
                  <th>Scope</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                @for (h of holidays(); track h.id) {
                  <tr>
                    <td class="font-semibold">{{ h.name }}</td>
                    <td>{{ h.date | date:'mediumDate' }}</td>
                    <td>{{ h.dayOfWeek || '—' }}</td>
                    <td>
                      <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                        {{ h.isOptional ? 'Optional / Restricted' : (h.scope || 'All Campus') }}
                      </span>
                    </td>
                    <td class="text-slate-500 dark:text-slate-400">{{ h.description || 'School closed' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="text-center py-8 text-slate-400">No holidays configured yet.</td>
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
export class NoticesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal<boolean>(true);
  readonly activeTab = signal<'notices' | 'calendar' | 'holidays'>('notices');
  readonly notices = signal<NoticeItem[]>([]);
  readonly events = signal<CalendarEventItem[]>([]);
  readonly holidays = signal<HolidayItem[]>([]);

  ngOnInit(): void {
    const mode = this.route.snapshot.data['mode'];
    if (mode === 'calendar' || mode === 'holidays') {
      this.activeTab.set(mode);
    }

    const orgId = this.authService.currentOrganization()?.id || null;
    let pending = 2;
    const done = () => {
      pending -= 1;
      if (pending <= 0) this.isLoading.set(false);
    };

    this.graphql.query<{ campusNotices: NoticeItem[] }>(CAMPUS_NOTICES_QUERY).subscribe({
      next: (res) => {
        this.notices.set(res.campusNotices || []);
        done();
      },
      error: done,
    });

    this.graphql
      .query<{ calendarEvents: CalendarEventItem[]; holidays: HolidayItem[] }>(STUDENT_CALENDAR_AND_HOLIDAYS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.events.set(res.calendarEvents || []);
          this.holidays.set(res.holidays || []);
          done();
        },
        error: done,
      });
  }

  exportActiveTabCsv(): void {
    const tab = this.activeTab();
    if (tab === 'notices') {
      downloadCsvFile(
        ['Title', 'Category', 'Published By', 'Published At', 'Content'],
        this.notices().map((n) => [n.title, n.category, n.publishedBy, n.publishedAt, n.content]),
        'Campus-Notices.csv'
      );
    } else if (tab === 'calendar') {
      downloadCsvFile(
        ['Event', 'Type', 'Start Date', 'End Date', 'Location', 'Status', 'Description'],
        this.events().map((e) => [e.title, e.eventType, e.startDate, e.endDate, e.location, e.status, e.description]),
        'Academic-Calendar.csv'
      );
    } else {
      downloadCsvFile(
        ['Holiday', 'Date', 'Day', 'Scope', 'Optional', 'Description'],
        this.holidays().map((h) => [h.name, h.date, h.dayOfWeek, h.scope, h.isOptional, h.description]),
        'Campus-Holidays.csv'
      );
    }
  }
}
