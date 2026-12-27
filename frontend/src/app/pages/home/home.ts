import { Component, computed, inject, signal, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService, PermissionService, MenuService, GraphQLService } from '../../core/services';
import { Icon } from '../../core/shared';
import { GET_ORGANIZATION_DATA_QUERY, GET_ALL_ORGANIZATIONS_QUERY } from '../../graphql';

export interface DashboardSubItem {
  id: string | number;
  label: string;
  icon: string;
  link: string;
  badge?: string;
  moduleGroup?: string;
}

export interface DashboardSuite {
  id: string | number;
  label: string;
  category: 'ALL' | 'ACADEMICS' | 'ADMIN' | 'SERVICES' | 'SETUP' | 'DESIGNERS' | 'CORE';
  categoryLabel: string;
  tagline: string;
  icon: string;
  link: string;
  badge?: string;
  badgeClass?: string;
  accentBg: string;
  accentText: string;
  subItems?: DashboardSubItem[];
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, Icon],
  templateUrl: './home.html'
})
export class HomePage implements OnInit {
  readonly authService = inject(AuthService);
  readonly permService = inject(PermissionService);
  readonly menuService = inject(MenuService);
  private readonly graphql = inject(GraphQLService);

  readonly user = computed(() => this.authService.currentUser());
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly isSuperAdmin = computed(() => {
    const u: any = this.user();
    return !!(u?.isSuperuser || u?.is_superuser);
  });
  readonly isOrgAdmin = computed(() => {
    const u: any = this.user();
    const isSuper = !!(u?.isSuperuser || u?.is_superuser);
    const isOrg = !!(u?.isOrgAdmin || u?.is_org_admin);
    return isOrg && !isSuper;
  });
  readonly isTeacher = computed(() => {
    if (this.isSuperAdmin() || this.isOrgAdmin()) return false;
    const roleName = this.user()?.role?.name?.toLowerCase() || '';
    return roleName.includes('teacher') || roleName.includes('professor') || roleName.includes('trainer');
  });
  readonly isStudent = computed(() => {
    if (this.isSuperAdmin() || this.isOrgAdmin()) return false;
    const roleName = this.user()?.role?.name?.toLowerCase() || '';
    return roleName.includes('student') || roleName.includes('scholar') || roleName.includes('trainee');
  });

  readonly employees = signal<any[]>([]);
  readonly students = signal<any[]>([]);
  readonly allOrganizations = signal<any[]>([]);
  readonly isLoadingData = signal<boolean>(false);
  readonly activeMemberView = signal<'EMPLOYEES' | 'STUDENTS'>('EMPLOYEES');

  // Admin URL helper so dev server on :4200 links straight to live Django Admin on :8000
  readonly djangoAdminBaseUrl = computed(() => {
    if (typeof window !== 'undefined' && window.location.port === '4200') {
      return `${window.location.protocol}//${window.location.hostname}:8000`;
    }
    return '';
  });

  // Module Command Center State
  readonly moduleSearchQuery = signal<string>('');
  readonly selectedCategory = signal<string>('ALL');
  readonly expandedSuiteIds = signal<Set<string | number>>(new Set());

