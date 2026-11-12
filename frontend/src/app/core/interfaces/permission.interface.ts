export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'export';

export interface UserPermissionItem {
  menuId: string;
  title: string;
  route: string | null;
  icon: string | null;
  moduleGroup: string;
  permissionCode: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}
