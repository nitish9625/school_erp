import { Injectable, signal, computed, inject } from '@angular/core';
import { GraphQLService } from './graphql.service';
import { PermissionService } from './permission.service';
import { MY_TEACHER_MENUS_QUERY } from '../../graphql/teacher-portal.gql';

export interface TeacherMenuItem {
  id: number | string;
  label: string;
  icon: string;
  link?: string;
  permission?: string;
  expanded?: boolean;
  badgeText?: string | null;
  subItems?: TeacherMenuItem[];
}

export const DEFAULT_TEACHER_MENUS: TeacherMenuItem[] = [
  { id: 'tp-dash', label: 'Teacher Dashboard', icon: 'ri-dashboard-3-line', link: '/dashboard', permission: 'teacher_portal.dashboard.view' },
  { id: 'tp-profile', label: 'My Profile & Staff ID', icon: 'ri-id-card-line', link: '/profile', permission: 'teacher_portal.profile.view' },
  {
    id: 'tp-cls-grp',
    label: 'Teaching & Classes',
    icon: 'ri-presentation-line',
    link: '/my-classes',
    permission: 'teacher_portal.classes_group.view',
    expanded: true,
    subItems: [
      { id: 'tp-cls', label: 'My Classes & Roster', icon: 'ri-group-line', link: '/my-classes', permission: 'teacher_portal.my_classes.view' },
      { id: 'tp-tt', label: 'Teaching Timetable', icon: 'ri-calendar-2-line', link: '/timetable', permission: 'teacher_portal.timetable.view' },
      { id: 'tp-hw', label: 'Homework & Grading', icon: 'ri-task-line', link: '/homework', permission: 'teacher_portal.homework.view' },
      { id: 'tp-mat', label: 'Study Materials', icon: 'ri-folder-upload-line', link: '/study-materials', permission: 'teacher_portal.study_materials.view' },
      { id: 'tp-lp', label: 'Lesson Plans & Syllabus', icon: 'ri-list-check-3', link: '/lesson-plans', permission: 'teacher_portal.lesson_plans.view' },
    ],
  },
  {
    id: 'tp-att-grp',
    label: 'Attendance & Approvals',
    icon: 'ri-calendar-check-line',
    link: '/student-attendance',
    permission: 'teacher_portal.attendance_group.view',
    expanded: true,
    subItems: [
      { id: 'tp-st-att', label: 'Student Attendance', icon: 'ri-user-follow-line', link: '/student-attendance', permission: 'teacher_portal.student_attendance.view' },
      { id: 'tp-st-lv', label: 'Student Leave Requests', icon: 'ri-survey-line', link: '/student-leaves', permission: 'teacher_portal.student_leaves.view' },
      { id: 'tp-my-att', label: 'My Staff Attendance', icon: 'ri-calendar-event-line', link: '/my-attendance', permission: 'teacher_portal.my_attendance.view' },
    ],
  },
  { id: 'tp-my-lv', label: 'Apply Faculty Leave', icon: 'ri-calendar-close-line', link: '/my-leave', permission: 'teacher_portal.my_leave.view' },
  { id: 'tp-my-pay', label: 'My Payroll & Slips', icon: 'ri-bank-card-2-line', link: '/my-payroll', permission: 'teacher_portal.my_payroll.view' },
  {
    id: 'tp-ex-grp',
    label: 'Examinations & Marks',
    icon: 'ri-award-line',
    link: '/marks-entry',
    permission: 'teacher_portal.exams_group.view',
    expanded: true,
    subItems: [
      { id: 'tp-mk', label: 'Marks Entry & Publish', icon: 'ri-edit-box-line', link: '/marks-entry', permission: 'teacher_portal.marks_entry.view' },
      { id: 'tp-res', label: 'Class Results Summary', icon: 'ri-bar-chart-grouped-line', link: '/exam-results', permission: 'teacher_portal.exam_results.view' },
    ],
  },
  {
    id: 'tp-not-grp',
    label: 'Notices & Calendar',
    icon: 'ri-megaphone-line',
    link: '/notices',
    permission: 'teacher_portal.notices_group.view',
    expanded: true,
    subItems: [
      { id: 'tp-notices', label: 'Notice Board & Circulars', icon: 'ri-notification-3-line', link: '/notices', permission: 'teacher_portal.notices.view' },
      { id: 'tp-cal', label: 'Academic Calendar', icon: 'ri-calendar-todo-line', link: '/calendar', permission: 'teacher_portal.calendar.view' },
      { id: 'tp-hol', label: 'Holidays List', icon: 'ri-star-line', link: '/holidays', permission: 'teacher_portal.holidays.view' },
      { id: 'tp-msg', label: 'Student Doubts Inbox', icon: 'ri-chat-quote-line', link: '/messages', permission: 'teacher_portal.messages.view' },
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
  readonly rawMenus = signal<TeacherMenuItem[]>(DEFAULT_TEACHER_MENUS);
  private readonly expandedMenuIds = signal<Set<string | number>>(new Set());

  readonly filteredMenu = computed<TeacherMenuItem[]>(() => {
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
      .filter(Boolean) as TeacherMenuItem[];
  });

  constructor() {
    this.loadPersistedMenus();
  }

  toggleSubmenu(item: TeacherMenuItem): void {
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
      localStorage.setItem('tp_menus_tree', JSON.stringify(normalized));
    }
  }

  private normalize(raw: any): TeacherMenuItem {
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
    const raw = localStorage.getItem('tp_menus_tree');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          this.setMenus(parsed);
          return;
        }
      } catch {}
    }
    this.setMenus(DEFAULT_TEACHER_MENUS);
  }

  fetchTeacherMenusFromBackend(): void {
    if (typeof localStorage === 'undefined' || !localStorage.getItem('tp_token')) return;
    this.isLoading.set(true);
    this.graphql.query<{ myMenus: any[]; myPermissions?: any[] }>(MY_TEACHER_MENUS_QUERY).subscribe({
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
    this.rawMenus.set(DEFAULT_TEACHER_MENUS);
    if (typeof localStorage !== 'undefined') localStorage.removeItem('tp_menus_tree');
  }

  toggleSidebar(): void { this.isSidebarCollapsed.update((v) => !v); }
  setSearchQuery(q: string): void { this.activeSearchQuery.set(q); }
}
