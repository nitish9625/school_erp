import { Organization } from './organization.interface';

export type SubjectCategoryTypeEnum = 'Core' | 'Elective' | 'Co-curricular' | 'Language';
export type SubjectStatusEnum = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface Subject {
  id: string;
  code: string;
  name: string;
  shortName?: string | null;
  category: SubjectCategoryTypeEnum | string;
  status: SubjectStatusEnum | string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
  isArchived: boolean;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubjectInput {
  id?: string | null;
  code: string;
  name: string;
  shortName?: string | null;
  category?: string;
  status?: string;
  description?: string | null;
  displayOrder?: number;
  organizationId?: string | number | null;
}

