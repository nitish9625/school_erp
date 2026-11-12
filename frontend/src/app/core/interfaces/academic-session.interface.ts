export interface AcademicSession {
  id: string;
  name: string;
  code?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'UPCOMING' | 'ARCHIVED' | string;
  isCurrent: boolean;
  isArchived: boolean;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
  organization?: {
    id: string;
    name: string;
  } | null;
}

export interface AcademicSessionInput {
  name: string;
  code?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: string;
  isCurrent?: boolean;
  isArchived?: boolean;
  description?: string | null;
  organizationId?: string | number | null;
}
