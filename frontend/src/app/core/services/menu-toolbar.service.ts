import { Injectable, signal } from '@angular/core';
import { TableToolbarConfig } from '../shared/data-table/data-table.interface';

export const DEFAULT_TOOLBAR_CONFIG: TableToolbarConfig = {
  showSearch: true,
  showAddButton: true,
  showViews: true,
  showColumnsToggle: true,
  showReports: true,
  showExport: true,
  showImport: true,
  showPrint: true,
  showRefresh: true,
  showMoreOptions: true,
  showArchivedFilter: true,
  showVisibilityFilter: true,
};

@Injectable({
  providedIn: 'root',
})
export class MenuToolbarService {
  // Registry of menu route or permission code to customized toolbar configs
  private readonly menuConfigs = signal<Record<string, TableToolbarConfig>>({
    '/school-setup/academic-sessions': {
      ...DEFAULT_TOOLBAR_CONFIG,
    },
    'school.academic_sessions.view': {
      ...DEFAULT_TOOLBAR_CONFIG,
    },
    '/school-setup/campuses': {
      ...DEFAULT_TOOLBAR_CONFIG,
    },
    'school.campuses.view': {
      ...DEFAULT_TOOLBAR_CONFIG,
    },
    '/school-setup/classes': {
      ...DEFAULT_TOOLBAR_CONFIG,
    },
    'school.classes.view': {
      ...DEFAULT_TOOLBAR_CONFIG,
    },
  });

  /**
   * Retrieve the effective toolbar configuration for a given route and/or permission code.
   */
  getToolbarConfig(route?: string, permissionCode?: string): TableToolbarConfig {
    const registry = this.menuConfigs();

    if (route) {
      const normalizedRoute = route.split('?')[0].replace(/\/$/, '') || '/';
      if (registry[normalizedRoute]) {
        return { ...DEFAULT_TOOLBAR_CONFIG, ...registry[normalizedRoute] };
      }
    }

    if (permissionCode && registry[permissionCode]) {
      return { ...DEFAULT_TOOLBAR_CONFIG, ...registry[permissionCode] };
    }

    return { ...DEFAULT_TOOLBAR_CONFIG };
  }

  /**
   * Register or override toolbar parts visibility for a specific menu route or permission code.
   */
  setToolbarConfig(routeOrCode: string, config: Partial<TableToolbarConfig>) {
    const key = routeOrCode.startsWith('/')
      ? routeOrCode.split('?')[0].replace(/\/$/, '') || '/'
      : routeOrCode;

    this.menuConfigs.update((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || DEFAULT_TOOLBAR_CONFIG),
        ...config,
      },
    }));
  }
}
