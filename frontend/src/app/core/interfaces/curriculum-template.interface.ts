import { Organization } from './organization.interface';
import { ClassLevel } from './class-level.interface';
import { Subject } from './subject.interface';

export interface CurriculumTemplateSubject {
  id: string | number;
  subjectCode: string;
  subjectName: string;
  teacherRule: string;
  weeklyPeriods: number;
  category: string;
  includeInExam: boolean;
  assessmentType: string;
  order: number;
  subject?: Subject | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CurriculumTemplateSubjectInput {
  id?: string | number | null;
  subjectId?: string | number | null;
  subjectCode: string;
  subjectName: string;
  teacherRule?: string;
  weeklyPeriods?: number;
  category?: string;
  includeInExam?: boolean;
  assessmentType?: string;
  order?: number;
}

export interface CurriculumTemplate {
  id: string | number;
  code: string;
  name: string;
  board: string;
  className: string;
  version: string;
  description?: string | null;
  status: string;
  isActive: boolean;
  isArchived: boolean;
  classLevel?: ClassLevel | null;
  organization?: Organization | null;
  subjects?: CurriculumTemplateSubject[];
  subjectsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CurriculumTemplateInput {
  id?: string | number | null;
  code: string;
  name: string;
  board?: string;
  className?: string;
  classLevelId?: string | number | null;
  version?: string;
  description?: string | null;
  status?: string;
  organizationId?: string | number | null;
  subjects?: CurriculumTemplateSubjectInput[];
}

