import { User } from './user.interface';
import { Organization } from './organization.interface';
import { SystemMenu } from './menu.interface';
import { UserPermissionItem } from './permission.interface';

export interface LoginInput {
  usernameOrEmail: string;
  password: string;
  organizationCode?: string;
}

export interface AuthPayload {
  success: boolean;
  message: string;
  token?: string | null;
  user?: User | null;
  organization?: Organization | null;
  menus: SystemMenu[];
  permissions: UserPermissionItem[];
}
