import { Organization } from './organization.interface';

export type HouseStatusEnum = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface House {
  id: string;
  name: string;
  color: string;
  mentor?: string | null;
  status: HouseStatusEnum | string;
  isActive: boolean;
  isArchived: boolean;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HouseInput {
  id?: string | null;
  name: string;
  color?: string;
  mentor?: string | null;
  status?: string;
  organizationId?: string | number | null;
}

