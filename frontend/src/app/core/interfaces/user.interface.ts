import { Organization } from './organization.interface';

export interface Role {
  id: string | number;
  name: string;
  description?: string | null;
  isSystemRole: boolean;
}

export interface User {
  id: string | number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  isOrgAdmin: boolean;
  isStaff: boolean;
  isSuperuser: boolean;
  phoneNumber?: string | null;
  profileImage?: string | null;
  organization?: Organization | null;
  role?: Role | null;
}
