import { Teacher } from './form-setup.interface';
import { Student } from './form-setup.interface';
import { Shift } from './shift.interface';
import { ClassLevel } from './class-level.interface';
import { Section } from './section.interface';

export interface StaffAttendance {
  id: string | number;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'ON_LEAVE' | string;
  inTime?: string | null;
  outTime?: string | null;
  remarks?: string;
  teacher?: Teacher | null;
  shift?: Shift | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffAttendanceInput {
  teacherId: string | number;
  date: string;
  status: string;
  inTime?: string | null;
  outTime?: string | null;
  shiftId?: string | number | null;
  remarks?: string;
  organizationId?: string | number | null;
}

export interface StudentAttendance {
  id: string | number;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE' | string;
  remarks?: string;
  student?: Student | null;
  classLevel?: ClassLevel | null;
  section?: Section | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentAttendanceInput {
  studentId: string | number;
  classLevelId: string | number;
  sectionId: string | number;
  date: string;
  status: string;
  remarks?: string;
  organizationId?: string | number | null;
}

export interface LeaveRequest {
  id: string | number;
  leaveType: 'CASUAL' | 'SICK' | 'EARNED' | 'MATERNITY' | 'COMPENSATORY' | string;
  fromDate: string;
  toDate: string;
  daysCount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | string;
  rejectionReason?: string;
  teacher?: Teacher | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeaveRequestInput {
  teacherId: string | number;
  leaveType: string;
  fromDate: string;
  toDate: string;
  daysCount?: number;
  reason?: string;
  organizationId?: string | number | null;
}
