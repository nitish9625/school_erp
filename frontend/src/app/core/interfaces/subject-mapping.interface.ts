import { Organization } from './organization.interface';
import { AcademicSession } from './academic-session.interface';
import { Campus } from './campus.interface';
import { ClassLevel } from './class-level.interface';
import { Section } from './section.interface';
import { Shift } from './shift.interface';
import { Subject } from './subject.interface';
import { Teacher } from './form-setup.interface';

export interface SubjectMapping {
  id: string | number;
  weeklyPeriods: number;
  category: string;
  includeInExam: boolean;
  assessmentType: string;
  isExtra: boolean;
  isActive: boolean;
  academicSession?: AcademicSession | null;
  campus?: Campus | null;
  shift?: Shift | null;
  classLevel?: ClassLevel | null;
  section?: Section | null;
  subject?: Subject | null;
  teacher?: Teacher | null;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubjectMappingInput {
  id?: string | number | null;
  academicSessionId: string | number;
  campusId: string | number;
  classLevelId: string | number;
  subjectId: string | number;
  shiftId?: string | number | null;
  sectionId?: string | number | null;
  teacherId?: string | number | null;
  weeklyPeriods?: number;
  category?: string;
  includeInExam?: boolean;
  assessmentType?: string;
  isExtra?: boolean;
  isActive?: boolean;
  organizationId?: string | number | null;
}
