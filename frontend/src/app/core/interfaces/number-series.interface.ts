export type ResetRule = 'NEVER' | 'EVERY_SESSION' | 'EVERY_YEAR' | 'EVERY_MONTH';

export interface NumberSeries {
  id: string;
  name: string;
  code: string;
  prefix: string;
  suffix: string;
  paddingDigits: number;
  resetRule: ResetRule | string;
  campusCodePreview: string;
  sessionPreview: string;
  includeCampus: boolean;
  includeSession: boolean;
  includeFinancialYear: boolean;
  currentSequence: number;
  isArchived: boolean;
  displayOrder: number;
  livePreview?: string;
  organization?: {
    id: string;
    name: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface NumberSeriesInput {
  name?: string;
  code?: string;
  prefix?: string;
  suffix?: string;
  paddingDigits?: number;
  resetRule?: string;
  campusCodePreview?: string;
  sessionPreview?: string;
  includeCampus?: boolean;
  includeSession?: boolean;
  includeFinancialYear?: boolean;
  isArchived?: boolean;
  displayOrder?: number;
  organizationId?: string | number | null;
}
