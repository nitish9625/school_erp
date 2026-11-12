import { Organization } from './organization.interface';

export interface AcademicStream {
  id: string | number;
  code: string;
  name: string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
  isArchived: boolean;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademicStreamInput {
  id?: string | number | null;
  code: string;
  name: string;
  description?: string | null;
  displayOrder?: number;
  organizationId?: string | number | null;
}

