export type MenuAudience = 'ALL' | 'SCHOOL' | 'INSTITUTE' | 'COMPANY';

export interface MenuItem {
  id: number | string;
  label?: string;
  title?: string;
  icon?: string | null;
  link?: string;
  queryParams?: Record<string, any>;
  route?: string | null;
  expanded?: boolean;
  prentId?: number | string;
  role?: string;
  permission?: string;
  subItems?: MenuItem[];

  // Compatibility aliases with existing SystemMenu
  applicableTo?: MenuAudience;
  permissionCode?: string;
  moduleGroup?: string;
  badgeText?: string | null;
  badgeColor?: string | null;
  isHidden?: boolean;
  orderIndex?: number;
  isActive?: boolean;
  children?: MenuItem[];
  organizationCount?: number;
  organizationIds?: string[];
}


export type SystemMenu = MenuItem;

export interface MenuGroup {
  groupName: string;
  items: MenuItem[];
}


