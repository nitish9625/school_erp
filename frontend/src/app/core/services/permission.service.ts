import { Injectable, signal, computed } from '@angular/core';
import { UserPermissionItem, PermissionAction } from '../interfaces';

@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  // Reactive matrix of permissions
  readonly permissions = signal<UserPermissionItem[]>([]);

  // Lookup map for fast checking
  private readonly permissionMap = computed(() => {
    const map = new Map<string, UserPermissionItem>();
    for (const p of this.permissions()) {
      map.set(p.permissionCode, p);
    }
    return map;
  });

  setPermissions(perms: UserPermissionItem[]) {
    this.permissions.set(perms);
    localStorage.setItem('erp_permissions', JSON.stringify(perms));
  }

  loadPersistedPermissions() {
    const raw = localStorage.getItem('erp_permissions');
    if (raw) {
      try {
        this.permissions.set(JSON.parse(raw));
      } catch (e) {
        console.error('Error loading cached permissions:', e);
      }
    }
  }

  clearPermissions() {
    this.permissions.set([]);
    localStorage.removeItem('erp_permissions');
  }

  /**
   * Check if user has permission for a specific module and action
   */
  hasPermission(permissionCode: string, action: PermissionAction = 'view'): boolean {
    if (typeof localStorage !== 'undefined') {
      const rawUser = localStorage.getItem('erp_user');
      if (rawUser) {
        try {
          const user = JSON.parse(rawUser);
          if (user?.isSuperuser || user?.isOrgAdmin) {
            return true;
          }
        } catch {}
      }
    }

    const item = this.permissionMap().get(permissionCode);
    if (!item) {
      // If module is not restricted in permission matrix, permit by default
      return true;
    }

    switch (action) {
      case 'view':
        return item.canView;
      case 'create':
        return item.canCreate;
      case 'edit':
        return item.canEdit;
      case 'delete':
        return item.canDelete;
      case 'export':
        return item.canExport;
      default:
        return false;
    }
  }

  canView(code: string): boolean {
    return this.hasPermission(code, 'view');
  }

  canCreate(code: string): boolean {
    return this.hasPermission(code, 'create');
  }

  canEdit(code: string): boolean {
    return this.hasPermission(code, 'edit');
  }

  canDelete(code: string): boolean {
    return this.hasPermission(code, 'delete');
  }

  canExport(code: string): boolean {
    return this.hasPermission(code, 'export');
  }
}
