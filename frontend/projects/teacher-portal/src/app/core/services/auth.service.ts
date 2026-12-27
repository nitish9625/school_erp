import { Injectable, signal, computed, inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { GraphQLService } from './graphql.service';
import { MenuService } from './menu.service';
import { PermissionService } from './permission.service';
import { LOGIN_TEACHER_MUTATION } from '../../graphql/teacher-portal.gql';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly apollo = inject(Apollo);
  private readonly graphql = inject(GraphQLService);
  private readonly injector = inject(Injector);
  private readonly permService = inject(PermissionService);

  private get menuService(): MenuService {
    return this.injector.get(MenuService);
  }

  readonly currentUser = signal<any | null>(null);
  readonly currentOrganization = signal<any | null>(null);
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isLoading = signal<boolean>(false);
  readonly loginError = signal<string | null>(null);

  constructor() {
    this.restoreSession();
  }

  private restoreSession(): void {
    if (typeof localStorage === 'undefined') return;
    const rawUser = localStorage.getItem('tp_user');
    const rawOrg = localStorage.getItem('tp_org');
    const token = localStorage.getItem('tp_token');

    if (rawUser && token) {
      try {
        this.currentUser.set(JSON.parse(rawUser));
        if (rawOrg) this.currentOrganization.set(JSON.parse(rawOrg));
        this.menuService.loadPersistedMenus();
        this.permService.loadPersistedPermissions();
        this.menuService.fetchTeacherMenusFromBackend();
      } catch {}
    }
  }

  login(usernameOrEmail: string, password: string, organizationCode?: string): void {
    this.isLoading.set(true);
    this.loginError.set(null);

    this.graphql.mutate<{ login: any }>(LOGIN_TEACHER_MUTATION, {
      usernameOrEmail,
      password,
      organizationCode: organizationCode || null,
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const payload = res?.login;
        if (payload?.success && payload?.token && payload?.user) {
          localStorage.setItem('tp_token', payload.token);
          localStorage.setItem('tp_user', JSON.stringify(payload.user));
          this.currentUser.set(payload.user);

          if (payload.organization) {
            localStorage.setItem('tp_org', JSON.stringify(payload.organization));
            localStorage.setItem('tp_org_id', String(payload.organization.id));
            this.currentOrganization.set(payload.organization);
          } else {
            localStorage.removeItem('tp_org');
            localStorage.removeItem('tp_org_id');
            this.currentOrganization.set(null);
          }

          if (payload.permissions) this.permService.setPermissions(payload.permissions);
          if (Array.isArray(payload.menus)) this.menuService.setMenus(payload.menus, true);
          this.menuService.fetchTeacherMenusFromBackend();

          const returnUrl = this.router.parseUrl(this.router.url).queryParams['returnUrl'];
          if (returnUrl && typeof returnUrl === 'string' && returnUrl.startsWith('/') && !returnUrl.startsWith('/auth')) {
            this.router.navigateByUrl(returnUrl);
          } else {
            this.router.navigate(['/dashboard']);
          }
        } else {
          this.loginError.set(payload?.message || 'Invalid credentials or access denied.');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.loginError.set(err?.message || 'Could not reach authentication server.');
      },
    });
  }

  logout(): void {
    this.currentUser.set(null);
    this.currentOrganization.set(null);
    this.menuService.clearMenus();
    this.permService.clearPermissions();
    this.apollo.client.clearStore().catch(() => {});
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('tp_token');
      localStorage.removeItem('tp_user');
      localStorage.removeItem('tp_org');
      localStorage.removeItem('tp_org_id');
    }
    this.router.navigate(['/auth']);
  }
}
