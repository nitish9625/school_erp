import { Injectable, signal, computed, inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { User, LoginInput, AuthPayload, Organization } from '../interfaces';
import { GraphQLService } from './graphql.service';
import { MenuService } from './menu.service';
import { PermissionService } from './permission.service';
import { LOGIN_MUTATION, ME_QUERY, MY_PERMISSIONS_QUERY } from '../../graphql';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly router = inject(Router);
  private readonly graphql = inject(GraphQLService);
  private readonly injector = inject(Injector);
  private readonly permService = inject(PermissionService);

  private get menuService(): MenuService {
    return this.injector.get(MenuService);
  }


  readonly currentUser = signal<User | null>(null);
  readonly currentOrganization = signal<Organization | null>(null);
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isLoading = signal<boolean>(false);
  readonly loginError = signal<string | null>(null);

  constructor() {
    this.restoreSession();
  }

  private restoreSession() {
    const rawUser = localStorage.getItem('erp_user');
    const rawOrg = localStorage.getItem('erp_org');
    const token = localStorage.getItem('erp_token');

    if (rawUser && token) {
      try {
        this.currentUser.set(JSON.parse(rawUser));
        if (rawOrg) {
          this.currentOrganization.set(JSON.parse(rawOrg));
        }
        this.menuService.loadPersistedMenus();
        this.permService.loadPersistedPermissions();
        this.menuService.fetchMyMenusFromBackend();
        return;
      } catch (e) {
        console.error('Failed to parse cached session:', e);
      }
    }
  }

  login(credentials: LoginInput) {
    this.isLoading.set(true);
    this.loginError.set(null);

    this.graphql.mutate<{ login: AuthPayload }>(LOGIN_MUTATION, {
      usernameOrEmail: credentials.usernameOrEmail,
      password: credentials.password,
      organizationCode: credentials.organizationCode || null
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const payload = res?.login;

        if (payload && payload.success && payload.token && payload.user) {
          this.handleSuccessfulAuth(payload);
          const parsedUrl = this.router.parseUrl(this.router.url);
          const returnUrl = parsedUrl.queryParams['returnUrl'];
          if (returnUrl && typeof returnUrl === 'string' && returnUrl.startsWith('/') && !returnUrl.startsWith('/auth')) {
            this.router.navigateByUrl(returnUrl);
          } else {
            this.router.navigate(['/']);
          }
        } else {
          this.loginError.set(payload?.message || 'Invalid credentials or organization access denied.');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.loginError.set('Could not connect to authentication server. Please check backend.');
        console.error('Login GraphQL error:', err);
      }
    });
  }

  private handleSuccessfulAuth(payload: AuthPayload) {
    if (payload.token) {
      localStorage.setItem('erp_token', payload.token);
    }
    if (payload.user) {
      this.currentUser.set(payload.user);
      localStorage.setItem('erp_user', JSON.stringify(payload.user));
    }
    if (payload.organization) {
      this.currentOrganization.set(payload.organization);
      localStorage.setItem('erp_org', JSON.stringify(payload.organization));
      localStorage.setItem('erp_org_id', String(payload.organization.id));
    } else {
      this.currentOrganization.set(null);
      localStorage.removeItem('erp_org');
      localStorage.removeItem('erp_org_id');
    }
    if (payload.menus) {
      this.menuService.setMenus(payload.menus);
    }
    this.menuService.fetchMyMenusFromBackend();
    if (payload.permissions) {
      this.permService.setPermissions(payload.permissions);
    }
  }

  updateOrganization(org: Organization) {
    this.currentOrganization.set(org);
    localStorage.setItem('erp_org', JSON.stringify(org));
    localStorage.setItem('erp_org_id', String(org.id));
  }


  logout() {
    this.currentUser.set(null);
    this.currentOrganization.set(null);
    this.menuService.clearMenus();
    this.permService.clearPermissions();
    localStorage.removeItem('erp_user');
    localStorage.removeItem('erp_org');
    localStorage.removeItem('erp_org_id');
    localStorage.removeItem('erp_token');
    this.router.navigate(['/auth']);
  }
}
