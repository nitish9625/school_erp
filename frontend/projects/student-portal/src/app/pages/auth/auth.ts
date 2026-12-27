import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-50 dark:bg-slate-950 transition-colors">
      <!-- Theme Toggle -->
      <button
        type="button"
        (click)="themeService.toggleTheme()"
        class="fixed top-4 right-4 w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shadow-sm hover:border-blue-500 transition-colors"
        title="Toggle Dark / Light Theme">
        <i [class]="themeService.isDarkMode() ? 'ri-sun-line text-amber-400' : 'ri-moon-line'"></i>
      </button>

      <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden shadow-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
        <!-- Left Brand & Access Guide Panel -->
        <div class="lg:col-span-5 bg-gradient-to-br from-blue-600 via-blue-700 to-sky-700 text-white p-8 flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-8">
              <div class="w-11 h-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center text-2xl font-bold">
                <i class="ri-graduation-cap-fill"></i>
              </div>
              <div>
                <h1 class="text-xl font-bold tracking-tight">EduERP Student</h1>
                <p class="text-xs text-blue-100">Academic &amp; Campus Self-Service</p>
              </div>
            </div>

            <h2 class="text-2xl sm:text-3xl font-bold leading-tight mb-3">
              Welcome back to your learning hub.
            </h2>
            <p class="text-sm text-blue-100/90 leading-relaxed mb-6">
              Access live class schedules, submit homework, track attendance &amp; marks, pay fees online, and download digital ID cards &amp; receipts — scoped dynamically by Student Role RBAC.
            </p>

            <div class="space-y-3 text-xs">
              <div class="flex items-center gap-3 bg-white/10 rounded-xl px-3.5 py-2.5 border border-white/10">
                <i class="ri-shield-user-line text-lg text-sky-200"></i>
                <div>
                  <p class="font-semibold">Dynamic Role-Based Access</p>
                  <p class="text-blue-100/80">Menus adapt automatically for Scholar, Student &amp; Trainee roles</p>
                </div>
              </div>
              <div class="flex items-center gap-3 bg-white/10 rounded-xl px-3.5 py-2.5 border border-white/10">
                <i class="ri-calendar-check-line text-lg text-sky-200"></i>
                <div>
                  <p class="font-semibold">Connected to Main School ERP</p>
                  <p class="text-blue-100/80">Real-time sync with faculty grading, attendance &amp; finance</p>
                </div>
              </div>
            </div>
          </div>

          <div class="mt-8 pt-6 border-t border-white/15 text-xs text-blue-100/80 flex items-center justify-between">
            <span>Port 4201 • Student Workspace</span>
            <span class="px-2 py-0.5 rounded-full bg-white/15 font-medium">v2.0 Live</span>
          </div>
        </div>

        <!-- Right Sign-In Form -->
        <div class="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div class="mb-6">
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-sky-400 mb-2">
              <i class="ri-login-circle-line"></i> Student Sign In
            </span>
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white">Sign in to your account</h3>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Use your student username or email to open your portal.
            </p>
          </div>

          @if (authService.loginError()) {
            <div class="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-sm flex items-start gap-2.5">
              <i class="ri-error-warning-line text-lg shrink-0 mt-0.5"></i>
              <span>{{ authService.loginError() }}</span>
            </div>
          }

          <form (ngSubmit)="submitLogin()" class="space-y-4">
            <div>
              <label for="sp-username" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Username or Email
              </label>
              <div class="relative">
                <i class="ri-user-3-line absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
                <input
                  id="sp-username"
                  type="text"
                  name="usernameOrEmail"
                  autocomplete="username"
                  [(ngModel)]="usernameOrEmail"
                  required
                  placeholder="e.g. student.verma"
                  class="app-input pl-10"
                />
              </div>
            </div>

            <div>
              <label for="sp-password" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div class="relative">
                <i class="ri-lock-2-line absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
                <input
                  id="sp-password"
                  [type]="showPassword() ? 'text' : 'password'"
                  name="password"
                  autocomplete="current-password"
                  [(ngModel)]="password"
                  required
                  placeholder="Enter your password"
                  class="app-input pl-10 pr-10"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <i [class]="showPassword() ? 'ri-eye-off-line' : 'ri-eye-line'"></i>
                </button>
              </div>
            </div>

            <div>
              <label for="sp-org-code" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                School Code <span class="font-normal text-slate-400">(optional)</span>
              </label>
              <div class="relative">
                <i class="ri-building-2-line absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
                <input
                  id="sp-org-code"
                  type="text"
                  name="organizationCode"
                  autocomplete="organization"
                  [(ngModel)]="organizationCode"
                  placeholder="SCH-001"
                  class="app-input pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              [disabled]="authService.isLoading() || !usernameOrEmail.trim() || !password"
              class="app-btn-primary w-full justify-center py-2.5 text-sm font-semibold">
              @if (authService.isLoading()) {
                <i class="ri-loader-4-line animate-spin"></i>
                <span>Signing in...</span>
              } @else {
                <i class="ri-arrow-right-line"></i>
                <span>Enter Student Portal</span>
              }
            </button>
          </form>

          <!-- Demo Student Quick Fill -->
          <div class="mt-7 pt-5 border-t border-slate-200 dark:border-slate-800">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Quick Demo Credentials
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                (click)="fillDemo('student.verma', 'student123', 'SCH-001')"
                class="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-500 dark:hover:border-sky-400 bg-slate-50/70 dark:bg-slate-800/40 transition-colors">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-800 dark:text-slate-100">Arjun Verma (School)</span>
                  <span class="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-semibold">SCH-001</span>
                </div>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">student.verma / student123</p>
              </button>

              <button
                type="button"
                (click)="fillDemo('student.reddy', 'student123', 'INST-002')"
                class="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-500 dark:hover:border-sky-400 bg-slate-50/70 dark:bg-slate-800/40 transition-colors">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-800 dark:text-slate-100">Kiran Reddy (Institute)</span>
                  <span class="text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300 font-semibold">INST-002</span>
                </div>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">student.reddy / student123</p>
              </button>
            </div>
            <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-2.5 flex items-center gap-1.5">
              <i class="ri-information-line"></i>
              <span>Administrators can also preview the portal using <code class="text-slate-600 dark:text-slate-300">admin / admin123</code>.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AuthPage implements OnInit {
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);

  usernameOrEmail = '';
  password = '';
  organizationCode = 'SCH-001';
  readonly showPassword = signal<boolean>(false);

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  fillDemo(user: string, pass: string, org: string): void {
    this.usernameOrEmail = user;
    this.password = pass;
    this.organizationCode = org;
    this.submitLogin();
  }

  submitLogin(): void {
    if (!this.usernameOrEmail.trim() || !this.password) return;
    this.authService.login(this.usernameOrEmail.trim(), this.password, this.organizationCode.trim() || undefined);
  }
}
