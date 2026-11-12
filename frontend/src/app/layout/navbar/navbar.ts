import { Component, computed, inject, signal } from '@angular/core';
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
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());
  readonly isSchool = computed(() => this.currentOrg()?.orgType === 'SCHOOL');
  readonly isFullscreen = signal<boolean>(false);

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
