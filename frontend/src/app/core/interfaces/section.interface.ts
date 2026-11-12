import { ClassLevel } from './class-level.interface';
import { Shift } from './shift.interface';

export interface Section {
  id: string;
  name: string;
  displayOrder: number;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED' | string;
  capacity?: number;
  isActive: boolean;
  isArchived: boolean;
  classLevel?: ClassLevel | null;
  organization?: {
    id: string;
    name: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SectionInput {
  name: string;
  displayOrder?: number;
  status?: string;
  capacity?: number;
  isActive?: boolean;
  isArchived?: boolean;
  organizationId?: string | number | null;
  classLevelId?: string | number | null;
}


export interface ClassSectionMapping {
  id: string;
  campus?: {
    id: string;
    name: string;
    code?: string;
  } | null;
  academicSession?: {
    id: string;
    name: string;
    code?: string;
  } | null;
  shift?: Shift | null;
  classLevel: ClassLevel;
  section: Section;
  isActive: boolean;
  organization?: {
    id: string;
    name: string;
  } | null;
}

export interface SaveClassSectionMappingsInput {
  organizationId?: string | number | null;
  campusId?: string | number | null;
  academicSessionId?: string | number | null;
  shiftId?: string | number | null;
  mappings: {
    classLevelId: string;
    sectionIds: string[];
  }[];
}
