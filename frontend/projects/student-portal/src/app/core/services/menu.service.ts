import { Injectable, signal, computed, inject, Injector } from '@angular/core';
import { GraphQLService } from './graphql.service';
import { PermissionService } from './permission.service';
import { MY_STUDENT_MENUS_QUERY } from '../../graphql/student-portal.gql';

export interface StudentMenuItem {
  id: number | string;
  label: string;
  icon: string;
  link?: string;
  permission?: string;
  expanded?: boolean;
  badgeText?: string | null;
  subItems?: StudentMenuItem[];
}

export const DEFAULT_STUDENT_MENUS: StudentMenuItem[] = [
  { id: 'sp-dash', label: 'Student Dashboard', icon: 'ri-dashboard-3-line', link: '/dashboard', permission: 'student_portal.dashboard.view' },
  { id: 'sp-profile', label: 'My Profile & ID Card', icon: 'ri-id-card-line', link: '/profile', permission: 'student_portal.profile.view' },
  {
    id: 'sp-acad',
    label: 'Academics',
    icon: 'ri-book-open-line',
    link: '/timetable',
    permission: 'student_portal.academics.view',
    expanded: true,
    subItems: [
      { id: 'sp-tt', label: 'Class Timetable', icon: 'ri-calendar-2-line', link: '/timetable', permission: 'student_portal.timetable.view' },
      { id: 'sp-bell', label: 'Bell Schedule', icon: 'ri-time-line', link: '/bell-schedule', permission: 'student_portal.bell_schedule.view' },
      { id: 'sp-hw', label: 'Homework & Tasks', icon: 'ri-task-line', link: '/homework', permission: 'student_portal.homework.view' },
      { id: 'sp-syl', label: 'Syllabus & Books', icon: 'ri-book-read-line', link: '/syllabus', permission: 'student_portal.syllabus.view' },
      { id: 'sp-mat', label: 'Study Materials & Notes', icon: 'ri-folder-download-line', link: '/study-materials', permission: 'student_portal.study_materials.view' },
    ],
  },
  {
    id: 'sp-att-grp',
    label: 'Attendance & Leave',
    icon: 'ri-calendar-check-line',
    link: '/attendance',
    permission: 'student_portal.attendance_group.view',
    expanded: true,
    subItems: [
      { id: 'sp-att', label: 'My Attendance', icon: 'ri-calendar-event-line', link: '/attendance', permission: 'student_portal.attendance.view' },
      { id: 'sp-leave', label: 'Apply Leave', icon: 'ri-calendar-close-line', link: '/leave', permission: 'student_portal.leave.view' },
    ],
  },
  {
    id: 'sp-exams-grp',
    label: 'Examinations & Marks',
    icon: 'ri-award-line',
    link: '/exams',
    permission: 'student_portal.exams_group.view',
    expanded: true,
    subItems: [
      { id: 'sp-exams', label: 'Exam Datesheet', icon: 'ri-file-list-2-line', link: '/exams', permission: 'student_portal.exams.view' },
      { id: 'sp-rc', label: 'Report Card & Marks', icon: 'ri-bar-chart-grouped-line', link: '/report-card', permission: 'student_portal.report_card.view' },
    ],
  },
  { id: 'sp-fees', label: 'Fees & Receipts', icon: 'ri-bank-card-line', link: '/fees', permission: 'student_portal.fees.view' },
  { id: 'sp-docs', label: 'Admit Card & Certificates', icon: 'ri-file-paper-2-line', link: '/documents', permission: 'student_portal.documents.view' },
  {
    id: 'sp-srv-grp',
    label: 'Campus Services',
    icon: 'ri-service-line',
    link: '/services',
    permission: 'student_portal.services_group.view',
    expanded: true,
    subItems: [
      { id: 'sp-trans', label: 'Transport Route', icon: 'ri-bus-line', link: '/transport', permission: 'student_portal.transport.view' },
      { id: 'sp-lib', label: 'Library Books', icon: 'ri-book-2-line', link: '/library', permission: 'student_portal.library.view' },
      { id: 'sp-hostel', label: 'Hostel Details', icon: 'ri-hotel-line', link: '/hostel', permission: 'student_portal.hostel.view' },
    ],
  },
  {
    id: 'sp-not-grp',
    label: 'Notices & Calendar',
    icon: 'ri-megaphone-line',
    link: '/notices',
    permission: 'student_portal.notices_group.view',
    expanded: true,
    subItems: [
      { id: 'sp-notices', label: 'Notice Board', icon: 'ri-notification-3-line', link: '/notices', permission: 'student_portal.notices.view' },
      { id: 'sp-cal', label: 'Academic Calendar', icon: 'ri-calendar-todo-line', link: '/calendar', permission: 'student_portal.calendar.view' },
      { id: 'sp-hol', label: 'Holidays List', icon: 'ri-star-line', link: '/holidays', permission: 'student_portal.holidays.view' },
      { id: 'sp-msg', label: 'Ask Doubt & Mentorship', icon: 'ri-chat-3-line', link: '/messages', permission: 'student_portal.messages.view' },
    ],
  },
];

