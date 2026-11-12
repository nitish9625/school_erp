export interface PermissionItem {
  id: string;
  name: string;
  codename: string;
}

export interface PermissionCategory {
  category: string;
  permissions: PermissionItem[];
}

export interface RoleMenuPermission {
  id?: string;
  menu: {
    id: string;
    title: string;
    route?: string;
    moduleGroup?: string;
    icon?: string;
  };
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

export interface OrganizationGroup {
  id: string;
  name: string;
  description?: string;
  groupCode: string; // e.g. '5_HR'
  isActive: boolean;
  isSystemRole: boolean;
  membersCount: number;
  permissionsCount: number;
  permissionsList: string[]; // e.g. ['view_groupcompany', 'add_attendancepolicy']
  menuPermissions?: RoleMenuPermission[];
  organization?: {
    id: string;
    name: string;
    code: string;
  };
}
