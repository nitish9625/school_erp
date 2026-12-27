import { Routes } from '@angular/router';
import { BaseLayout } from './layout/base/base';
import { authGuard, permissionGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'auth', pathMatch: 'full' },
  {
    path: 'auth',
    loadComponent: () => import('./pages/auth/auth').then((m) => m.AuthPage),
  },
  {
    path: '',
    component: BaseLayout,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.DashboardPage),
        canActivate: [permissionGuard('student_portal.dashboard.view')],
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile').then((m) => m.ProfilePage),
        canActivate: [permissionGuard('student_portal.profile.view')],
      },
      {
        path: 'timetable',
        loadComponent: () => import('./pages/timetable/timetable').then((m) => m.TimetablePage),
        canActivate: [permissionGuard('student_portal.timetable.view')],
        data: { mode: 'timetable' },
      },
      {
        path: 'bell-schedule',
        loadComponent: () => import('./pages/timetable/timetable').then((m) => m.TimetablePage),
        canActivate: [permissionGuard('student_portal.bell_schedule.view')],
        data: { mode: 'bell' },
      },
      {
        path: 'homework',
        loadComponent: () => import('./pages/homework/homework').then((m) => m.HomeworkPage),
        canActivate: [permissionGuard('student_portal.homework.view')],
      },
      {
        path: 'syllabus',
        loadComponent: () => import('./pages/syllabus/syllabus').then((m) => m.SyllabusPage),
        canActivate: [permissionGuard('student_portal.syllabus.view')],
      },
      {
        path: 'study-materials',
        loadComponent: () => import('./pages/study-materials/study-materials').then((m) => m.StudyMaterialsPage),
        canActivate: [permissionGuard('student_portal.study_materials.view')],
      },
      {
        path: 'attendance',
        loadComponent: () => import('./pages/attendance/attendance').then((m) => m.AttendancePage),
        canActivate: [permissionGuard('student_portal.attendance.view')],
      },
      {
        path: 'leave',
        loadComponent: () => import('./pages/leave/leave').then((m) => m.LeavePage),
        canActivate: [permissionGuard('student_portal.leave.view')],
      },
      {
        path: 'exams',
        loadComponent: () => import('./pages/exams/exams').then((m) => m.ExamsPage),
        canActivate: [permissionGuard('student_portal.exams.view')],
        data: { mode: 'datesheet' },
      },
      {
        path: 'report-card',
        loadComponent: () => import('./pages/exams/exams').then((m) => m.ExamsPage),
        canActivate: [permissionGuard('student_portal.report_card.view')],
        data: { mode: 'report' },
      },
      {
        path: 'fees',
        loadComponent: () => import('./pages/fees/fees').then((m) => m.FeesPage),
        canActivate: [permissionGuard('student_portal.fees.view')],
      },
      {
        path: 'documents',
        loadComponent: () => import('./pages/documents/documents').then((m) => m.DocumentsPage),
        canActivate: [permissionGuard('student_portal.documents.view')],
      },
      {
        path: 'services',
        loadComponent: () => import('./pages/services/services').then((m) => m.ServicesPage),
        canActivate: [permissionGuard('student_portal.services_group.view')],
        data: { mode: 'all' },
      },
      {
        path: 'transport',
        loadComponent: () => import('./pages/services/services').then((m) => m.ServicesPage),
        canActivate: [permissionGuard('student_portal.transport.view')],
        data: { mode: 'transport' },
      },
      {
        path: 'library',
        loadComponent: () => import('./pages/services/services').then((m) => m.ServicesPage),
        canActivate: [permissionGuard('student_portal.library.view')],
        data: { mode: 'library' },
      },
      {
        path: 'hostel',
        loadComponent: () => import('./pages/services/services').then((m) => m.ServicesPage),
        canActivate: [permissionGuard('student_portal.hostel.view')],
        data: { mode: 'hostel' },
      },
      {
        path: 'notices',
        loadComponent: () => import('./pages/notices/notices').then((m) => m.NoticesPage),
        canActivate: [permissionGuard('student_portal.notices.view')],
        data: { mode: 'notices' },
      },
      {
        path: 'calendar',
        loadComponent: () => import('./pages/notices/notices').then((m) => m.NoticesPage),
        canActivate: [permissionGuard('student_portal.calendar.view')],
        data: { mode: 'calendar' },
      },
      {
        path: 'holidays',
        loadComponent: () => import('./pages/notices/notices').then((m) => m.NoticesPage),
        canActivate: [permissionGuard('student_portal.holidays.view')],
        data: { mode: 'holidays' },
      },
      {
        path: 'messages',
        loadComponent: () => import('./pages/messages/messages').then((m) => m.MessagesPage),
        canActivate: [permissionGuard('student_portal.messages.view')],
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