@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly graphql = inject(GraphQLService);
  private readonly permService = inject(PermissionService);

  readonly isSidebarCollapsed = signal<boolean>(false);
  readonly activeSearchQuery = signal<string>('');
  readonly isLoading = signal<boolean>(false);
  readonly rawMenus = signal<StudentMenuItem[]>(DEFAULT_STUDENT_MENUS);
  private readonly expandedMenuIds = signal<Set<string | number>>(new Set());

  readonly filteredMenu = computed<StudentMenuItem[]>(() => {
    const q = this.activeSearchQuery().toLowerCase().trim();
    const expanded = this.expandedMenuIds();
    return this.rawMenus()
      .map((item) => {
        const isExpanded = expanded.has(item.id) || expanded.has(String(item.id)) || !!item.expanded;
        if (item.subItems?.length) {
          const subs = item.subItems.filter((sub) => {
            if (sub.permission && !this.permService.canView(sub.permission)) return false;
            if (!q) return true;
            return sub.label.toLowerCase().includes(q) || item.label.toLowerCase().includes(q);
          });
          if (!subs.length) return null;
          return { ...item, expanded: isExpanded, subItems: subs };
        }
        if (item.permission && !this.permService.canView(item.permission)) return null;
        if (q && !item.label.toLowerCase().includes(q)) return null;
        return { ...item, expanded: isExpanded };
      })
      .filter(Boolean) as StudentMenuItem[];
  });

  constructor() {
    this.loadPersistedMenus();
  }

  toggleSubmenu(item: StudentMenuItem): void {
    this.expandedMenuIds.update((set) => {
      const next = new Set(set);
      if (next.has(item.id) || next.has(String(item.id))) {
        next.delete(item.id);
        next.delete(String(item.id));
      } else {
        next.add(item.id);
        next.add(String(item.id));
      }
      return next;
    });
  }

  setMenus(backendMenus: any[], fromBackend = false): void {
    if (!fromBackend && !backendMenus?.length) return;
    const normalized = (backendMenus || []).map((m) => this.normalize(m));
    this.rawMenus.set(normalized);
    const expanded = new Set<string | number>();
    for (const item of normalized) {
      if (item.subItems?.length) {
        expanded.add(item.id);
        expanded.add(String(item.id));
      }
    }
    this.expandedMenuIds.set(expanded);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('sp_menus_tree', JSON.stringify(normalized));
    }
  }

  private normalize(raw: any): StudentMenuItem {
    const subs = (raw.subItems || raw.children || []).map((s: any) => this.normalize(s));
    return {
      id: raw.id,
      label: raw.label || raw.title || 'Untitled',
      icon: raw.icon || 'ri-circle-line',
      link: raw.link || raw.route || '/dashboard',
      permission: raw.permission || raw.permissionCode || undefined,
      badgeText: raw.badgeText,
      expanded: subs.length > 0,
      subItems: subs.length > 0 ? subs : undefined,
    };
  }

  loadPersistedMenus(): void {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('sp_menus_tree');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          this.setMenus(parsed);
          return;
        }
      } catch {}
    }
    this.setMenus(DEFAULT_STUDENT_MENUS);
  }

  fetchStudentMenusFromBackend(): void {
    if (typeof localStorage === 'undefined' || !localStorage.getItem('sp_token')) return;
    this.isLoading.set(true);
    this.graphql.query<{ myMenus: any[]; myPermissions?: any[] }>(MY_STUDENT_MENUS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (Array.isArray(res?.myPermissions)) {
          this.permService.setPermissions(res.myPermissions);
        }
        if (Array.isArray(res?.myMenus)) {
          this.setMenus(res.myMenus, true);
        }
      },
      error: () => this.isLoading.set(false),
    });
  }

  clearMenus(): void {
    this.rawMenus.set(DEFAULT_STUDENT_MENUS);
    if (typeof localStorage !== 'undefined') localStorage.removeItem('sp_menus_tree');
  }

  toggleSidebar(): void { this.isSidebarCollapsed.update((v) => !v); }
  setSearchQuery(q: string): void { this.activeSearchQuery.set(q); }
}