  // Master List of all 12 Functional Suites
  readonly masterSuites: DashboardSuite[] = [
    {
      id: 'academics',
      label: 'Academics',
      category: 'ACADEMICS',
      categoryLabel: 'Academics & Students',
      tagline: 'Admissions, student records, timetable schedules, bell cycles, homework, syllabus, and examinations.',
      icon: 'ri-book-open-line',
      link: '/admissions',
      accentBg: 'bg-blue-50 dark:bg-blue-950/60',
      accentText: 'text-blue-600 dark:text-blue-400',
      subItems: [
        { id: 'acad-adm', label: 'Admissions', icon: 'ri-user-add-line', link: '/admissions' },
        { id: 'acad-std', label: 'Students', icon: 'ri-team-line', link: '/students' },
        { id: 'acad-tt', label: 'Timetable', icon: 'ri-calendar-2-line', link: '/timetable' },
        { id: 'acad-bell', label: 'Bell Schedule', icon: 'ri-time-line', link: '/bell-schedules' },
        { id: 'acad-hw', label: 'Homework', icon: 'ri-task-line', link: '/homework' },
        { id: 'acad-syl', label: 'Syllabus', icon: 'ri-file-list-2-line', link: '/syllabus' },
        { id: 'acad-books', label: 'Book List', icon: 'ri-book-mark-line', link: '/book-list' },
        { id: 'acad-exam', label: 'Examination', icon: 'ri-award-line', link: '/examinations' },
      ]
    },
    {
      id: 'administration',
      label: 'Administration',
      category: 'ADMIN',
      categoryLabel: 'Administration & HR',
      tagline: 'Staff directory, biometric attendance, student attendance, leave approvals, payroll, and recruitment.',
      icon: 'ri-admin-line',
      link: '/employees',
      accentBg: 'bg-indigo-50 dark:bg-indigo-950/60',
      accentText: 'text-indigo-600 dark:text-indigo-400',
      subItems: [
        { id: 'adm-emp', label: 'Employees', icon: 'ri-user-line', link: '/employees' },
        { id: 'adm-staff-att', label: 'Staff Attendance', icon: 'ri-calendar-check-line', link: '/staff-attendance' },
        { id: 'adm-std-att', label: 'Student Attendance', icon: 'ri-calendar-event-line', link: '/student-attendance' },
        { id: 'adm-pay', label: 'Payroll', icon: 'ri-money-dollar-box-line', link: '/payroll', badge: 'Upgrade' },
        { id: 'adm-leave', label: 'Leave Management', icon: 'ri-calendar-close-line', link: '/leave' },
        { id: 'adm-hire', label: 'Hiring', icon: 'ri-user-search-line', link: '/hiring', badge: 'Add-on' },
        { id: 'adm-web', label: 'Website CMS', icon: 'ri-global-line', link: '/website', badge: 'Add-on' },
      ]
    },
    {
      id: 'school-setup',
      label: 'School Setup',
      category: 'SETUP',
      categoryLabel: 'School Setup & Masters',
      tagline: 'Academic sessions, campuses, classes, shifts, rooms, houses, subject mapping, templates & promotion wizard.',
      icon: 'ri-school-line',
      link: '/school-setup',
      accentBg: 'bg-sky-50 dark:bg-sky-950/60',
      accentText: 'text-sky-600 dark:text-sky-400',
      subItems: [
        { id: 'setup-impl', label: 'Implementation Center', icon: 'ri-sparkling-line', link: '/school-setup' },
        { id: 'setup-sess', label: 'Academic Sessions', icon: 'ri-calendar-event-line', link: '/school-setup/academic-sessions' },
        { id: 'setup-camp', label: 'Campuses', icon: 'ri-building-line', link: '/school-setup/campuses' },
        { id: 'setup-cls', label: 'Classes', icon: 'ri-layout-grid-line', link: '/school-setup/classes' },
        { id: 'setup-sec', label: 'Sections', icon: 'ri-function-line', link: '/school-setup/sections' },
        { id: 'setup-str', label: 'Streams', icon: 'ri-git-branch-line', link: '/school-setup/streams' },
        { id: 'setup-num', label: 'Number Series', icon: 'ri-hashtag', link: '/school-setup/number-series' },
        { id: 'setup-wkd', label: 'Working Days', icon: 'ri-calendar-check-line', link: '/school-setup/working-days' },
        { id: 'setup-hol', label: 'Holidays', icon: 'ri-star-line', link: '/school-setup/holidays' },
        { id: 'setup-cal', label: 'Academic Calendar', icon: 'ri-calendar-2-line', link: '/school-setup/academic-calendar' },
        { id: 'setup-shf', label: 'Shifts', icon: 'ri-time-line', link: '/school-setup/shifts' },
        { id: 'setup-room', label: 'Rooms', icon: 'ri-door-open-line', link: '/school-setup/rooms' },
        { id: 'setup-hse', label: 'Houses', icon: 'ri-home-4-line', link: '/school-setup/houses' },
        { id: 'setup-cat', label: 'Subject Categories', icon: 'ri-folder-settings-line', link: '/school-setup/subject-categories' },
        { id: 'setup-sub', label: 'Subjects', icon: 'ri-book-read-line', link: '/school-setup/subjects' },
        { id: 'setup-map', label: 'Subject Mapping', icon: 'ri-node-tree', link: '/school-setup/subject-mapping' },
        { id: 'setup-tmpl', label: 'Curriculum Templates', icon: 'ri-file-code-line', link: '/school-setup/curriculum-templates' },
        { id: 'setup-prm', label: 'Promotion Wizard', icon: 'ri-arrow-up-circle-line', link: '/school-setup/promotion-wizard' },
        { id: 'setup-mdata', label: 'Master Data Hub', icon: 'ri-database-2-line', link: '/school-setup/master-data' },
        { id: 'setup-hrm', label: 'HR Masters', icon: 'ri-user-settings-line', link: '/school-setup/hr-masters' },
        { id: 'setup-asgn', label: 'Academic Assignments', icon: 'ri-user-star-line', link: '/school-setup/academic-assignments' },
      ]
    },
    {
      id: 'finance',
      label: 'Finance',
      category: 'SERVICES',
      categoryLabel: 'Finance & Services',
      tagline: 'Student fee collections, installment receipts, outstanding fee ledgers, and financial reconciliation.',
      icon: 'ri-bank-card-line',
      link: '/finance',
      accentBg: 'bg-emerald-50 dark:bg-emerald-950/60',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      subItems: [
        { id: 'fin-ov', label: 'Financial Overview', icon: 'ri-pie-chart-line', link: '/finance' },
        { id: 'fin-fees', label: 'Fee Collection Desk', icon: 'ri-hand-coin-line', link: '/finance' },
        { id: 'fin-acc', label: 'Accounts & Ledgers', icon: 'ri-wallet-3-line', link: '/finance', badge: 'Upgrade' },
        { id: 'fin-set', label: 'Finance Settings', icon: 'ri-settings-3-line', link: '/finance/settings' },
      ]
    },
    {
      id: 'services',
      label: 'Services',
      category: 'SERVICES',
      categoryLabel: 'Finance & Services',
      tagline: 'Logistical operations: bus fleet routes, library book catalog, hostel boarding, and stock inventory.',
      icon: 'ri-service-line',
      link: '/services',
      accentBg: 'bg-amber-50 dark:bg-amber-950/60',
      accentText: 'text-amber-600 dark:text-amber-400',
      subItems: [
        { id: 'serv-trans', label: 'Transport Fleet', icon: 'ri-bus-line', link: '/transport' },
        { id: 'serv-lib', label: 'Library Catalog', icon: 'ri-book-2-line', link: '/library' },
        { id: 'serv-host', label: 'Hostel Boarding', icon: 'ri-hotel-line', link: '/hostel' },
        { id: 'serv-inv', label: 'Inventory Assets', icon: 'ri-archive-line', link: '/inventory' },
      ]
    },
    {
      id: 'template-designers',
      label: 'Template Designers',
      category: 'DESIGNERS',
      categoryLabel: 'Designers & Settings',
      tagline: 'Visual designer studio for student ID cards, certificates, report cards, greeting cards, and dynamic form setup.',
      icon: 'ri-quill-pen-line',
      link: '/template-designers',
      accentBg: 'bg-purple-50 dark:bg-purple-950/60',
      accentText: 'text-purple-600 dark:text-purple-400',
      subItems: [
        { id: 'des-id', label: 'Student ID Cards', icon: 'ri-id-card-line', link: '/template-designers/id-cards' },
        { id: 'des-cert', label: 'Transfer Certificates', icon: 'ri-award-line', link: '/template-designers/certificates' },
        { id: 'des-rc', label: 'Term Report Cards', icon: 'ri-file-list-3-line', link: '/template-designers/report-cards' },
        { id: 'des-bday', label: 'Birthday Greeting Cards', icon: 'ri-cake-2-line', link: '/template-designers/birthday-cards' },
        { id: 'des-forms', label: 'Forms (Dynamic Fields)', icon: 'ri-sound-module-line', link: '/form-setup' },
      ]
    },
    {
      id: 'gate-desk',
      label: 'Gate Desk',
      category: 'CORE',
      categoryLabel: 'Core & Gate',
      tagline: 'Visitor gate register, security timestamps, digital pass issuance, and vehicle tracking.',
      icon: 'ri-shield-user-line',
      link: '/gate',
      accentBg: 'bg-slate-100 dark:bg-slate-800/80',
      accentText: 'text-slate-700 dark:text-slate-300',
      subItems: [
        { id: 'gate-visitors', label: 'Visitor Registration & Entry Logs', icon: 'ri-user-received-line', link: '/gate' },
        { id: 'gate-passes', label: 'Pass Issuance & Checkout Verification', icon: 'ri-id-card-line', link: '/gate' },
      ]
    },
    {
      id: 'communication',
      label: 'Communication',
      category: 'ADMIN',
      categoryLabel: 'Administration & HR',
      tagline: 'Digital notice board, parent-student circulars, and SMS/Email broadcast dispatch center.',
      icon: 'ri-chat-3-line',
      link: '/communication',
      accentBg: 'bg-violet-50 dark:bg-violet-950/60',
      accentText: 'text-violet-600 dark:text-violet-400',
      subItems: [
        { id: 'comm-nb', label: 'Digital Notice Board', icon: 'ri-megaphone-line', link: '/communication' },
        { id: 'comm-bc', label: 'Central Broadcast Center', icon: 'ri-mail-send-line', link: '/communication' },
      ]
    },
    {
      id: 'reports',
      label: 'Reports & Analytics',
      category: 'ADMIN',
      categoryLabel: 'Administration & HR',
      tagline: 'Consolidated marks sheets, monthly attendance registers, collection ledgers, and demographic data exports.',
      icon: 'ri-file-chart-line',
      link: '/reports',
      accentBg: 'bg-cyan-50 dark:bg-cyan-950/60',
      accentText: 'text-cyan-600 dark:text-cyan-400',
      subItems: [
        { id: 'rep-marks', label: 'Academic Mark Sheets & Transcripts', icon: 'ri-file-list-3-line', link: '/reports' },
        { id: 'rep-att', label: 'Monthly Attendance Registers', icon: 'ri-calendar-check-line', link: '/reports' },
        { id: 'rep-fee', label: 'Fee Collection Ledgers', icon: 'ri-hand-coin-line', link: '/reports' },
      ]
    },
    {
      id: 'preschool',
      label: 'Preschool Daycare',
      category: 'ACADEMICS',
      categoryLabel: 'Academics & Students',
      tagline: 'Early childhood daycare, infant milestones, daily meals, nap cycles, and photo observation albums.',
      icon: 'ri-bear-smile-line',
      link: '/preschool',
      badge: 'Upgrade',
      accentBg: 'bg-rose-50 dark:bg-rose-950/60',
      accentText: 'text-rose-600 dark:text-rose-400',
      subItems: [
        { id: 'pre-activities', label: 'Daily Activity Journals', icon: 'ri-image-line', link: '/preschool' },
        { id: 'pre-milestones', label: 'Developmental Milestones', icon: 'ri-star-line', link: '/preschool' },
      ]
    },
    {
      id: 'settings',
      label: 'Settings & Governance',
      category: 'DESIGNERS',
      categoryLabel: 'Designers & Settings',
      tagline: 'Global institutional configuration, school profile, security audit logs, user accounts, and RBAC permissions.',
      icon: 'ri-settings-4-line',
      link: '/settings',
      accentBg: 'bg-slate-100 dark:bg-slate-800/80',
      accentText: 'text-slate-700 dark:text-slate-300',
      subItems: [
        { id: 'set-start', label: 'Get Started Guide', icon: 'ri-compass-3-line', link: '/school-setup' },
        { id: 'set-gen', label: 'General Settings', icon: 'ri-equalizer-line', link: '/settings' },
        { id: 'set-prof', label: 'School Profile', icon: 'ri-building-line', link: '/organization' },
        { id: 'set-audit', label: 'Audit Center Logs', icon: 'ri-history-line', link: '/audit-center' },
        { id: 'set-users', label: 'Users & Roles (RBAC)', icon: 'ri-shield-keyhole-line', link: '/group' },
      ]
    },
    {
      id: 'dashboard',
      label: 'Executive Dashboard',
      category: 'CORE',
      categoryLabel: 'Core & Gate',
      tagline: 'Live operational health, active staff & student counts, institutional directory, and quick actions.',
      icon: 'ri-dashboard-line',
      link: '/dashboard',
      accentBg: 'bg-blue-50 dark:bg-blue-950/60',
      accentText: 'text-blue-600 dark:text-blue-400',
      subItems: [
        { id: 'dash-kpi', label: 'Operational KPI Metrics', icon: 'ri-pie-chart-line', link: '/dashboard' },
        { id: 'dash-dir', label: 'Organization Directory', icon: 'ri-team-line', link: '/dashboard' },
      ]
    }
  ];

