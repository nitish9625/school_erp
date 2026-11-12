import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GraphQLService, MenuService } from '../../../core/services';
import { OrganizationGroup, RoleMenuPermission } from '../../../core/interfaces';
import {
  GET_GROUP_BY_ID_QUERY,
  GET_ORGANIZATION_AVAILABLE_MENUS_QUERY,
  BATCH_UPDATE_ROLE_PERMISSIONS_MUTATION,
} from '../../../graphql';

export interface MenuPermissionState {
  menuId: string;
  title: string;
  route: string;
  icon?: string;
  moduleGroup: string;
  parentId?: string | null;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

export interface HierarchicalMenuItem {
  parent: MenuPermissionState;
  submenus: MenuPermissionState[];
}

export interface MenuGroupCategory {
  category: string;
  items: HierarchicalMenuItem[];
}

@Component({
  selector: 'app-edit-permissions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './edit-permissions.html',
})
export class EditPermissionsPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly graphql = inject(GraphQLService);
  private readonly menuService = inject(MenuService);

  readonly groupId = signal<string>('');
  readonly group = signal<OrganizationGroup | null>(null);
  readonly menuPermissionsList = signal<MenuPermissionState[]>([]);

  readonly searchQuery = signal<string>('');
  readonly isLoading = signal<boolean>(true);
  readonly isSaving = signal<boolean>(false);
  readonly saveSuccess = signal<boolean>(false);
  readonly errorMessage = signal<string>('');

  // Hierarchical grouped menus (Categories -> Main Menus -> Submenus)
  readonly groupedMenus = computed<MenuGroupCategory[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const list = this.menuPermissionsList();
    if (!list.length) return [];

    const menuIdMap = new Map<string, MenuPermissionState>();
    for (const m of list) {
      menuIdMap.set(m.menuId, m);
    }

    // Identify main parents vs submenus
    const childrenMap = new Map<string, MenuPermissionState[]>();
    const topLevelMenus: MenuPermissionState[] = [];

    for (const m of list) {
      if (m.parentId && menuIdMap.has(m.parentId)) {
        if (!childrenMap.has(m.parentId)) {
          childrenMap.set(m.parentId, []);
        }
        childrenMap.get(m.parentId)!.push(m);
      } else {
        topLevelMenus.push(m);
      }
    }

    // Group by category (moduleGroup)
    const categoryMap = new Map<string, HierarchicalMenuItem[]>();

    for (const top of topLevelMenus) {
      const category = top.moduleGroup || 'General';
      const allSubmenus = childrenMap.get(top.menuId) || [];

      // Filter by search query if specified
      let matchesSearch = true;
      let matchingSubmenus = allSubmenus;

      if (q) {
        const topMatches =
          top.title.toLowerCase().includes(q) ||
          top.route.toLowerCase().includes(q) ||
          category.toLowerCase().includes(q);

        const filteredSubs = allSubmenus.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.route.toLowerCase().includes(q)
        );

        if (topMatches) {
          matchingSubmenus = allSubmenus;
        } else if (filteredSubs.length > 0) {
          matchingSubmenus = filteredSubs;
        } else {
          matchesSearch = false;
        }
      }

      if (matchesSearch) {
        if (!categoryMap.has(category)) {
          categoryMap.set(category, []);
        }
        categoryMap.get(category)!.push({
          parent: top,
          submenus: matchingSubmenus,
        });
      }
    }

