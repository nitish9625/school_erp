import { AcademicSession } from './academic-session.interface';
import { Organization } from './organization.interface';

export interface PromotionLog {
  id: string | number;
  sourceClass: string;
  targetClass: string;
  status: string;
  summary: string;
  recordsPromoted: number;
  fromSession?: AcademicSession | null;
  toSession?: AcademicSession | null;
  organization?: Organization | null;
  createdAt?: string;
}

export interface RunPromotionInput {
  organizationId: string | number;
  fromSessionId: string | number;
  toSessionId: string | number;
  sourceClass?: string;
  targetClass?: string;
  campuses?: string[];
  copySubjectMapping?: boolean;
  copyTeachers?: boolean;
  copyBellSchedule?: boolean;
  copyExaminationStructure?: boolean;
  copyGradingRules?: boolean;
  copyCurriculum?: boolean;
  copyWeeklyPeriods?: boolean;
  copyHomeworkRules?: boolean;
  copyAssessmentRules?: boolean;
}

export interface PromotionResult {
  success: boolean;
  message: string;
  recordsPromoted: number;
  log?: PromotionLog | null;
}