  // Filtered Suite List based on search and selected category
  readonly filteredSuites = computed(() => {
    const q = this.moduleSearchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();

    return this.masterSuites.filter((suite) => {
      // Category filter
      if (cat !== 'ALL' && suite.category !== cat) {
        return false;
      }

      // Search query
      if (q) {
        const matchesLabel = suite.label.toLowerCase().includes(q);
        const matchesTagline = suite.tagline.toLowerCase().includes(q);
        const matchesSub = suite.subItems?.some((sub) => sub.label.toLowerCase().includes(q));
        return matchesLabel || matchesTagline || matchesSub;
      }

      return true;
    });
  });

  // Calculate total active sub-modules across all suites
  readonly totalSubmoduleCount = computed(() => {
    return this.masterSuites.reduce((acc, s) => acc + (s.subItems?.length || 1), 0);
  });

  constructor() {
    effect(() => {
      const u = this.user();
      if (u) {
        this.loadDashboardData();
      }
    });
  }

  ngOnInit() {
    this.loadDashboardData();
  }

  toggleSuiteExpanded(suiteId: string | number) {
    this.expandedSuiteIds.update((set) => {
      const next = new Set(set);
      if (next.has(suiteId)) {
        next.delete(suiteId);
      } else {
        next.add(suiteId);
      }
      return next;
    });
  }

