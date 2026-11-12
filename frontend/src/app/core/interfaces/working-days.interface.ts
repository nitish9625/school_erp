import { AcademicSession } from './academic-session.interface';
import { Organization } from './organization.interface';

export type SaturdayRule = 'HALF_DAY' | 'FULL_DAY' | 'OFF' | 'ALTERNATE_OFF' | 'CUSTOM';
export type WorkingDayStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface DayScheduleItem {
  key: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  label: string;
  isWorking: boolean;
  isHalfDay: boolean;
  halfDayTime?: string | null;
}

export interface WorkingDaysConfig {
  id: string;
  academicSession: AcademicSession;
  saturdayRule: SaturdayRule | string;
  mondayWorking: boolean;
  mondayHalfDay: boolean;
  mondayHalfDayTime?: string | null;
  tuesdayWorking: boolean;
  tuesdayHalfDay: boolean;
  tuesdayHalfDayTime?: string | null;
  wednesdayWorking: boolean;
  wednesdayHalfDay: boolean;
  wednesdayHalfDayTime?: string | null;
  thursdayWorking: boolean;
  thursdayHalfDay: boolean;
  thursdayHalfDayTime?: string | null;
  fridayWorking: boolean;
  fridayHalfDay: boolean;
  fridayHalfDayTime?: string | null;
  saturdayWorking: boolean;
  saturdayHalfDay: boolean;
  saturdayHalfDayTime?: string | null;
  sundayWorking: boolean;
  sundayHalfDay: boolean;
  sundayHalfDayTime?: string | null;
  status: WorkingDayStatus | string;
  isArchived: boolean;
  workingDaysSummary?: string;
  totalWorkingDaysCount?: number;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkingDaysConfigInput {
  id?: string | null;
  academicSessionId: string;
  organizationId?: string | number | null;
  saturdayRule?: string;
  mondayWorking?: boolean;
  mondayHalfDay?: boolean;
  mondayHalfDayTime?: string | null;
  tuesdayWorking?: boolean;
  tuesdayHalfDay?: boolean;
  tuesdayHalfDayTime?: string | null;
  wednesdayWorking?: boolean;
  wednesdayHalfDay?: boolean;
  wednesdayHalfDayTime?: string | null;
  thursdayWorking?: boolean;
  thursdayHalfDay?: boolean;
  thursdayHalfDayTime?: string | null;
  fridayWorking?: boolean;
  fridayHalfDay?: boolean;
  fridayHalfDayTime?: string | null;
  saturdayWorking?: boolean;
  saturdayHalfDay?: boolean;
  saturdayHalfDayTime?: string | null;
  sundayWorking?: boolean;
  sundayHalfDay?: boolean;
  sundayHalfDayTime?: string | null;
  status?: string;
  isArchived?: boolean;
}
