import { AcademicSession } from './academic-session.interface';
import { Campus } from './campus.interface';
import { Organization } from './organization.interface';

export type HolidayScope = 'SCHOOL' | 'NATIONAL' | 'STATE' | 'REGIONAL' | 'CAMPUS';
export type HolidayStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface Holiday {
  id: string;
  name: string;
  date: string;
  formattedDate?: string;
  dayOfWeek?: string;
  scope: HolidayScope | string;
  isRecurring: boolean;
  isOptional: boolean;
  status: HolidayStatus | string;
  isArchived: boolean;
  description?: string | null;
  academicSession?: AcademicSession | null;
  campus?: Campus | null;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HolidayInput {
  id?: string | null;
  name: string;
  date: string;
  scope?: string;
  isRecurring?: boolean;
  isOptional?: boolean;
  status?: string;
  isArchived?: boolean;
  description?: string | null;
  academicSessionId?: string | null;
  campusId?: string | null;
  organizationId?: string | number | null;
}
