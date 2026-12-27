import { Injectable, signal, computed } from '@angular/core';

export interface TeacherPermissionItem {
  menuId: string;
  permissionCode: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

@Injectable({ providedIn: 'root' })
export class PermissionService {
  readonly permissions = signal<TeacherPermissionItem[]>([]);
  readonly hasLoaded = signal<boolean>(false);

  private readonly permMap = computed(() => {
    const map = new Map<string, TeacherPermissionItem>();
    for (const p of this.permissions()) {
      map.set(p.permissionCode, p);
    }
    return map;
  });

  setPermissions(perms: TeacherPermissionItem[]): void {
    this.permissions.set(perms || []);
    this.hasLoaded.set(true);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('tp_permissions', JSON.stringify(perms || []));
    }
  }

  loadPersistedPermissions(): void {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('tp_permissions');
    if (raw) {
      try {
        this.permissions.set(JSON.parse(raw));
        this.hasLoaded.set(true);
      } catch {}
    }
  }

  clearPermissions(): void {
    this.permissions.set([]);
    this.hasLoaded.set(false);
    if (typeof localStorage !== 'undefined') localStorage.removeItem('tp_permissions');
  }

  hasPermission(code: string, action: 'view' | 'create' | 'edit' | 'delete' | 'export' = 'view'): boolean {
    if (typeof localStorage !== 'undefined') {
      try {
        const u = JSON.parse(localStorage.getItem('tp_user') || 'null');
        if (u?.isSuperuser) return true;
      } catch {}
    }
    const item = this.permMap().get(code);
    if (!item) return !this.hasLoaded();
    switch (action) {
      case 'view': return item.canView;
      case 'create': return item.canCreate;
      case 'edit': return item.canEdit;
      case 'delete': return item.canDelete;
      case 'export': return item.canExport;
    }
  }

  canView(code: string): boolean { return this.hasPermission(code, 'view'); }
  canCreate(code: string): boolean { return this.hasPermission(code, 'create'); }
  canEdit(code: string): boolean { return this.hasPermission(code, 'edit'); }
  canExport(code: string): boolean { return this.hasPermission(code, 'export'); }
}
