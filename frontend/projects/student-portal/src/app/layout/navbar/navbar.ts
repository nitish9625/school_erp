import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <header class="sticky top-0 z-30 flex items-center justify-between h-20 px-6 bg-white/90 dark:bg-[#111726]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors duration-200">
      <a routerLink="/profile" class="flex items-center gap-3 group hover:opacity-90 transition-all cursor-pointer">
        <div class="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20 group-hover:scale-105 transition-transform">
          <i class="ri-graduation-cap-line text-lg"></i>
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-sm font-bold text-slate-900 dark:text-white tracking-tight group-hover:text-blue-600 dark:group-hover:text-blue-400">
              {{ currentOrg()?.name || 'Delhi Public School' }}
            </span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
              {{ currentOrg()?.code || 'STUDENT' }}
            </span>
          </div>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            {{ currentOrg()?.affiliationBoard || 'Student Companion' }} • <span class="text-blue-600 dark:text-blue-400 font-semibold group-hover:underline">Digital ID &amp; Profile ↗</span>
          </p>
        </div>
      </a>

      <div class="flex items-center gap-3">
        <button
          id="theme-toggle-btn"
          type="button"
          (click)="themeService.toggleTheme()"
          [title]="themeService.isDarkMode() ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          class="flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
        >
          <i [class]="themeService.isDarkMode() ? 'ri-sun-line text-base' : 'ri-moon-line text-base'"></i>
        </button>

        <!-- User Account Dropdown Trigger -->
        <div class="relative pl-2 border-l border-slate-200 dark:border-slate-800">
          <button
            id="user-menu-trigger"
            type="button"
            (click)="toggleMenu($event)"
            [attr.aria-expanded]="isMenuOpen()"
            aria-haspopup="menu"
            class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div class="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs ring-2 ring-blue-500/20">
              {{ initials() }}
            </div>
            <div class="hidden sm:block text-left">
              <p class="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                {{ fullName() }}
              </p>
              <p class="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                {{ user()?.role?.name || 'Student' }}
              </p>
            </div>
            <i
              class="ri-arrow-down-s-line text-slate-400 text-base transition-transform duration-200"
              [class.rotate-180]="isMenuOpen()"
            ></i>
          </button>

          <!-- Dropdown Menu -->
          @if (isMenuOpen()) {
            <div
              id="user-menu-dropdown"
              role="menu"
              class="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-xl py-2 z-50"
            >
              <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {{ initials() }}
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-bold text-slate-900 dark:text-white truncate">{{ fullName() }}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ user()?.email || user()?.username }}</p>
                  </div>
                </div>
                <div class="mt-2.5 flex items-center justify-between text-[11px]">
                  <span class="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300 font-semibold">
                    {{ user()?.role?.name || 'Student' }}
                  </span>
                  <span class="text-slate-400 truncate max-w-[140px]">{{ currentOrg()?.code }}</span>
                </div>
              </div>

              <div class="py-1.5">
                <a
                  routerLink="/profile"
                  (click)="closeMenu()"
                  role="menuitem"
                  class="flex items-center gap-3 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                >
                  <i class="ri-id-card-line text-base text-blue-600 dark:text-sky-400"></i>
                  <span>My Profile &amp; Digital ID Card</span>
                </a>
                <a
                  routerLink="/documents"
                  (click)="closeMenu()"
                  role="menuitem"
                  class="flex items-center gap-3 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                >
                  <i class="ri-download-2-line text-base text-blue-600 dark:text-sky-400"></i>
                  <span>Admit Card &amp; Documents</span>
                </a>
                <a
                  routerLink="/fees"
                  (click)="closeMenu()"
                  role="menuitem"
                  class="flex items-center gap-3 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                >
                  <i class="ri-receipt-line text-base text-blue-600 dark:text-sky-400"></i>
                  <span>Fees &amp; Receipts</span>
                </a>
                <a
                  routerLink="/report-card"
                  (click)="closeMenu()"
                  role="menuitem"
                  class="flex items-center gap-3 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                >
                  <i class="ri-award-line text-base text-blue-600 dark:text-sky-400"></i>
                  <span>Report Card &amp; Results</span>
                </a>
              </div>

              <div class="border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1">
                <button
                  type="button"
                  (click)="themeService.toggleTheme()"
                  role="menuitem"
                  class="w-full flex items-center justify-between px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span class="flex items-center gap-3">
                    <i [class]="themeService.isDarkMode() ? 'ri-sun-line text-base text-amber-400' : 'ri-moon-line text-base text-slate-500'"></i>
                    <span>{{ themeService.isDarkMode() ? 'Switch to Light Mode' : 'Switch to Dark Mode' }}</span>
                  </span>
                </button>
                <button
                  type="button"
                  (click)="logout()"
                  role="menuitem"
                  class="w-full flex items-center gap-3 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <i class="ri-logout-box-r-line text-base"></i>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </header>
  `,
})
export class Navbar {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);

  readonly isMenuOpen = signal<boolean>(false);
  readonly currentOrg = computed(() => this.authService.currentOrganization());
  readonly user = computed(() => this.authService.currentUser());
  readonly fullName = computed(() => {
    const u = this.user();
    return `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || u?.username || 'Student';
  });
  readonly initials = computed(() => {
    const f = this.user()?.firstName?.[0] || 'S';
    const l = this.user()?.lastName?.[0] || '';
    return `${f}${l}`.toUpperCase();
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isMenuOpen() && !this.hostRef.nativeElement.contains(event.target as Node)) {
      this.isMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isMenuOpen.set(false);
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.isMenuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  logout(): void {
    this.closeMenu();
    this.authService.logout();
  }
}