  isSuiteExpanded(suiteId: string | number): boolean {
    // If user is searching, always auto-expand to show matching sub-items
    if (this.moduleSearchQuery().trim()) {
      return true;
    }
    return this.expandedSuiteIds().has(suiteId);
  }

  clearSearch() {
    this.moduleSearchQuery.set('');
  }

  setCategory(cat: string) {
    this.selectedCategory.set(cat);
  }

  isRemixIcon(icon?: string | null): boolean {
    return !!icon && icon.startsWith('ri-');
  }

  loadDashboardData() {
    this.isLoadingData.set(true);

    if (this.isSuperAdmin()) {
      // SuperAdmin loads all tenant organizations
      this.graphql.query<{ allOrganizations: any[] }>(GET_ALL_ORGANIZATIONS_QUERY).subscribe({
        next: (res) => {
          this.allOrganizations.set(res?.allOrganizations || []);
          this.isLoadingData.set(false);
        },
        error: (err) => {
          console.error('Failed to load all organizations for SuperAdmin:', err);
          this.isLoadingData.set(false);
        }
      });
    } else {
      // Scoped strictly to the logged-in user's organization under code
      this.graphql.query<{ organizationEmployees: any[]; organizationStudents: any[] }>(GET_ORGANIZATION_DATA_QUERY).subscribe({
        next: (res) => {
          this.employees.set(res?.organizationEmployees || []);
          this.students.set(res?.organizationStudents || []);
          this.isLoadingData.set(false);
        },
        error: (err) => {
          console.error('Failed to load organization members:', err);
          this.isLoadingData.set(false);
        }
      });
    }
  }
}


