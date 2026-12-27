import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { AuthService } from '../../core/services/auth.service';
import { PermissionService } from '../../core/services/permission.service';
import { TEACHER_NOTICES_CALENDAR_QUERY, CREATE_TEACHER_NOTICE_MUTATION } from '../../graphql/teacher-portal.gql';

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
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {{ activeTab() === 'notices' ? 'Notice Board & Circulars' : activeTab() === 'calendar' ? 'Academic Calendar' : 'Holidays List' }}
          </h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Broadcast notices to students and view academic schedules.</p>
        </div>

        <div class="flex items-center gap-3">
          <div class="app-tab-container">
            <button type="button" (click)="activeTab.set('notices')" [class]="activeTab() === 'notices' ? 'app-tab-btn active' : 'app-tab-btn'">Notices</button>
            <button type="button" (click)="activeTab.set('calendar')" [class]="activeTab() === 'calendar' ? 'app-tab-btn active' : 'app-tab-btn'">Calendar</button>
            <button type="button" (click)="activeTab.set('holidays')" [class]="activeTab() === 'holidays' ? 'app-tab-btn active' : 'app-tab-btn'">Holidays</button>
          </div>
          @if (activeTab() === 'notices' && permService.canCreate('teacher_portal.notices.view')) {
            <button type="button" (click)="showModal.set(true)" class="app-btn-primary">
              <i class="ri-add-line"></i><span>Post Circular</span>
            </button>
          }
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-12 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i> Loading updates...
        </div>
      } @else if (activeTab() === 'notices') {
        <div class="space-y-4">
          @for (n of notices(); track n.id) {
            <div class="app-card p-5 border-l-4" [class]="n.isPinned ? 'border-l-blue-600' : 'border-l-slate-300 dark:border-l-slate-700'">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">{{ n.category }}</span>
                  <span class="text-xs text-slate-400">Audience: {{ n.targetAudience }}</span>
                </div>
                <span class="text-xs text-slate-400">{{ n.publishedAt | date:'mediumDate' }} • {{ n.publishedBy }}</span>
              </div>
              <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ n.title }}</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300 mt-1.5">{{ n.content }}</p>
            </div>
          } @empty {
            <div class="app-card p-10 text-center text-slate-400">No circulars published yet.</div>
          }
        </div>
      } @else if (activeTab() === 'calendar') {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (ev of events(); track ev.id) {
            <div class="app-card p-5">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">{{ ev.eventType }}</span>
                <span class="text-xs font-semibold text-slate-500">{{ ev.startDate | date:'mediumDate' }}</span>
              </div>
              <h3 class="text-base font-bold">{{ ev.title }}</h3>
              <p class="text-xs text-slate-500 mt-1">{{ ev.description || 'Campus event.' }}</p>
            </div>
          } @empty {
            <div class="md:col-span-2 app-card p-10 text-center text-slate-400">No calendar events found.</div>
          }
        </div>
      } @else {
        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead><tr><th>Holiday</th><th>Date</th><th>Day</th><th>Scope</th><th>Remarks</th></tr></thead>
              <tbody>
                @for (h of holidays(); track h.id) {
                  <tr>
                    <td class="font-semibold">{{ h.name }}</td>
                    <td>{{ h.date | date:'mediumDate' }}</td>
                    <td>{{ h.dayOfWeek || '—' }}</td>
                    <td><span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{{ h.scope || 'All Campus' }}</span></td>
                    <td class="text-slate-500">{{ h.description || 'School closed' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="text-center py-8 text-slate-400">No holidays configured.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      @if (showModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Publish Campus Notice</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="postNotice()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold mb-1">Notice Title *</label>
                <input type="text" [(ngModel)]="newTitle" name="newTitle" required class="app-input" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold mb-1">Category</label>
                  <select [(ngModel)]="newCategory" name="newCategory" class="app-input">
                    <option value="GENERAL">General</option>
                    <option value="ACADEMIC">Academic</option>
                    <option value="EXAM">Examination</option>
                    <option value="EVENT">Event</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Audience</label>
                  <select [(ngModel)]="newAudience" name="newAudience" class="app-input">
                    <option value="STUDENTS">Students</option>
                    <option value="PARENTS">Parents</option>
                    <option value="ALL">All Campus</option>
                  </select>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Message Content *</label>
                <textarea [(ngModel)]="newContent" name="newContent" required rows="3" class="app-input"></textarea>
              </div>
              <label class="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" [(ngModel)]="newPinned" name="newPinned" /> Pin on Dashboard
              </label>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="!newTitle.trim() || !newContent.trim()" class="app-btn-primary">Publish</button>
              </div>
            </form>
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
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly activeTab = signal<'notices' | 'calendar' | 'holidays'>('notices');
  readonly notices = signal<NoticeItem[]>([]);
  readonly events = signal<CalendarEventItem[]>([]);
  readonly holidays = signal<HolidayItem[]>([]);
  readonly showModal = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  newTitle = '';
  newCategory = 'ACADEMIC';
  newAudience = 'STUDENTS';
  newContent = '';
  newPinned = false;

  ngOnInit(): void {
    const mode = this.route.snapshot.data['mode'];
    if (mode === 'calendar' || mode === 'holidays') this.activeTab.set(mode);
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    const orgId = this.authService.currentOrganization()?.id || null;
    this.graphql
      .query<{ campusNotices: NoticeItem[]; calendarEvents: CalendarEventItem[]; holidays: HolidayItem[] }>(
        TEACHER_NOTICES_CALENDAR_QUERY,
        { organizationId: orgId }
      )
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.notices.set(res.campusNotices || []);
          this.events.set(res.calendarEvents || []);
          this.holidays.set(res.holidays || []);
        },
        error: () => this.isLoading.set(false),
      });
  }

  postNotice(): void {
    if (!this.newTitle.trim() || !this.newContent.trim()) return;
    this.graphql
      .mutate(CREATE_TEACHER_NOTICE_MUTATION, {
        title: this.newTitle.trim(),
        content: this.newContent.trim(),
        category: this.newCategory,
        targetAudience: this.newAudience,
        isPinned: this.newPinned,
      })
      .subscribe({
        next: () => {
          this.showModal.set(false);
          this.newTitle = '';
          this.newContent = '';
          this.feedbackMsg.set('Circular published to campus notice board.');
          this.loadData();
        },
      });
  }
}
