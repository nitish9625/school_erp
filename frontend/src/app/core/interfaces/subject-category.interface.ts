import { Organization } from './organization.interface';

export interface SubjectCategory {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
  subjectsCount?: number;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubjectCategoryInput {
  id?: string | null;
  name: string;
  code: string;
  description?: string | null;
  displayOrder?: number;
  organizationId?: string | number | null;
}

