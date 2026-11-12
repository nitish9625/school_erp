export type ClassStageGroup = 'PRE_PRIMARY' | 'PRIMARY' | 'MIDDLE' | 'HIGH_SCHOOL' | 'HIGHER_SECONDARY';

export interface ClassLevel {
  id: string;
  name: string;
  shortName?: string | null;
  code?: string | null;
  classGroup?: ClassStageGroup | string | null;
  displayOrder?: number;
  orderIndex?: number;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED' | string;
  isActive: boolean;
  isArchived: boolean;
  sectionsCount?: number;
  createdAt?: string;
  updatedAt?: string;
  organization?: {
    id: string;
    name: string;
  } | null;
}

export interface ClassLevelInput {
  name: string;
  shortName?: string | null;
  code?: string | null;
  classGroup?: string | null;
  displayOrder?: number;
  status?: string;
  isActive?: boolean;
  isArchived?: boolean;
  organizationId?: string | number | null;
}
