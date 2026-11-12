import { Organization } from './organization.interface';
import { AcademicSession } from './academic-session.interface';
import { Campus } from './campus.interface';
import { ClassLevel } from './class-level.interface';
import { Section } from './section.interface';

export type CalendarEventTypeEnum =
  | 'EVENT'
  | 'HOLIDAY'
  | 'ACTIVITY'
  | 'EXAM'
  | 'PTM'
  | 'MEETING'
  | 'SPORTS'
  | 'CULTURAL'
  | 'WORKSHOP'
  | 'OTHER';

export type CalendarAudienceEnum =
  | 'ALL_SCHOOL'
  | 'SPECIFIC_CLASSES'
  | 'STAFF_ONLY'
  | 'PARENTS_ONLY'
  | 'STUDENTS_ONLY';

export type CalendarStatusEnum = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string | null;
  eventType: CalendarEventTypeEnum;
  startDate: string;
  endDate: string;
  isAllDay: boolean;
  startTime?: string | null;
  endTime?: string | null;
  audience: CalendarAudienceEnum;
  status: CalendarStatusEnum;
  location?: string | null;
  isArchived: boolean;
  organization?: Organization | null;
  academicSession?: AcademicSession | null;
  campus?: Campus | null;
  classLevel?: ClassLevel | null;
  section?: Section | null;
  formattedStartDate?: string;
  formattedEndDate?: string;
  startTimeStr?: string;
  endTimeStr?: string;
  dayOfWeek?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CalendarEventInput {
  id?: string | null;
  title: string;
  description?: string | null;
  eventType?: string;
  startDate: string;
  endDate: string;
  isAllDay?: boolean;
  startTime?: string | null;
  endTime?: string | null;
  audience?: string;
  status?: string;
  location?: string | null;
  isArchived?: boolean;
  academicSessionId?: string | number | null;
  campusId?: string | number | null;
  classLevelId?: string | number | null;
  sectionId?: string | number | null;
  organizationId?: string | number | null;
}
