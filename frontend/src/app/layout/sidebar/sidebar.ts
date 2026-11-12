import { Component, computed, inject, OnInit, ViewChild, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MenuService, AuthService } from '../../core/services';
import { Icon } from '../../core/shared';
import { MenuItem } from '../../core/interfaces';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, Icon],
  templateUrl: './sidebar.html'
})
export class Sidebar implements OnInit {
  readonly menuService = inject(MenuService);
  readonly authService = inject(AuthService);
  readonly router = inject(Router);

  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  ngOnInit() {
    this.menuService.fetchMyMenusFromBackend();
  }

  readonly currentOrg = computed(() => this.authService.currentOrganization());
  readonly isSchool = computed(() => this.currentOrg()?.orgType === 'SCHOOL');
  readonly filteredMenus = computed(() => this.menuService.filteredMenu());

  @HostListener('window:keydown', ['$event'])
  handleKeyboard(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.menuService.isSidebarCollapsed()) {
        this.menuService.toggleSidebar();
      }
      setTimeout(() => this.searchInput?.nativeElement.focus(), 60);
    } else if (event.key === 'Escape' && this.menuService.activeSearchQuery()) {
      this.clearSearch();
    }
  }

  onSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    this.menuService.setSearchQuery(input.value);
  }

  clearSearch() {
    this.menuService.setSearchQuery('');
    if (this.searchInput) {
      this.searchInput.nativeElement.value = '';
      this.searchInput.nativeElement.focus();
    }
  }

  toggleSubmenu(item: MenuItem) {
    if (this.menuService.isSidebarCollapsed()) {
      this.menuService.toggleSidebar();
    }
    this.menuService.toggleSubmenu(item);
  }

  isItemActive(item: MenuItem): boolean {
    const currentUrl = this.router.url;
    const currentPath = currentUrl.split('?')[0];

    if (item.link) {
      if (item.queryParams && Object.keys(item.queryParams).length > 0) {
        if (item.link === currentPath) {
          const parsed = this.router.parseUrl(currentUrl);
          return Object.entries(item.queryParams).every(([k, v]) => parsed.queryParams[k] === String(v));
        }
      } else if (item.link === currentPath) {
        return true;
      }
    }

    if (item.subItems?.length) {
      return item.subItems.some((sub) => this.isSubItemActive(sub));
    }

    return false;
  }

  isSubItemActive(sub: MenuItem): boolean {
    const currentUrl = this.router.url;
    const currentPath = currentUrl.split('?')[0];
    if (!sub.link) return false;

    if (sub.queryParams && Object.keys(sub.queryParams).length > 0) {
      if (sub.link !== currentPath) return false;
      const parsed = this.router.parseUrl(currentUrl);
      return Object.entries(sub.queryParams).every(([k, v]) => parsed.queryParams[k] === String(v));
    }

    return sub.link === currentPath;
  }

  isRemixIcon(icon?: string | null): boolean {
    return !!icon && icon.startsWith('ri-');
  }

  isNewSubGroup(subItems: MenuItem[], index: number): boolean {
    const currentGroup = subItems[index]?.moduleGroup;
    if (!currentGroup) return false;
    if (index === 0) return true;
    const prevGroup = subItems[index - 1]?.moduleGroup;
    return currentGroup !== prevGroup;
  }
}

