import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  CalendarEvent,
  CalendarEventInput,
  CalendarEventTypeEnum,
  CalendarAudienceEnum,
  CalendarStatusEnum,
  AcademicSession,
  Campus,
  ClassLevel,
  Section,
} from '../../../core/interfaces';
import {
  GET_CALENDAR_EVENTS_QUERY,
  GET_ACADEMIC_SESSIONS_QUERY,
  GET_CAMPUSES_QUERY,
  GET_CLASS_LEVELS_QUERY,
  GET_SECTIONS_QUERY,
  SAVE_CALENDAR_EVENT_MUTATION,
  DELETE_CALENDAR_EVENT_MUTATION,
  TOGGLE_PUBLISH_CALENDAR_EVENT_MUTATION,
} from '../../../graphql';

interface CalendarCell {
  date: Date;
  dateStr: string; // YYYY-MM-DD
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  events: CalendarEvent[];
}

@Component({
  selector: 'app-academic-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './academic-calendar.html',
})
export class AcademicCalendarPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly events = signal<CalendarEvent[]>([]);
  readonly academicSessions = signal<AcademicSession[]>([]);
  readonly campuses = signal<Campus[]>([]);
  readonly classLevels = signal<ClassLevel[]>([]);
  readonly sections = signal<Section[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // View state
  readonly activeView = signal<'MONTH' | 'AGENDA'>('MONTH');
  readonly currentDate = signal<Date>(new Date(2026, 10, 9)); // Default to Nov 2026 to match screenshot
  readonly selectedDate = signal<Date>(new Date(2026, 10, 9)); // Selected day
  readonly isFullView = signal<boolean>(false);
  readonly showLeftPanel = signal<boolean>(true);
  readonly showRightPanel = signal<boolean>(true);

  // Filter signals
  readonly searchQuery = signal<string>('');
  readonly filterType = signal<string>('ALL');
  readonly filterAudience = signal<string>('ALL');
  readonly filterStatus = signal<string>('ALL');
  readonly filterClass = signal<string>('ALL');
  readonly filterSection = signal<string>('ALL');
  readonly filterCampus = signal<string>('ALL');
  readonly filterSession = signal<string>('ALL');
  readonly publishedOnly = signal<boolean>(false);
  readonly showMoreFilters = signal<boolean>(false);

  // Checkbox Event Types in Left Panel
  readonly selectedTypes = signal<{ [key: string]: boolean }>({
    HOLIDAY: true,
    ACTIVITY: true,
    EXAM: true,
    PTM: true,
    MEETING: true,
    EVENT: true,
    SPORTS: true,
    CULTURAL: true,
    WORKSHOP: true,
    OTHER: true,
  });

  // Drawer / Modals state
  readonly isDrawerOpen = signal<boolean>(false);
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isDeleteConfirmOpen = signal<boolean>(false);
  readonly editingEvent = signal<CalendarEvent | null>(null);
  readonly deletingEventId = signal<string | null>(null);

  // Form Signals (matching Screenshot 2)
  readonly formTitle = signal<string>('');
  readonly formDescription = signal<string>('');
  readonly formEventType = signal<string>('EVENT');
  readonly formStartDate = signal<string>('2026-11-09');
  readonly formEndDate = signal<string>('2026-11-09');
  readonly formIsAllDay = signal<boolean>(true);
  readonly formStartTime = signal<string>('09:00 AM');
  readonly formEndTime = signal<string>('12:00 PM');
  readonly formAudience = signal<string>('ALL_SCHOOL');
  readonly formStatus = signal<string>('DRAFT');
  readonly formCampusId = signal<string>('');
  readonly formSessionId = signal<string>('');
  readonly formClassId = signal<string>('');
  readonly formSectionId = signal<string>('');
  readonly formLocation = signal<string>('');

  // Month navigation labels
  readonly currentMonthYearLabel = computed(() => {
    const d = this.currentDate();
    return d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  });

  readonly selectedDayFullLabel = computed(() => {
    const d = this.selectedDate();
    const dayName = d.toLocaleString('en-US', { weekday: 'long' });
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dayName}, ${dd}/${mm}/${yyyy}`;
  });

  // Computed filtered events
  readonly filteredEvents = computed(() => {
    let list = this.events();
    const q = this.searchQuery().trim().toLowerCase();
    const typeF = this.filterType();
    const audF = this.filterAudience();
    const statF = this.filterStatus();
    const classF = this.filterClass();
    const secF = this.filterSection();
    const campF = this.filterCampus();
    const sessF = this.filterSession();
    const pubOnly = this.publishedOnly();
    const typeChecks = this.selectedTypes();

    if (q) {
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          (e.description && e.description.toLowerCase().includes(q)) ||
          (e.location && e.location.toLowerCase().includes(q))
      );
    }

    if (typeF !== 'ALL') {
      list = list.filter((e) => e.eventType.toUpperCase() === typeF.toUpperCase());
    } else {
      // Apply left panel type checklist
      list = list.filter((e) => typeChecks[e.eventType.toUpperCase()] ?? true);
    }

    if (audF !== 'ALL') {
      list = list.filter((e) => e.audience.toUpperCase() === audF.toUpperCase());
    }

    if (statF !== 'ALL') {
      list = list.filter((e) => e.status.toUpperCase() === statF.toUpperCase());
    }

    if (classF !== 'ALL') {
      list = list.filter((e) => e.classLevel?.id === classF);
    }

    if (secF !== 'ALL') {
      list = list.filter((e) => e.section?.id === secF);
    }

    if (campF !== 'ALL') {
      list = list.filter((e) => e.campus?.id === campF);
    }

    if (sessF !== 'ALL') {
      list = list.filter((e) => e.academicSession?.id === sessF);
    }

    if (pubOnly) {
      list = list.filter((e) => e.status === 'PUBLISHED');
    }

    return list;
  });

  // KPI Stat cards (matching Screenshot 1)
  readonly totalEventsThisMonth = computed(() => {
    const d = this.currentDate();
    const y = d.getFullYear();
    const m = d.getMonth();
    return this.events().filter((e) => {
      const eDate = new Date(e.startDate);
      return eDate.getFullYear() === y && eDate.getMonth() === m && !e.isArchived;
    }).length;
  });

  readonly publishedCount = computed(() => {
    const list = this.events().filter((e) => !e.isArchived);
    return list.filter((e) => e.status === 'PUBLISHED').length;
  });

  readonly publishedPercentage = computed(() => {
    const list = this.events().filter((e) => !e.isArchived);
    if (!list.length) return 0;
    const pub = list.filter((e) => e.status === 'PUBLISHED').length;
    return Math.round((pub / list.length) * 100);
  });

  readonly draftCount = computed(() => {
    return this.events().filter((e) => e.status === 'DRAFT' && !e.isArchived).length;
  });

  readonly thisWeekLabel = computed(() => {
    const d = this.currentDate();
    const curr = new Date(d);
    // Find Monday of this week
    const first = curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1);
    const mon = new Date(curr.setDate(first));
    const sun = new Date(curr.setDate(first + 6));
    const monStr = `${mon.getDate()} ${mon.toLocaleString('en-US', { month: 'short' })}`;
    const sunStr = `${sun.getDate()} ${sun.toLocaleString('en-US', { month: 'short' })}`;
    return `${monStr} - ${sunStr}`;
  });

  readonly thisWeekEventsCount = computed(() => {
    const d = this.currentDate();
    const curr = new Date(d);
    const first = curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1);
    const mon = new Date(new Date(curr).setDate(first));
    const sun = new Date(new Date(curr).setDate(first + 6));
    mon.setHours(0, 0, 0, 0);
    sun.setHours(23, 59, 59, 999);

    return this.events().filter((e) => {
      const eDate = new Date(e.startDate);
      return eDate >= mon && eDate <= sun && !e.isArchived;
    }).length;
  });

  readonly upcomingEventsCount = computed(() => {
    const now = new Date(this.currentDate());
    now.setHours(0, 0, 0, 0);
    const next7 = new Date(now);
    next7.setDate(now.getDate() + 7);
    next7.setHours(23, 59, 59, 999);

    return this.events().filter((e) => {
      const eDate = new Date(e.startDate);
      return eDate >= now && eDate <= next7 && !e.isArchived;
    }).length;
  });

  // Upcoming events list for right panel
  readonly upcomingEventsList = computed(() => {
    const now = new Date(this.currentDate());
    now.setHours(0, 0, 0, 0);
    const next14 = new Date(now);
    next14.setDate(now.getDate() + 14);
    next14.setHours(23, 59, 59, 999);

    return this.filteredEvents()
      .filter((e) => {
        const eDate = new Date(e.startDate);
        return eDate >= now && eDate <= next14 && !e.isArchived;
      })
      .slice(0, 5);
  });

  // Selected Day events for right panel
  readonly selectedDayEvents = computed(() => {
    const sel = this.selectedDate();
    const selStr = this.formatDateToYMD(sel);
    return this.filteredEvents().filter((e) => {
      return e.startDate <= selStr && e.endDate >= selStr && !e.isArchived;
    });
  });

  // Month Calendar Cells Grid
  readonly monthGrid = computed<CalendarCell[]>(() => {
    const current = this.currentDate();
    const year = current.getFullYear();
    const month = current.getMonth();
    const selectedStr = this.formatDateToYMD(this.selectedDate());
    const todayStr = this.formatDateToYMD(new Date());

    // First day of month
    const firstDay = new Date(year, month, 1);
    // Last day of month
    const lastDay = new Date(year, month + 1, 0);

    // Days to show from previous month (assuming Monday start)
    // Sunday is 0, Monday is 1, ..., Saturday is 6
    let dayOfWeek = firstDay.getDay(); // 0-6
    const prevDaysCount = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    const cells: CalendarCell[] = [];

    // Previous month cells
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = prevDaysCount - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDay - i);
      const dStr = this.formatDateToYMD(d);
      cells.push({
        date: d,
        dateStr: dStr,
        dayNumber: d.getDate(),
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedStr,
        events: this.getEventsForDate(dStr),
      });
    }

    // Current month cells
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const d = new Date(year, month, i);
      const dStr = this.formatDateToYMD(d);
      cells.push({
        date: d,
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedStr,
        events: this.getEventsForDate(dStr),
      });
    }

    // Next month cells to pad grid to complete week rows (up to 35 or 42 cells)
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      const dStr = this.formatDateToYMD(d);
      cells.push({
        date: d,
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedStr,
        events: this.getEventsForDate(dStr),
      });
    }

    return cells;
  });

  // Mini Calendar grid for left sub-panel
  readonly miniCalendarGrid = computed<CalendarCell[]>(() => {
    return this.monthGrid();
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadCalendarEvents();
        this.loadAcademicSessions();
        this.loadCampuses();
        this.loadClassLevels();
        this.loadSections();
      }
    });
  }

  ngOnInit() {
    this.loadCalendarEvents();
    this.loadAcademicSessions();
    this.loadCampuses();
    this.loadClassLevels();
    this.loadSections();
  }

  // Loaders
  loadCalendarEvents() {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ calendarEvents: CalendarEvent[] }>(GET_CALENDAR_EVENTS_QUERY, {
        organizationId: orgId || null,
        includeArchived: true,
      })
      .subscribe({
        next: (res) => {
          this.events.set(res?.calendarEvents || []);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load calendar events:', err);
          this.showError('Unable to load calendar events.');
          this.isLoading.set(false);
        },
      });
  }

  loadAcademicSessions() {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ academicSessions: AcademicSession[] }>(GET_ACADEMIC_SESSIONS_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => this.academicSessions.set(res?.academicSessions || []),
        error: (err) => console.warn('Could not load sessions:', err),
      });
  }

  loadCampuses() {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ campuses: Campus[] }>(GET_CAMPUSES_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => this.campuses.set(res?.campuses || []),
        error: (err) => console.warn('Could not load campuses:', err),
      });
  }

  loadClassLevels() {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ classLevels: ClassLevel[] }>(GET_CLASS_LEVELS_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => this.classLevels.set(res?.classLevels || []),
        error: (err) => console.warn('Could not load classes:', err),
      });
  }

  loadSections() {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ sections: Section[] }>(GET_SECTIONS_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => this.sections.set(res?.sections || []),
        error: (err) => console.warn('Could not load sections:', err),
      });
  }

  // Navigation
  prevMonth() {
    const d = new Date(this.currentDate());
    d.setMonth(d.getMonth() - 1);
    this.currentDate.set(d);
  }

  nextMonth() {
    const d = new Date(this.currentDate());
    d.setMonth(d.getMonth() + 1);
    this.currentDate.set(d);
  }

  goToToday() {
    const today = new Date();
    this.currentDate.set(today);
    this.selectedDate.set(today);
  }

  selectDate(d: Date) {
    this.selectedDate.set(d);
    // If selected date is in a different month, jump month
    if (
      d.getMonth() !== this.currentDate().getMonth() ||
      d.getFullYear() !== this.currentDate().getFullYear()
    ) {
      this.currentDate.set(new Date(d));
    }
  }

  toggleFullView() {
    const next = !this.isFullView();
    this.isFullView.set(next);
    if (next) {
      this.showLeftPanel.set(false);
      this.showRightPanel.set(false);
    } else {
      this.showLeftPanel.set(true);
      this.showRightPanel.set(true);
    }
  }

  toggleLeftPanel() {
    this.showLeftPanel.update((v) => !v);
  }

  toggleRightPanel() {
    this.showRightPanel.update((v) => !v);
  }

  // Type checklist toggle
  toggleEventTypeCheck(typeKey: string) {
    const current = { ...this.selectedTypes() };
    current[typeKey] = !current[typeKey];
    this.selectedTypes.set(current);
  }

  selectAllEventTypes() {
    const updated: { [key: string]: boolean } = {};
    Object.keys(this.selectedTypes()).forEach((k) => (updated[k] = true));
    this.selectedTypes.set(updated);
  }

  clearAllFilters() {
    this.searchQuery.set('');
    this.filterType.set('ALL');
    this.filterAudience.set('ALL');
    this.filterStatus.set('ALL');
    this.filterClass.set('ALL');
    this.filterSection.set('ALL');
    this.filterCampus.set('ALL');
    this.filterSession.set('ALL');
    this.publishedOnly.set(false);
    this.selectAllEventTypes();
  }

  // Helpers
  private formatDateToYMD(d: Date): string {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  getEventsForDate(dateStr: string): CalendarEvent[] {
    return this.filteredEvents().filter((e) => {
      return e.startDate <= dateStr && e.endDate >= dateStr && !e.isArchived;
    });
  }

  // Modal / Drawer operations
  openAddModal(presetDate?: string) {
    this.editingEvent.set(null);
    this.formTitle.set('');
    this.formDescription.set('');
    this.formEventType.set('EVENT');
    const targetDate = presetDate || this.formatDateToYMD(this.selectedDate());
    this.formStartDate.set(targetDate);
    this.formEndDate.set(targetDate);
    this.formIsAllDay.set(true);
    this.formStartTime.set('09:00 AM');
    this.formEndTime.set('12:00 PM');
    this.formAudience.set('ALL_SCHOOL');
    this.formStatus.set('DRAFT');
    this.formLocation.set('');

    const defaultCampus = this.campuses()[0]?.id || '';
    const defaultSession = this.academicSessions()[0]?.id || '';
    this.formCampusId.set(defaultCampus);
    this.formSessionId.set(defaultSession);
    this.formClassId.set('');
    this.formSectionId.set('');

    this.isDrawerOpen.set(true);
  }

  openEditModal(ev: CalendarEvent) {
    this.editingEvent.set(ev);
    this.formTitle.set(ev.title);
    this.formDescription.set(ev.description || '');
    this.formEventType.set(ev.eventType);
    this.formStartDate.set(ev.startDate);
    this.formEndDate.set(ev.endDate);
    this.formIsAllDay.set(ev.isAllDay);
    this.formStartTime.set(ev.startTimeStr || '09:00 AM');
    this.formEndTime.set(ev.endTimeStr || '12:00 PM');
    this.formAudience.set(ev.audience);
    this.formStatus.set(ev.status);
    this.formLocation.set(ev.location || '');
    this.formCampusId.set(ev.campus?.id || '');
    this.formSessionId.set(ev.academicSession?.id || '');
    this.formClassId.set(ev.classLevel?.id || '');
    this.formSectionId.set(ev.section?.id || '');

    this.isDrawerOpen.set(true);
  }

  closeDrawer() {
    this.isDrawerOpen.set(false);
    this.editingEvent.set(null);
  }

  saveEvent() {
    const title = this.formTitle().trim();
    const startDate = this.formStartDate().trim();
    const endDate = this.formEndDate().trim() || startDate;

    if (!title) {
      this.showError('Title is required.');
      return;
    }
    if (!startDate) {
      this.showError('Start date is required.');
      return;
    }

    this.isSaving.set(true);
    const orgId = this.currentOrg()?.id;

    const input: CalendarEventInput = {
      id: this.editingEvent()?.id || null,
      title: title,
      description: this.formDescription().trim() || null,
      eventType: this.formEventType(),
      startDate: startDate,
      endDate: endDate,
      isAllDay: this.formIsAllDay(),
      startTime: this.formIsAllDay() ? null : this.formStartTime().trim() || null,
      endTime: this.formIsAllDay() ? null : this.formEndTime().trim() || null,
      audience: this.formAudience(),
      status: this.formStatus(),
      location: this.formLocation().trim() || null,
      academicSessionId: this.formSessionId() || null,
      campusId: this.formCampusId() || null,
      classLevelId: this.formClassId() || null,
      sectionId: this.formSectionId() || null,
      organizationId: orgId ? String(orgId) : null,
    };

    this.graphql.mutate<{ saveCalendarEvent: CalendarEvent }>(SAVE_CALENDAR_EVENT_MUTATION, { input }).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        if (res?.saveCalendarEvent) {
          this.showToast(
            this.editingEvent()
              ? `Event '${title}' updated successfully.`
              : `Event '${title}' added successfully.`
          );
          this.closeDrawer();
          this.loadCalendarEvents();
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        console.error('Failed to save calendar event:', err);
        this.showError(err.message || 'Failed to save calendar event.');
      },
    });
  }

  promptDelete(id?: string) {
    const targetId = id || this.editingEvent()?.id;
    if (targetId) {
      this.deletingEventId.set(targetId);
      this.isDeleteConfirmOpen.set(true);
    }
  }

  closeDeleteModal() {
    this.isDeleteConfirmOpen.set(false);
    this.deletingEventId.set(null);
  }

  confirmDelete() {
    const id = this.deletingEventId();
    if (!id) return;

    this.graphql.mutate<{ deleteCalendarEvent: boolean }>(DELETE_CALENDAR_EVENT_MUTATION, { id }).subscribe({
      next: (res) => {
        if (res?.deleteCalendarEvent) {
          this.showToast('Event deleted successfully.');
          this.closeDeleteModal();
          this.closeDrawer();
          this.loadCalendarEvents();
        }
      },
      error: (err) => {
        console.error('Failed to delete event:', err);
        this.showError('Could not delete calendar event.');
      },
    });
  }

  togglePublish(ev: CalendarEvent, event: MouseEvent) {
    event.stopPropagation();
    this.graphql.mutate<{ togglePublishCalendarEvent: CalendarEvent }>(TOGGLE_PUBLISH_CALENDAR_EVENT_MUTATION, { id: ev.id }).subscribe({
      next: (res) => {
        if (res?.togglePublishCalendarEvent) {
          const newStatus = res.togglePublishCalendarEvent.status;
          this.showToast(
            newStatus === 'PUBLISHED'
              ? `Event '${ev.title}' published.`
              : `Event '${ev.title}' converted to Draft.`
          );
          this.loadCalendarEvents();
        }
      },
      error: (err) => {
        console.error('Failed to toggle publish:', err);
        this.showError('Could not update event status.');
      },
    });
  }

  printCalendar() {
    window.print();
  }

  // Badge Styling helpers
  getEventTypeBadgeClass(type: string): string {
    switch (type?.toUpperCase()) {
      case 'HOLIDAY':
        return 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800';
      case 'ACTIVITY':
        return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'EXAM':
        return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'PTM':
        return 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'MEETING':
        return 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800';
      case 'SPORTS':
        return 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  }

  getEventTypeDotColor(type: string): string {
    switch (type?.toUpperCase()) {
      case 'HOLIDAY':
        return 'bg-cyan-500';
      case 'ACTIVITY':
        return 'bg-emerald-500';
      case 'EXAM':
        return 'bg-amber-500';
      case 'PTM':
        return 'bg-blue-600';
      case 'MEETING':
        return 'bg-purple-600';
      case 'SPORTS':
        return 'bg-teal-500';
      default:
        return 'bg-slate-500';
    }
  }

  getStatusBadgeClass(status: string): string {
    return status === 'PUBLISHED'
      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  }

  // Toasts
  showToast(msg: string) {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3500);
  }

  showError(msg: string) {
    this.errorMessage.set(msg);
    setTimeout(() => this.errorMessage.set(''), 4500);
  }
}
