import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService, ThemeService } from '../../core/services';
import { Icon } from '../../core/shared';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, Icon],
  templateUrl: './navbar.html'
})
export class Navbar {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());
  readonly isSchool = computed(() => this.currentOrg()?.orgType === 'SCHOOL');
  readonly isFullscreen = signal<boolean>(false);
  readonly isMenuOpen = signal<boolean>(false);

  readonly fullName = computed(() => {
    const u = this.authService.currentUser();
    return `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || u?.username || 'User';
  });

  readonly initials = computed(() => {
    const u = this.authService.currentUser();
    const f = u?.firstName?.[0] || u?.username?.[0] || 'U';
    const l = u?.lastName?.[0] || '';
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

  toggleFullscreen() {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      this.isFullscreen.set(true);
    } else {
      document.exitFullscreen().catch(() => {});
      this.isFullscreen.set(false);
    }
  }
}
