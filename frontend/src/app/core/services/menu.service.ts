import { Injectable, signal, computed, inject, Injector } from '@angular/core';
import { MenuItem, MenuGroup } from '../interfaces';
import { GraphQLService } from './graphql.service';
import { PermissionService } from './permission.service';
import { AuthService } from './auth.service';
import { MY_MENUS_QUERY } from '../../graphql';

export const DEFAULT_MENU: MenuItem[] = [];

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly graphql = inject(GraphQLService);
  private readonly permissionService = inject(PermissionService);
  private readonly injector = inject(Injector);

  private get authService(): AuthService {
    return this.injector.get(AuthService);
  }

  readonly isSidebarCollapsed = signal<boolean>(false);
  readonly activeSearchQuery = signal<string>('');
  readonly isLoading = signal<boolean>(false);

  // Raw menu tree loaded dynamically from backend
  readonly rawMenus = signal<MenuItem[]>([]);

  // Track expanded submenus dynamically by id (populated on menu load)
  private readonly expandedMenuIds = signal<Set<string | number>>(new Set());

  // Permission- and search-filtered menu tree
  readonly filteredMenu = computed<MenuItem[]>(() => {
    const rawList = this.rawMenus();
    const user = this.authService.currentUser();
    const userRole = user?.role?.name?.toLowerCase();
    const isSuperOrAdmin = user?.isSuperuser || user?.isOrgAdmin;
    const query = this.activeSearchQuery().toLowerCase().trim();
    const expandedSet = this.expandedMenuIds();

    return rawList
      .map((item) => {
        // Role check
        if (item.role && userRole && userRole !== item.role.toLowerCase() && !isSuperOrAdmin) {
          return null;
        }

        const isExpanded = expandedSet.has(item.id) || expandedSet.has(String(item.id)) || item.expanded;

        // Submenu handling
        if (item.subItems && item.subItems.length > 0) {
          const subItems = item.subItems.filter((sub) => {
            if (sub.role && userRole && userRole !== sub.role.toLowerCase() && !isSuperOrAdmin) {
              return false;
            }

            const permitted =
              isSuperOrAdmin ||
              !sub.permission ||
              this.permissionService.hasPermission(sub.permission);

            if (!permitted) return false;

            if (query) {
              const subText = (sub.label || sub.title || '').toLowerCase();
              const parentText = (item.label || item.title || '').toLowerCase();
              return subText.includes(query) || parentText.includes(query);
            }

            return true;
          });

          if (!subItems.length) return null;

          return { ...item, expanded: isExpanded, subItems };
        }

        // Single menu item
        const permitted =
          isSuperOrAdmin ||
          !item.permission ||
          this.permissionService.hasPermission(item.permission);

        if (!permitted) return null;

        const itemText = (item.label || item.title || '').toLowerCase();
        if (query && !itemText.includes(query)) {
          return null;
        }

        return { ...item, expanded: isExpanded };
      })
      .filter(Boolean) as MenuItem[];
  });

  // Backward compatibility alias for groupedMenus
  readonly groupedMenus = computed<MenuGroup[]>(() => {
    return [
      {
        groupName: 'Navigation',
        items: this.filteredMenu()
      }
    ];
  });

  constructor() {
    this.loadPersistedMenus();
    if (typeof window !== 'undefined' && localStorage.getItem('erp_token')) {
      this.fetchMyMenusFromBackend();
    }
    this.setupRealtimeSync();
  }

  private setupRealtimeSync() {
    if (typeof window === 'undefined') return;

    // Realtime update on tab focus (e.g. returning from Django Admin or role update)
    window.addEventListener('focus', () => {
      if (localStorage.getItem('erp_token')) {
        this.fetchMyMenusFromBackend();
      }
    });

    // Realtime background sync every 15s
    setInterval(() => {
      if (typeof document !== 'undefined' && !document.hidden && localStorage.getItem('erp_token')) {
        this.fetchMyMenusFromBackend();
      }
    }, 15000);
  }

  toggleSubmenu(item: MenuItem) {
    this.expandedMenuIds.update((set) => {
      const newSet = new Set(set);
      const strId = String(item.id);
      if (newSet.has(item.id) || newSet.has(strId)) {
        newSet.delete(item.id);
        newSet.delete(strId);
      } else {
        newSet.add(item.id);
        newSet.add(strId);
      }
      return newSet;
    });
  }

  setMenus(backendMenus: any[]) {
    if (!backendMenus) return;

    const formatted: MenuItem[] = backendMenus.map((m) => this.normalizeMenuItem(m));
    this.rawMenus.set(formatted);

    // Dynamically auto-expand any parent menus that have subitems or expanded=true
    const expandedIds = new Set<string | number>();
    const collectExpanded = (items: MenuItem[]) => {
      for (const item of items) {
        if (item.subItems && item.subItems.length > 0) {
          expandedIds.add(item.id);
          expandedIds.add(String(item.id));
          collectExpanded(item.subItems);
        } else if (item.expanded) {
          expandedIds.add(item.id);
          expandedIds.add(String(item.id));
        }
      }
    };
    collectExpanded(formatted);
    this.expandedMenuIds.set(expandedIds);

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('erp_menus_tree', JSON.stringify(formatted));
    }
  }

  private normalizeMenuItem(raw: any): MenuItem {
    const subs = (raw.subItems || raw.children || []).map((sub: any) =>
      this.normalizeMenuItem(sub)
    );

    let link = raw.link || raw.route || undefined;
    let queryParams: Record<string, string> | undefined = raw.queryParams;
    const label = raw.label || raw.title || '';
    const perm = raw.permission || raw.permissionCode || '';

    if (link && link.includes('?')) {
      const parts = link.split('?');
      link = parts[0];
      if (!queryParams) {
        queryParams = {};
        const searchParams = new URLSearchParams(parts[1]);
        searchParams.forEach((val, key) => {
          queryParams![key] = val;
        });
      }
    }

    return {
      id: raw.id,
      label: label || 'Untitled',
      icon: raw.icon || 'ri-circle-line',
      link: link,
      queryParams: queryParams,
      expanded: raw.expanded ?? false,
      prentId: raw.prentId ?? raw.parentId ?? 0,
      role: raw.role || undefined,
      permission: perm || undefined,
      subItems: subs.length > 0 ? subs : undefined,
      moduleGroup: raw.moduleGroup,
      badgeText: raw.badgeText,
      badgeColor: raw.badgeColor,
    };
  }

  loadPersistedMenus() {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('erp_menus_tree');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          this.setMenus(parsed);
          return;
        }
      } catch (e) {
        console.error('Error loading persisted menus:', e);
      }
    }
  }

  fetchMyMenusFromBackend() {
    if (typeof localStorage === 'undefined' || !localStorage.getItem('erp_token')) return;

    this.isLoading.set(true);
    this.graphql.query<{ myMenus: any[] }>(MY_MENUS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res?.myMenus) {
          this.setMenus(res.myMenus);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        console.warn('Could not fetch menus from backend; falling back to persisted menus.', err);
      }
    });
  }

  clearMenus() {
    this.rawMenus.set([]);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('erp_menus_tree');
    }
  }

  toggleSidebar() {
    this.isSidebarCollapsed.update((v) => !v);
  }

  setSearchQuery(q: string) {
    this.activeSearchQuery.set(q);
  }
}
