import { Organization } from './organization.interface';

export type ShiftTypeEnum = 'Morning' | 'Evening' | 'Custom';
export type ShiftStatusEnum = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface Shift {
  id: string;
  name: string;
  code?: string | null;
  shiftType: ShiftTypeEnum | string;
  startTime?: string | null;
  endTime?: string | null;
  lateThreshold?: string | null;
  startTimeStr?: string;
  endTimeStr?: string;
  lateThresholdStr?: string;
  hoursDisplay?: string;
  status: ShiftStatusEnum | string;
  displayOrder: number;
  isActive: boolean;
  isArchived: boolean;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShiftInput {
  id?: string | null;
  name: string;
  code?: string | null;
  shiftType?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  lateThreshold?: string | null;
  status?: string;
  displayOrder?: number;
  isActive?: boolean;
  isArchived?: boolean;
  organizationId?: string | number | null;
}

