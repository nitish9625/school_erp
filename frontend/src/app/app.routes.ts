import { Routes } from '@angular/router';
import { BaseLayout } from './layout';
import {
  AuthPage,
  HomePage,
  OrganizationPage,
  GroupPage,
  EditPermissionsPage,
  FormSetupPage,
  TeachersPage,
  TeacherFormPage,
  StudentsPage,
  StudentFormPage,
  AcademicSessionsPage,
  CampusesPage,
  ClassesPage,
  NumberSeriesPage,
  WorkingDaysPage,
  HolidaysPage,
  AcademicCalendarPage,
  ShiftsPage,
  RoomsPage,
  HousesPage,
  SubjectCategoriesPage,
  SubjectsPage,
  SubjectMappingPage,
  CurriculumTemplatesPage,
  PromotionWizardPage,
  StreamsPage,
  SectionsPage,
  MasterDataPage,
  HRMastersPage,
  AcademicAssignmentsPage,
  EmployeesPage,
  EmployeeNewPage,
  StaffAttendancePage,
  StudentAttendancePage,
  LeavePage,
  PayrollPage,
  HiringPage,
  WebsitePage,
  AttendancePage,
  GateDeskPage,
  ExaminationsPage,
  AdmissionsPage,
  TimetablePage,
  BellSchedulesPage,
  HomeworkPage,
  SyllabusPage,
  BookListPage,
  FinancePage,
  ServicesPage,
  PreschoolPage,
  ReportsPage,
  CommunicationPage,
  TemplateDesignersPage,
  SettingsPage,
  AuditCenterPage,
} from './pages';
import { authGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [
      () => {
        window.location.href = '/admin/';
        return false;
      }
    ],
    children: []
  },
  {
    path: 'auth',
    component: AuthPage
  },
  {
    path: '',
    component: BaseLayout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        component: HomePage
      },
      {
        path: 'dashboard',
        component: HomePage
      },

      // Administration Suite
      {
        path: 'employees',
        component: EmployeesPage
      },
      {
        path: 'employees/new',
        component: EmployeeNewPage
      },
      {
        path: 'staff-attendance',
        component: StaffAttendancePage
      },
      {
        path: 'employee-attendance',
        redirectTo: 'staff-attendance',
        pathMatch: 'full'
      },
      {
        path: 'student-attendance',
        component: StudentAttendancePage
      },
      {
        path: 'attendance',
        component: AttendancePage
      },
      {
        path: 'leave',
        component: LeavePage
      },
      {
        path: 'payroll',
        component: PayrollPage
      },
      {
        path: 'hiring',
        component: HiringPage
      },
      {
        path: 'website',
        component: WebsitePage
      },

      // Campus Operations & Gate Desk
      {
        path: 'gate',
        component: GateDeskPage
      },
      {
        path: 'gate-desk',
        redirectTo: 'gate',
        pathMatch: 'full'
      },

      // Academics Suite
      {
        path: 'admissions',
        component: AdmissionsPage
      },
      {
        path: 'timetable',
        component: TimetablePage
      },
      {
        path: 'bell-schedules',
        component: BellSchedulesPage
      },
      {
        path: 'homework',
        component: HomeworkPage
      },
      {
        path: 'syllabus',
        component: SyllabusPage
      },
      {
        path: 'book-list',
        component: BookListPage
      },
      {
        path: 'examinations',
        component: ExaminationsPage
      },
      {
        path: 'exams',
        redirectTo: 'examinations',
        pathMatch: 'full'
      },

      // Finance & Fees
      {
        path: 'finance',
        component: FinancePage
      },
      {
        path: 'finance/dashboard',
        component: FinancePage
      },
      {
        path: 'finance/fees',
        component: FinancePage
      },
      {
        path: 'finance/settings',
        component: FinancePage
      },

      // Campus Services
      {
        path: 'services',
        component: ServicesPage
      },
      {
        path: 'transport',
        component: ServicesPage
      },
      {
        path: 'library',
        component: ServicesPage
      },
      {
        path: 'hostel',
        component: ServicesPage
      },
      {
        path: 'inventory',
        component: ServicesPage
      },

      // Preschool & Daycare
      {
        path: 'preschool',
        component: PreschoolPage
      },

      // Reports Center
      {
        path: 'reports',
        component: ReportsPage
      },

      // Communication & Notices
      {
        path: 'communication',
        component: CommunicationPage
      },
      {
        path: 'communication/notice-board',
        component: CommunicationPage
      },
      {
        path: 'communication/dashboard',
        component: CommunicationPage
      },
      {
        path: 'communication/message-center',
        component: CommunicationPage
      },

      // Template Designers & Document Studio
      {
        path: 'template-designers',
        component: TemplateDesignersPage
      },
      {
        path: 'template-designers/id-cards',
        component: TemplateDesignersPage,
        data: { studioTab: 'id-cards' }
      },
      {
        path: 'template-designers/admit-cards',
        component: TemplateDesignersPage,
        data: { studioTab: 'admit-cards' }
      },
      {
        path: 'template-designers/certificates',
        component: TemplateDesignersPage,
        data: { studioTab: 'certificates' }
      },
      {
        path: 'template-designers/report-cards',
        component: TemplateDesignersPage,
        data: { studioTab: 'report-cards' }
      },
      {
        path: 'template-designers/birthday-cards',
        component: TemplateDesignersPage,
        data: { studioTab: 'requests' }
      },
      {
        path: 'template-designers/form-builder',
        redirectTo: 'form-setup',
        pathMatch: 'full'
      },

      // Settings & Audit
      {
        path: 'settings',
        component: SettingsPage
      },
      {
        path: 'audit-center',
        component: AuditCenterPage
      },

      // Tenant Organization & Users
      {
        path: 'organization',
        component: OrganizationPage
      },
      {
        path: 'company',
        redirectTo: 'organization',
        pathMatch: 'full'
      },
      {
        path: 'create-company',
        redirectTo: 'organization',
        pathMatch: 'full'
      },
      {
        path: 'group',
        component: GroupPage
      },
      {
        path: 'masters',
        redirectTo: 'group',
        pathMatch: 'full'
      },
      {
        path: 'group/edit-permissions/:id',
        component: EditPermissionsPage
      },
      {
        path: 'teachers',
        component: TeachersPage
      },
      {
        path: 'teachers/add',
        component: TeacherFormPage
      },
      {
        path: 'teachers/edit/:id',
        component: TeacherFormPage
      },
      {
        path: 'faculty',
        redirectTo: 'teachers',
        pathMatch: 'full'
      },
      {
        path: 'students',
        component: StudentsPage
      },
      {
        path: 'students/add',
        component: StudentFormPage
      },
      {
        path: 'students/edit/:id',
        component: StudentFormPage
      },
      {
        path: 'scholars',
        redirectTo: 'students',
        pathMatch: 'full'
      },
      {
        path: 'form-setup',
        component: FormSetupPage
      },

      // School Setup Modules
      {
        path: 'school-setup/academic-sessions',
        component: AcademicSessionsPage
      },
      {
        path: 'school-setup/campuses',
        component: CampusesPage
      },
      {
        path: 'campuses',
        redirectTo: 'school-setup/campuses',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/classes',
        component: ClassesPage
      },
      {
        path: 'classes',
        redirectTo: 'school-setup/classes',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/number-series',
        component: NumberSeriesPage
      },
      {
        path: 'number-series',
        redirectTo: 'school-setup/number-series',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/working-days',
        component: WorkingDaysPage
      },
      {
        path: 'working-days',
        redirectTo: 'school-setup/working-days',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/holidays',
        component: HolidaysPage
      },
      {
        path: 'holidays',
        redirectTo: 'school-setup/holidays',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/academic-calendar',
        component: AcademicCalendarPage
      },
      {
        path: 'school-setup/calendar',
        redirectTo: 'school-setup/academic-calendar',
        pathMatch: 'full'
      },
      {
        path: 'academic-calendar',
        redirectTo: 'school-setup/academic-calendar',
        pathMatch: 'full'
      },
      {
        path: 'calendar',
        redirectTo: 'school-setup/academic-calendar',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/shifts',
        component: ShiftsPage
      },
      {
        path: 'shifts',
        redirectTo: 'school-setup/shifts',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/rooms',
        component: RoomsPage
      },
      {
        path: 'rooms',
        redirectTo: 'school-setup/rooms',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/houses',
        component: HousesPage
      },
      {
        path: 'houses',
        redirectTo: 'school-setup/houses',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/subject-categories',
        component: SubjectCategoriesPage
      },
      {
        path: 'subject-categories',
        redirectTo: 'school-setup/subject-categories',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/subjects',
        component: SubjectsPage
      },
      {
        path: 'subjects',
        redirectTo: 'school-setup/subjects',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/subject-mapping',
        component: SubjectMappingPage
      },
      {
        path: 'subject-mapping',
        redirectTo: 'school-setup/subject-mapping',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/curriculum-templates',
        component: CurriculumTemplatesPage
      },
      {
        path: 'curriculum-templates',
        redirectTo: 'school-setup/curriculum-templates',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/promotion-wizard',
        component: PromotionWizardPage
      },
      {
        path: 'promotion-wizard',
        redirectTo: 'school-setup/promotion-wizard',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/streams',
        component: StreamsPage
      },
      {
        path: 'streams',
        redirectTo: 'school-setup/streams',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/sections',
        component: SectionsPage
      },
      {
        path: 'sections',
        redirectTo: 'school-setup/sections',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/master-data',
        component: MasterDataPage
      },
      {
        path: 'master-data',
        redirectTo: 'school-setup/master-data',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/hr-masters',
        component: HRMastersPage
      },
      {
        path: 'hr-masters',
        redirectTo: 'school-setup/hr-masters',
        pathMatch: 'full'
      },
      {
        path: 'school-setup/academic-assignments',
        component: AcademicAssignmentsPage
      },
      {
        path: 'academic-assignments',
        redirectTo: 'school-setup/academic-assignments',
        pathMatch: 'full'
      },

      {
        path: 'school-setup',
        redirectTo: 'school-setup/academic-sessions',
        pathMatch: 'full'
      },
      {
        path: 'academic-sessions',
        redirectTo: 'school-setup/academic-sessions',
        pathMatch: 'full'
      }
    ]
  },

  {
    path: '**',
    redirectTo: ''
  }
];
