import { Component, computed, inject, OnInit, ViewChild, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MenuService, StudentMenuItem } from '../../core/services/menu.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <aside class="app-sidebar" [class.w-64]="!menuService.isSidebarCollapsed()" [class.w-20]="menuService.isSidebarCollapsed()">
      <!-- Branding -->
      <div class="app-sidebar-header" [class.px-2]="menuService.isSidebarCollapsed()" [class.justify-center]="menuService.isSidebarCollapsed()">
        @if (!menuService.isSidebarCollapsed()) {
          <div class="flex items-center gap-3 overflow-hidden">
            <a routerLink="/dashboard" class="app-sidebar-logo-tile" title="Student Portal Home">
              <i class="ri-graduation-cap-fill text-xl"></i>
            </a>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="app-sidebar-brand-title">EduERP</span>
                <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900 leading-none">
                  Student
                </span>
              </div>
              <span class="app-sidebar-brand-subtitle" [title]="currentOrg()?.name || 'Student Portal'">
                {{ currentOrg()?.name || 'Student Portal' }}
              </span>
            </div>
          </div>
          <button (click)="menuService.toggleSidebar()" class="app-sidebar-toggle-btn" title="Collapse sidebar">
            <i class="ri-menu-fold-line text-lg"></i>
          </button>
        } @else {
          <button (click)="menuService.toggleSidebar()" class="app-sidebar-logo-tile cursor-pointer group" title="Expand sidebar">
            <i class="ri-graduation-cap-fill text-xl group-hover:hidden"></i>
            <i class="ri-menu-unfold-line text-xl hidden group-hover:block"></i>
          </button>
        }
      </div>

      <!-- Quick Navigation Search -->
      @if (!menuService.isSidebarCollapsed()) {
        <div class="app-sidebar-search-container">
          <div class="app-sidebar-search-box">
            <i class="ri-search-2-line app-sidebar-search-icon"></i>
            <input
              #searchInput
              type="text"
              [value]="menuService.activeSearchQuery()"
              (input)="onSearch($event)"
              placeholder="Jump to module..."
              class="app-sidebar-search-input"
            />
            @if (menuService.activeSearchQuery()) {
              <button (click)="clearSearch()" class="app-sidebar-search-clear" title="Clear">
                <i class="ri-close-line"></i>
              </button>
            } @else {
              <span class="app-sidebar-search-badge">⌘K</span>
            }
          </div>
        </div>
      }

      <!-- Menu Scroll Area -->
      <div class="flex-1 overflow-y-auto px-2.5 py-2 space-y-1">
        @if (!menuService.isSidebarCollapsed()) {
          <div class="app-sidebar-section-label">
            {{ menuService.activeSearchQuery() ? 'Filtered Modules' : 'Student Portal' }}
          </div>
        }

        @for (item of filteredMenus(); track item.id) {
          @if (item.subItems && item.subItems.length > 0) {
            <div class="space-y-0.5">
              <button type="button" (click)="toggleSubmenu(item)" class="w-full app-sidebar-item group" [class.app-sidebar-item-active]="isItemActive(item)">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="app-sidebar-icon-box" [class.app-sidebar-icon-box-active]="isItemActive(item)">
                    <i [class]="item.icon || 'ri-folder-line'"></i>
                  </div>
                  @if (!menuService.isSidebarCollapsed()) {
                    <span class="truncate">{{ item.label }}</span>
                  }
                </div>
                @if (!menuService.isSidebarCollapsed()) {
                  <i class="ri-arrow-down-s-line text-sm transition-transform duration-200 opacity-60 group-hover:opacity-100" [class.-rotate-90]="!item.expanded"></i>
                }
              </button>

              @if (item.expanded && !menuService.isSidebarCollapsed()) {
                <div class="app-sidebar-tree-container">
                  @for (sub of item.subItems; track sub.id) {
                    <a [routerLink]="sub.link || '/dashboard'" class="app-sidebar-subitem group" [class.app-sidebar-subitem-active]="isSubActive(sub)">
                      <span class="app-sidebar-bullet" [class.app-sidebar-bullet-active]="isSubActive(sub)"></span>
                      <i [class]="sub.icon || 'ri-file-line'" class="text-xs opacity-75 group-hover:opacity-100"></i>
                      <span class="truncate flex-1">{{ sub.label }}</span>
                    </a>
                  }
                </div>
              }
            </div>
          } @else {
            <a [routerLink]="item.link || '/dashboard'" class="app-sidebar-item group" [class.app-sidebar-item-active]="isItemActive(item)">
              <div class="flex items-center gap-3 min-w-0">
                <div class="app-sidebar-icon-box" [class.app-sidebar-icon-box-active]="isItemActive(item)">
                  <i [class]="item.icon || 'ri-dashboard-line'"></i>
                </div>
                @if (!menuService.isSidebarCollapsed()) {
                  <span class="truncate">{{ item.label }}</span>
                }
              </div>
            </a>
          }
        }
      </div>

      <!-- Footer -->
      <div class="app-sidebar-footer">
        @if (!menuService.isSidebarCollapsed()) {
          <div class="app-sidebar-system-card">
            <div class="flex items-center gap-2 min-w-0">
              <span class="relative flex h-2 w-2 flex-shrink-0">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <div class="min-w-0">
                <p class="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate leading-none">
                  Session 2026-27
                </p>
                <p class="text-[9px] text-slate-400 truncate mt-0.5 leading-none">
                  Student Portal Active
                </p>
              </div>
            </div>
          </div>
        }
      </div>
    </aside>
  `,
})
export class Sidebar implements OnInit {
  readonly menuService = inject(MenuService);
  readonly authService = inject(AuthService);
  readonly router = inject(Router);
  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  readonly currentOrg = computed(() => this.authService.currentOrganization());
  readonly filteredMenus = computed(() => this.menuService.filteredMenu());

  ngOnInit(): void {
    this.menuService.fetchStudentMenusFromBackend();
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboard(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.menuService.isSidebarCollapsed()) this.menuService.toggleSidebar();
      setTimeout(() => this.searchInput?.nativeElement.focus(), 60);
    } else if (event.key === 'Escape' && this.menuService.activeSearchQuery()) {
      this.clearSearch();
    }
  }

  onSearch(e: Event): void { this.menuService.setSearchQuery((e.target as HTMLInputElement).value); }
  clearSearch(): void {
    this.menuService.setSearchQuery('');
    if (this.searchInput) this.searchInput.nativeElement.value = '';
  }

  toggleSubmenu(item: StudentMenuItem): void {
    if (this.menuService.isSidebarCollapsed()) this.menuService.toggleSidebar();
    this.menuService.toggleSubmenu(item);
  }

  isItemActive(item: StudentMenuItem): boolean {
    const path = this.router.url.split('?')[0];
    if (item.subItems?.length) return item.subItems.some((s) => this.isSubActive(s));
    return item.link === path;
  }

  isSubActive(sub: StudentMenuItem): boolean {
    const path = this.router.url.split('?')[0];
    return sub.link === path;
  }
}
