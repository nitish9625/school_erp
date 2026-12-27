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
        canActivate: [permissionGuard('teacher_portal.dashboard.view')],
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile').then((m) => m.ProfilePage),
        canActivate: [permissionGuard('teacher_portal.profile.view')],
      },
      {
        path: 'my-classes',
        loadComponent: () => import('./pages/classes/classes').then((m) => m.ClassesPage),
        canActivate: [permissionGuard('teacher_portal.my_classes.view')],
      },
      {
        path: 'timetable',
        loadComponent: () => import('./pages/timetable/timetable').then((m) => m.TimetablePage),
        canActivate: [permissionGuard('teacher_portal.timetable.view')],
      },
      {
        path: 'homework',
        loadComponent: () => import('./pages/homework/homework').then((m) => m.HomeworkPage),
        canActivate: [permissionGuard('teacher_portal.homework.view')],
      },
      {
        path: 'study-materials',
        loadComponent: () => import('./pages/study-materials/study-materials').then((m) => m.StudyMaterialsPage),
        canActivate: [permissionGuard('teacher_portal.study_materials.view')],
      },
      {
        path: 'lesson-plans',
        loadComponent: () => import('./pages/lesson-plans/lesson-plans').then((m) => m.LessonPlansPage),
        canActivate: [permissionGuard('teacher_portal.lesson_plans.view')],
      },
      {
        path: 'student-attendance',
        loadComponent: () => import('./pages/student-attendance/student-attendance').then((m) => m.StudentAttendancePage),
        canActivate: [permissionGuard('teacher_portal.student_attendance.view')],
      },
      {
        path: 'student-leaves',
        loadComponent: () => import('./pages/student-leaves/student-leaves').then((m) => m.StudentLeavesPage),
        canActivate: [permissionGuard('teacher_portal.student_leaves.view')],
      },
      {
        path: 'my-attendance',
        loadComponent: () => import('./pages/my-attendance/my-attendance').then((m) => m.MyAttendancePage),
        canActivate: [permissionGuard('teacher_portal.my_attendance.view')],
      },
      {
        path: 'my-leave',
        loadComponent: () => import('./pages/my-leave/my-leave').then((m) => m.MyLeavePage),
        canActivate: [permissionGuard('teacher_portal.my_leave.view')],
      },
      {
        path: 'my-payroll',
        loadComponent: () => import('./pages/my-payroll/my-payroll').then((m) => m.MyPayrollPage),
        canActivate: [permissionGuard('teacher_portal.my_payroll.view')],
      },
      {
        path: 'marks-entry',
        loadComponent: () => import('./pages/exams/exams').then((m) => m.ExamsPage),
        canActivate: [permissionGuard('teacher_portal.marks_entry.view')],
        data: { mode: 'entry' },
      },
      {
        path: 'exam-results',
        loadComponent: () => import('./pages/exams/exams').then((m) => m.ExamsPage),
        canActivate: [permissionGuard('teacher_portal.exam_results.view')],
        data: { mode: 'summary' },
      },
      {
        path: 'notices',
        loadComponent: () => import('./pages/notices/notices').then((m) => m.NoticesPage),
        canActivate: [permissionGuard('teacher_portal.notices.view')],
        data: { mode: 'notices' },
      },
      {
        path: 'calendar',
        loadComponent: () => import('./pages/notices/notices').then((m) => m.NoticesPage),
        canActivate: [permissionGuard('teacher_portal.calendar.view')],
        data: { mode: 'calendar' },
      },
      {
        path: 'holidays',
        loadComponent: () => import('./pages/notices/notices').then((m) => m.NoticesPage),
        canActivate: [permissionGuard('teacher_portal.holidays.view')],
        data: { mode: 'holidays' },
      },
      {
        path: 'messages',
        loadComponent: () => import('./pages/messages/messages').then((m) => m.MessagesPage),
        canActivate: [permissionGuard('teacher_portal.messages.view')],
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
