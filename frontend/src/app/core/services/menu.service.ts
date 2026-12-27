import { Injectable, signal, computed, inject, Injector } from '@angular/core';
import { MenuItem, MenuGroup } from '../interfaces';
import { GraphQLService } from './graphql.service';
import { PermissionService } from './permission.service';
import { AuthService } from './auth.service';
import { MY_MENUS_QUERY } from '../../graphql';

export const DEFAULT_MENU: MenuItem[] = [
  // 1. Dashboard
  {
    id: 'dashboard',
    label: 'Dashboard',
    title: 'Dashboard',
    icon: 'ri-dashboard-line',
    link: '/dashboard',
    permission: 'dashboard.view',
    orderIndex: 1
  },
  // 2. Gate Desk
  {
    id: 'gate-desk',
    label: 'Gate Desk',
    title: 'Gate Desk',
    icon: 'ri-shield-user-line',
    link: '/gate',
    permission: 'gate.desk.view',
    orderIndex: 2
  },
  // 3. Academics
  {
    id: 'academics',
    label: 'Academics',
    title: 'Academics',
    icon: 'ri-book-open-line',
    link: '/admissions',
    permission: 'academics.view',
    orderIndex: 3,
    subItems: [
      { id: 'acad-admissions', label: 'Admissions', title: 'Admissions', icon: 'ri-user-add-line', link: '/admissions', permission: 'academics.admissions.view' },
      { id: 'acad-students', label: 'Students', title: 'Students', icon: 'ri-team-line', link: '/students', permission: 'academics.students.view' },
      { id: 'acad-timetable', label: 'Timetable', title: 'Timetable', icon: 'ri-calendar-2-line', link: '/timetable', permission: 'academics.timetable.view' },
      { id: 'acad-bell-schedule', label: 'Bell Schedule', title: 'Bell Schedule', icon: 'ri-time-line', link: '/bell-schedules', permission: 'academics.bell_schedules.view' },
      { id: 'acad-homework', label: 'Homework', title: 'Homework', icon: 'ri-task-line', link: '/homework', permission: 'academics.homework.view' },
      { id: 'acad-syllabus', label: 'Syllabus', title: 'Syllabus', icon: 'ri-file-list-2-line', link: '/syllabus', permission: 'academics.syllabus.view' },
      { id: 'acad-book-list', label: 'Book List', title: 'Book List', icon: 'ri-book-mark-line', link: '/book-list', permission: 'academics.book_list.view' },
      { id: 'acad-examinations', label: 'Examination', title: 'Examination', icon: 'ri-award-line', link: '/examinations', permission: 'academics.examinations.view' },
    ]
  },
  // 4. Administration
  {
    id: 'administration',
    label: 'Administration',
    title: 'Administration',
    icon: 'ri-admin-line',
    link: '/employees',
    permission: 'school.administration.view',
    orderIndex: 4,
    subItems: [
      { id: 'admin-employees', label: 'Employees', title: 'Employees', icon: 'ri-user-line', link: '/employees', permission: 'school.employees.view' },
      { id: 'admin-staff-attendance', label: 'Staff Attendance', title: 'Staff Attendance', icon: 'ri-calendar-check-line', link: '/staff-attendance', permission: 'school.staff_attendance.view' },
      { id: 'admin-student-attendance', label: 'Student Attendance', title: 'Student Attendance', icon: 'ri-calendar-event-line', link: '/student-attendance', permission: 'school.student_attendance.view' },
      { id: 'admin-payroll', label: 'Payroll', title: 'Payroll', icon: 'ri-money-dollar-box-line', link: '/payroll', permission: 'school.payroll.view', badgeText: 'Upgrade' },
      { id: 'admin-leave', label: 'Leave', title: 'Leave', icon: 'ri-calendar-close-line', link: '/leave', permission: 'school.leave.view' },
      { id: 'admin-hiring', label: 'Hiring', title: 'Hiring', icon: 'ri-user-search-line', link: '/hiring', permission: 'school.hiring.view', badgeText: 'Add-on' },
      { id: 'admin-website', label: 'Website', title: 'Website', icon: 'ri-global-line', link: '/website', permission: 'school.website.view', badgeText: 'Add-on' },
    ]
  },
  // 5. Finance
  {
    id: 'finance',
    label: 'Finance',
    title: 'Finance',
    icon: 'ri-bank-card-line',
    link: '/finance',
    permission: 'finance.view',
    orderIndex: 5,
    subItems: [
      { id: 'fin-overview', label: 'Overview', title: 'Overview', icon: 'ri-pie-chart-line', link: '/finance', permission: 'finance.overview.view' },
      { id: 'fin-fees', label: 'Fees', title: 'Fees', icon: 'ri-hand-coin-line', link: '/finance', permission: 'finance.fees.view' },
      { id: 'fin-accounts', label: 'Accounts', title: 'Accounts', icon: 'ri-wallet-3-line', link: '/finance', permission: 'finance.accounts.view', badgeText: 'Upgrade' },
      { id: 'fin-settings', label: 'Settings', title: 'Settings', icon: 'ri-settings-3-line', link: '/finance/settings', permission: 'finance.settings.view' },
    ]
  },
  // 6. Services
  {
    id: 'services',
    label: 'Services',
    title: 'Services',
    icon: 'ri-service-line',
    link: '/services',
    permission: 'services.view',
    orderIndex: 6,
    subItems: [
      { id: 'serv-transport', label: 'Transport', title: 'Transport', icon: 'ri-bus-line', link: '/transport', permission: 'services.transport.view' },
      { id: 'serv-library', label: 'Library', title: 'Library', icon: 'ri-book-2-line', link: '/library', permission: 'services.library.view' },
      { id: 'serv-hostel', label: 'Hostel', title: 'Hostel', icon: 'ri-hotel-line', link: '/hostel', permission: 'services.hostel.view' },
      { id: 'serv-inventory', label: 'Inventory', title: 'Inventory', icon: 'ri-archive-line', link: '/inventory', permission: 'services.inventory.view' },
    ]
  },
  // 7. Preschool
  {
    id: 'preschool',
    label: 'Preschool',
    title: 'Preschool',
    icon: 'ri-bear-smile-line',
    link: '/preschool',
    permission: 'preschool.view',
    badgeText: 'Upgrade',
    orderIndex: 7
  },
  // 8. Reports
  {
    id: 'reports',
    label: 'Reports',
    title: 'Reports',
    icon: 'ri-file-chart-line',
    link: '/reports',
    permission: 'reports.view',
    orderIndex: 8
  },
  // 9. Communication
  {
    id: 'communication',
    label: 'Communication',
    title: 'Communication',
    icon: 'ri-chat-3-line',
    link: '/communication',
    permission: 'communication.view',
    orderIndex: 9,
    subItems: [
      { id: 'comm-notice', label: 'Notice Board', title: 'Notice Board', icon: 'ri-megaphone-line', link: '/communication', permission: 'communication.notices.view' },
      { id: 'comm-broadcast', label: 'Broadcast Center', title: 'Broadcast Center', icon: 'ri-mail-send-line', link: '/communication', permission: 'communication.broadcast.view' },
    ]
  },
  // 10. School Setup
  {
    id: 'school-setup',
    label: 'School Setup',
    title: 'School Setup',
    icon: 'ri-school-line',
    link: '/school-setup',
    permission: 'school.setup.view',
    orderIndex: 10,
    subItems: [
      { id: 'setup-impl', label: 'Implementation Center', title: 'Implementation Center', icon: 'ri-sparkling-line', link: '/school-setup', permission: 'school.setup.view', moduleGroup: 'Implementation' },
      { id: 'setup-sessions', label: 'Academic Sessions', title: 'Academic Sessions', icon: 'ri-calendar-event-line', link: '/school-setup/academic-sessions', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-campuses', label: 'Campuses', title: 'Campuses', icon: 'ri-building-line', link: '/school-setup/campuses', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-classes', label: 'Classes', title: 'Classes', icon: 'ri-layout-grid-line', link: '/school-setup/classes', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-sections', label: 'Sections', title: 'Sections', icon: 'ri-function-line', link: '/school-setup/sections', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-streams', label: 'Streams', title: 'Streams', icon: 'ri-git-branch-line', link: '/school-setup/streams', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-number-series', label: 'Number Series', title: 'Number Series', icon: 'ri-hashtag', link: '/school-setup/number-series', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-working-days', label: 'Working Days', title: 'Working Days', icon: 'ri-calendar-check-line', link: '/school-setup/working-days', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-holidays', label: 'Holidays', title: 'Holidays', icon: 'ri-star-line', link: '/school-setup/holidays', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-academic-calendar', label: 'Academic Calendar', title: 'Academic Calendar', icon: 'ri-calendar-2-line', link: '/school-setup/academic-calendar', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-shifts', label: 'Shifts', title: 'Shifts', icon: 'ri-time-line', link: '/school-setup/shifts', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-rooms', label: 'Rooms', title: 'Rooms', icon: 'ri-door-open-line', link: '/school-setup/rooms', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-houses', label: 'Houses', title: 'Houses', icon: 'ri-home-4-line', link: '/school-setup/houses', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-subject-categories', label: 'Subject Categories', title: 'Subject Categories', icon: 'ri-folder-settings-line', link: '/school-setup/subject-categories', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-subjects', label: 'Subjects', title: 'Subjects', icon: 'ri-book-read-line', link: '/school-setup/subjects', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-subject-mapping', label: 'Subject Mapping', title: 'Subject Mapping', icon: 'ri-node-tree', link: '/school-setup/subject-mapping', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-curriculum-templates', label: 'Curriculum Templates', title: 'Curriculum Templates', icon: 'ri-file-code-line', link: '/school-setup/curriculum-templates', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-promotion-wizard', label: 'Promotion Wizard', title: 'Promotion Wizard', icon: 'ri-arrow-up-circle-line', link: '/school-setup/promotion-wizard', permission: 'school.setup.view', moduleGroup: 'Academic Structure' },
      { id: 'setup-master-data', label: 'Master Data', title: 'Master Data', icon: 'ri-database-2-line', link: '/school-setup/master-data', permission: 'school.setup.view', moduleGroup: 'Masters & Assignments' },
      { id: 'setup-hr-masters', label: 'HR Masters', title: 'HR Masters', icon: 'ri-user-settings-line', link: '/school-setup/hr-masters', permission: 'school.setup.view', moduleGroup: 'Masters & Assignments' },
      { id: 'setup-academic-assignments', label: 'Academic Assignments', title: 'Academic Assignments', icon: 'ri-user-star-line', link: '/school-setup/academic-assignments', permission: 'school.setup.view', moduleGroup: 'Masters & Assignments' },
    ]
  },
  // 11. Template Designers
  {
    id: 'template-designers',
    label: 'Template Designers',
    title: 'Template Designers',
    icon: 'ri-quill-pen-line',
    link: '/template-designers',
    permission: 'template_designers.view',
    orderIndex: 11,
    subItems: [
      { id: 'des-id-cards', label: 'ID Cards', title: 'ID Cards', icon: 'ri-id-card-line', link: '/template-designers/id-cards', permission: 'designers.id_cards.view' },
      { id: 'des-certificates', label: 'Certificates', title: 'Certificates', icon: 'ri-award-line', link: '/template-designers/certificates', permission: 'designers.certificates.view' },
      { id: 'des-report-cards', label: 'Report Cards', title: 'Report Cards', icon: 'ri-file-list-3-line', link: '/template-designers/report-cards', permission: 'designers.report_cards.view' },
      { id: 'des-birthday-cards', label: 'Birthday Cards', title: 'Birthday Cards', icon: 'ri-cake-2-line', link: '/template-designers/birthday-cards', permission: 'designers.birthday_cards.view' },
      { id: 'des-forms', label: 'Forms (Dynamic)', title: 'Forms (Dynamic)', icon: 'ri-sound-module-line', link: '/form-setup', permission: 'designers.forms.view' },
    ]
  },
  // 12. Settings
  {
    id: 'settings',
    label: 'Settings',
    title: 'Settings',
    icon: 'ri-settings-4-line',
    link: '/settings',
    permission: 'settings.view',
    orderIndex: 12,
    subItems: [
      { id: 'set-get-started', label: 'Get Started', title: 'Get Started', icon: 'ri-compass-3-line', link: '/school-setup', permission: 'settings.get_started.view' },
      { id: 'set-general', label: 'General Settings', title: 'General Settings', icon: 'ri-equalizer-line', link: '/settings', permission: 'settings.general.view' },
      { id: 'set-profile', label: 'School Profile', title: 'School Profile', icon: 'ri-building-line', link: '/organization', permission: 'settings.profile.view' },
      { id: 'set-audit', label: 'Audit Center', title: 'Audit Center', icon: 'ri-history-line', link: '/audit-center', permission: 'settings.audit.view' },
      { id: 'set-roles', label: 'Users & Roles', title: 'Users & Roles', icon: 'ri-shield-keyhole-line', link: '/group', permission: 'settings.roles.view' },
    ]
  }
];

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly graphql = inject(GraphQLService);
  private readonly permissionService = inject(PermissionService);
  private readonly injector = inject(Injector);

  private get authService(): AuthService {
    return this.injector.get(AuthService);
  }

  readonly isSidebarCollapsed = signal<boolean>(false);
  readonly activeSearchQuery = signal<string>('');
  readonly isLoading = signal<boolean>(false);

  // Raw menu tree loaded dynamically from backend (default fallback to full suite)
  readonly rawMenus = signal<MenuItem[]>(DEFAULT_MENU);

  // Track expanded submenus dynamically by id (populated on menu load)
  private readonly expandedMenuIds = signal<Set<string | number>>(new Set());

  // Permission- and search-filtered menu tree
  readonly filteredMenu = computed<MenuItem[]>(() => {
    const rawList = this.rawMenus();
    const user = this.authService.currentUser();
    const userRole = user?.role?.name?.toLowerCase();
    const isSuperOrAdmin = user?.isSuperuser || user?.isOrgAdmin;
    const query = this.activeSearchQuery().toLowerCase().trim();
    const expandedSet = this.expandedMenuIds();

    return rawList
      .map((item) => {
        // Role check
        if (item.role && userRole && userRole !== item.role.toLowerCase() && !isSuperOrAdmin) {
          return null;
        }

        const isExpanded = expandedSet.has(item.id) || expandedSet.has(String(item.id)) || item.expanded;

        // Submenu handling
        if (item.subItems && item.subItems.length > 0) {
          const subItems = item.subItems.filter((sub) => {
            if (sub.role && userRole && userRole !== sub.role.toLowerCase() && !isSuperOrAdmin) {
              return false;
            }

            const permitted =
              isSuperOrAdmin ||
              !sub.permission ||
              this.permissionService.hasPermission(sub.permission);

            if (!permitted) return false;

            if (query) {
              const subText = (sub.label || sub.title || '').toLowerCase();
              const parentText = (item.label || item.title || '').toLowerCase();
              return subText.includes(query) || parentText.includes(query);
            }

            return true;
          });

          if (!subItems.length) return null;

          return { ...item, expanded: isExpanded, subItems };
        }

        // Single menu item
        const permitted =
          isSuperOrAdmin ||
          !item.permission ||
          this.permissionService.hasPermission(item.permission);

        if (!permitted) return null;

        const itemText = (item.label || item.title || '').toLowerCase();
        if (query && !itemText.includes(query)) {
          return null;
        }

        return { ...item, expanded: isExpanded };
      })
      .filter(Boolean) as MenuItem[];
  });

  // Backward compatibility alias for groupedMenus
  readonly groupedMenus = computed<MenuGroup[]>(() => {
    return [
      {
        groupName: 'Navigation',
        items: this.filteredMenu()
      }
    ];
  });

  constructor() {
    this.loadPersistedMenus();
    if (typeof window !== 'undefined' && localStorage.getItem('erp_token')) {
      this.fetchMyMenusFromBackend();
    }
    this.setupRealtimeSync();
  }

  private setupRealtimeSync() {
    if (typeof window === 'undefined') return;

    // Realtime update on tab focus (e.g. returning from Django Admin or role update)
    window.addEventListener('focus', () => {
      if (localStorage.getItem('erp_token')) {
        this.fetchMyMenusFromBackend();
      }
    });

    // Realtime background sync every 15s
    setInterval(() => {
      if (typeof document !== 'undefined' && !document.hidden && localStorage.getItem('erp_token')) {
        this.fetchMyMenusFromBackend();
      }
    }, 15000);
  }

  toggleSubmenu(item: MenuItem) {
    this.expandedMenuIds.update((set) => {
      const newSet = new Set(set);
      const strId = String(item.id);
      if (newSet.has(item.id) || newSet.has(strId)) {
        newSet.delete(item.id);
        newSet.delete(strId);
      } else {
        newSet.add(item.id);
        newSet.add(strId);
      }
      return newSet;
    });
  }

  setMenus(backendMenus: any[]) {
    if (!backendMenus) return;

    const formatted: MenuItem[] = backendMenus.map((m) => this.normalizeMenuItem(m));
    this.rawMenus.set(formatted);

    // Dynamically auto-expand any parent menus that have subitems or expanded=true
    const expandedIds = new Set<string | number>();
    const collectExpanded = (items: MenuItem[]) => {
      for (const item of items) {
        if (item.subItems && item.subItems.length > 0) {
          expandedIds.add(item.id);
          expandedIds.add(String(item.id));
          collectExpanded(item.subItems);
        } else if (item.expanded) {
          expandedIds.add(item.id);
          expandedIds.add(String(item.id));
        }
      }
    };
    collectExpanded(formatted);
    this.expandedMenuIds.set(expandedIds);

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('erp_menus_tree', JSON.stringify(formatted));
    }
  }

  private normalizeMenuItem(raw: any): MenuItem {
    const subs = (raw.subItems || raw.children || []).map((sub: any) =>
      this.normalizeMenuItem(sub)
    );

    let link = raw.link || raw.route || undefined;
    let queryParams: Record<string, string> | undefined = raw.queryParams;
    const label = raw.label || raw.title || '';
    const perm = raw.permission || raw.permissionCode || '';

    if (link && link.includes('?')) {
      const parts = link.split('?');
      link = parts[0];
      if (!queryParams) {
        queryParams = {};
        const searchParams = new URLSearchParams(parts[1]);
        searchParams.forEach((val, key) => {
          queryParams![key] = val;
        });
      }
    }

    return {
      id: raw.id,
      label: label || 'Untitled',
      icon: raw.icon || 'ri-circle-line',
      link: link,
      queryParams: queryParams,
      expanded: raw.expanded ?? false,
      prentId: raw.prentId ?? raw.parentId ?? 0,
      role: raw.role || undefined,
      permission: perm || undefined,
      subItems: subs.length > 0 ? subs : undefined,
      moduleGroup: raw.moduleGroup,
      badgeText: raw.badgeText,
      badgeColor: raw.badgeColor,
    };
  }

  loadPersistedMenus() {
    if (typeof localStorage === 'undefined') {
      this.setMenus(DEFAULT_MENU);
      return;
    }
    const raw = localStorage.getItem('erp_menus_tree');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          this.setMenus(parsed);
          return;
        }
      } catch (e) {
        console.error('Error loading persisted menus:', e);
      }
    }
    this.setMenus(DEFAULT_MENU);
  }

  fetchMyMenusFromBackend() {
    if (typeof localStorage === 'undefined' || !localStorage.getItem('erp_token')) return;

    this.isLoading.set(true);
    this.graphql.query<{ myMenus: any[] }>(MY_MENUS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res?.myMenus) {
          this.setMenus(res.myMenus);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        console.warn('Could not fetch menus from backend; falling back to persisted menus.', err);
      }
    });
  }

  clearMenus() {
    this.rawMenus.set([]);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('erp_menus_tree');
    }
  }

  toggleSidebar() {
    this.isSidebarCollapsed.update((v) => !v);
  }

  setSearchQuery(q: string) {
    this.activeSearchQuery.set(q);
  }
}