    return Array.from(categoryMap.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  });

  // Summary counts
  readonly totalMenusCount = computed(() => this.menuPermissionsList().length);
  readonly visibleMenusCount = computed(
    () => this.menuPermissionsList().filter((m) => m.canView).length
  );

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.groupId.set(id);
      this.loadGroupAndMenus(id);
    } else {
      this.router.navigate(['/group']);
    }
  }

  loadGroupAndMenus(id: string): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.graphql
      .query<{ groupById: OrganizationGroup }>(GET_GROUP_BY_ID_QUERY, { id })
      .subscribe({
        next: (groupRes) => {
          if (!groupRes?.groupById) {
            this.isLoading.set(false);
            this.errorMessage.set('Group not found.');
            return;
          }

          const groupData = groupRes.groupById;
          this.group.set(groupData);

          const orgId = groupData.organization?.id;
          this.loadAvailableMenusForOrg(orgId, groupData.menuPermissions || []);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Error fetching group:', err);
          this.errorMessage.set('Failed to load group details.');
        },
      });
  }

  private loadAvailableMenusForOrg(
    orgId: string | undefined,
    existingPermissions: RoleMenuPermission[]
  ): void {
    this.graphql
      .query<{ organizationAvailableMenus: any[] }>(
        GET_ORGANIZATION_AVAILABLE_MENUS_QUERY,
        { organizationId: orgId }
      )
      .subscribe({
        next: (menusRes) => {
          this.isLoading.set(false);
          const availableMenus = menusRes?.organizationAvailableMenus || [];

          // Build quick lookup map of existing permissions
          const permMap = new Map<string, RoleMenuPermission>();
          for (const p of existingPermissions) {
            if (p.menu?.id) {
              permMap.set(String(p.menu.id), p);
            }
          }

          // Map available menus into state with parentId preserved
          const states: MenuPermissionState[] = availableMenus.map((m) => {
            const existing = permMap.get(String(m.id));
            const pId = m.parentId
              ? String(m.parentId)
              : m.prentId && Number(m.prentId) > 0
              ? String(m.prentId)
              : null;

            return {
              menuId: String(m.id),
              title: m.title,
              route: m.route || '',
              icon: m.icon || 'ri-apps-line',
              moduleGroup: m.moduleGroup || 'General',
              parentId: pId,
              canView: existing ? existing.canView : false,
              canCreate: existing ? existing.canCreate : false,
              canEdit: existing ? existing.canEdit : false,
              canDelete: existing ? existing.canDelete : false,
              canExport: existing ? existing.canExport : false,
            };
          });

          this.menuPermissionsList.set(states);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Error fetching available menus:', err);
          this.errorMessage.set('Could not load organization menus.');
        },
      });
  }

  // Toggle handlers for granular permissions
  toggleCanView(item: MenuPermissionState): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        m.menuId === item.menuId ? { ...m, canView: !m.canView } : m
      )
    );
  }

  toggleCanCreate(item: MenuPermissionState): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        m.menuId === item.menuId ? { ...m, canCreate: !m.canCreate } : m
      )
    );
  }

  toggleCanEdit(item: MenuPermissionState): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        m.menuId === item.menuId ? { ...m, canEdit: !m.canEdit } : m
      )
    );
  }

  toggleCanDelete(item: MenuPermissionState): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        m.menuId === item.menuId ? { ...m, canDelete: !m.canDelete } : m
      )
    );
  }

  toggleCanExport(item: MenuPermissionState): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        m.menuId === item.menuId ? { ...m, canExport: !m.canExport } : m
      )
    );
  }

  // Quick toggle all actions for a specific menu
  toggleFullAccessForMenu(item: MenuPermissionState): void {
    const allOn =
      item.canView &&
      item.canCreate &&
      item.canEdit &&
      item.canDelete &&
      item.canExport;

    const nextState = !allOn;
    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        m.menuId === item.menuId
          ? {
              ...m,
              canView: nextState,
              canCreate: nextState,
              canEdit: nextState,
              canDelete: nextState,
              canExport: nextState,
            }
          : m
      )
    );
  }

  // Toggle all submenus visibility under a parent main menu
  toggleSubmenusVisibility(item: HierarchicalMenuItem): void {
    const subIds = new Set(item.submenus.map((s) => s.menuId));
    const allVisible = item.submenus.every((s) => s.canView);
    const targetState = !allVisible;

    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        subIds.has(m.menuId) ? { ...m, canView: targetState } : m
      )
    );
  }

  // Toggle all permissions for main menu and all its submenus
  toggleFullAccessForTree(item: HierarchicalMenuItem): void {
    const allTargetIds = new Set([
      item.parent.menuId,
      ...item.submenus.map((s) => s.menuId),
    ]);

    const isFullyGranted =
      item.parent.canView &&
      item.parent.canCreate &&
      item.submenus.every((s) => s.canView && s.canCreate && s.canEdit);

    const targetState = !isFullyGranted;

    this.menuPermissionsList.update((list) =>
      list.map((m) =>
        allTargetIds.has(m.menuId)
          ? {
              ...m,
              canView: targetState,
              canCreate: targetState,
              canEdit: targetState,
              canDelete: targetState,
              canExport: targetState,
            }
          : m
      )
    );
  }

  // Bulk visibility helpers
  showAllMenus(): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) => ({ ...m, canView: true }))
    );
  }

  hideAllMenus(): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) => ({ ...m, canView: false }))
    );
  }

  grantAllPermissions(): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) => ({
        ...m,
        canView: true,
        canCreate: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
      }))
    );
  }

  clearAllPermissions(): void {
    this.menuPermissionsList.update((list) =>
      list.map((m) => ({
        ...m,
        canView: false,
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canExport: false,
      }))
    );
  }

  savePermissions(): void {
    this.isSaving.set(true);
    this.errorMessage.set('');
    this.saveSuccess.set(false);

    const payload = this.menuPermissionsList().map((m) => ({
      menuId: m.menuId,
      canView: m.canView,
      canCreate: m.canCreate,
      canEdit: m.canEdit,
      canDelete: m.canDelete,
      canExport: m.canExport,
    }));

    this.graphql
      .mutate<{ batchUpdateRolePermissions: any[] }>(
        BATCH_UPDATE_ROLE_PERMISSIONS_MUTATION,
        {
          roleId: this.groupId(),
          permissions: payload,
        }
      )
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.saveSuccess.set(true);
          // Refresh user menus reactively so sidebars update without reload
          this.menuService.fetchMyMenusFromBackend();
          setTimeout(() => this.saveSuccess.set(false), 3500);
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(
            err.message || 'Failed to save menu permissions.'
          );
        },
      });
  }
}
