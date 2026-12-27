import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  Teacher,
  Shift,
  Department,
  STANDARD_DEPARTMENTS,
  StaffAttendance,
  StaffAttendanceInput,
} from '../../../core/interfaces';
import {
  GET_TEACHERS_QUERY,
  GET_SHIFTS_QUERY,
  GET_STAFF_ATTENDANCE_QUERY,
  BULK_SAVE_STAFF_ATTENDANCE_MUTATION,
} from '../../../graphql';

interface EditableStaffRow {
  teacherId: string | number;
  teacherName: string;
  employeeId: string;
  department: string;
  designation: string;
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'ON_LEAVE';
  inTime: string;
  outTime: string;
  remarks: string;
}

@Component({
  selector: 'app-staff-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './staff-attendance.html',
})
export class StaffAttendancePage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly selectedDate = signal<string>(new Date().toISOString().slice(0, 10));
  readonly selectedShiftId = signal<string>('');
  readonly selectedDepartment = signal<string>('');

  readonly shifts = signal<Shift[]>([]);
  readonly departments = signal<Department[]>(STANDARD_DEPARTMENTS);
  readonly staffList = signal<Teacher[]>([]);
  readonly attendanceRows = signal<EditableStaffRow[]>([]);

  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Summary counts
  readonly totalCount = computed(() => this.attendanceRows().length);
  readonly presentCount = computed(() => this.attendanceRows().filter((r) => r.status === 'PRESENT').length);
  readonly absentCount = computed(() => this.attendanceRows().filter((r) => r.status === 'ABSENT').length);
  readonly halfDayCount = computed(() => this.attendanceRows().filter((r) => r.status === 'HALF_DAY').length);
  readonly onLeaveCount = computed(() => this.attendanceRows().filter((r) => r.status === 'ON_LEAVE').length);

  readonly filteredRows = computed(() => {
    let list = this.attendanceRows();
    const dept = this.selectedDepartment();
    if (dept) {
      list = list.filter((r) => r.department === dept);
    }
    return list;
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadPrerequisites();
      }
    });
  }

  ngOnInit(): void {
    this.departments.set(STANDARD_DEPARTMENTS);
    this.loadPrerequisites();
  }

  loadPrerequisites(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;

    this.graphql
      .query<{ shifts: Shift[] }>(GET_SHIFTS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res: { shifts: Shift[] }) => {
          this.shifts.set(res?.shifts || []);
          if (res?.shifts?.[0] && !this.selectedShiftId()) {
            this.selectedShiftId.set(String(res.shifts[0].id));
          }
        },
      });

    this.loadAttendanceForDate();
  }

  loadAttendanceForDate(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;

    this.isLoading.set(true);

    // 1. Fetch Teachers
    this.graphql
      .query<{ teachers: Teacher[] }>(GET_TEACHERS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (tRes: { teachers: Teacher[] }) => {
          const teachers = tRes?.teachers || [];
          this.staffList.set(teachers);

          // 2. Fetch existing attendance for this date
          this.graphql
            .query<{ staffAttendances: StaffAttendance[] }>(GET_STAFF_ATTENDANCE_QUERY, {
              date: this.selectedDate(),
              organizationId: orgId,
              shiftId: this.selectedShiftId() || null,
            })
            .subscribe({
              next: (attRes: { staffAttendances: StaffAttendance[] }) => {
                this.isLoading.set(false);
                const existingMap = new Map<string, StaffAttendance>();
                for (const att of attRes?.staffAttendances || []) {
                  if (att.teacher?.id) {
                    existingMap.set(String(att.teacher.id), att);
                  }
                }

                // Map into editable rows
                const rows: EditableStaffRow[] = teachers.map((t) => {
                  const existing = existingMap.get(String(t.id));
                  return {
                    teacherId: t.id,
                    teacherName: t.fullName || `${t.firstName} ${t.lastName}`,
                    employeeId: t.employeeId,
                    department: t.department || 'General',
                    designation: t.designation || 'Staff',
                    status: (existing?.status as any) || 'PRESENT',
                    inTime: existing?.inTime ? String(existing.inTime).slice(0, 5) : '08:00',
                    outTime: existing?.outTime ? String(existing.outTime).slice(0, 5) : '16:00',
                    remarks: existing?.remarks || '',
                  };
                });

                this.attendanceRows.set(rows);
              },
              error: (err: any) => {
                this.isLoading.set(false);
                console.error('Failed to load attendance:', err);
              },
            });
        },
        error: (err: any) => {
          this.isLoading.set(false);
          console.error('Failed to load teachers:', err);
        },
      });
  }

  onDateChange(): void {
    this.loadAttendanceForDate();
  }

  markAllPresent(): void {
    this.attendanceRows.update((rows) =>
      rows.map((r) => ({ ...r, status: 'PRESENT' }))
    );
  }

  markAllAbsent(): void {
    this.attendanceRows.update((rows) =>
      rows.map((r) => ({ ...r, status: 'ABSENT' }))
    );
  }

  setStatus(row: EditableStaffRow, status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'ON_LEAVE'): void {
    row.status = status;
  }

  saveAttendance(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    this.isSaving.set(true);
    this.errorMessage.set('');

    const records: StaffAttendanceInput[] = this.attendanceRows().map((r) => ({
      organizationId: orgId,
      teacherId: r.teacherId,
      date: this.selectedDate(),
      status: r.status,
      inTime: r.inTime || null,
      outTime: r.outTime || null,
      shiftId: this.selectedShiftId() || null,
      remarks: r.remarks,
    }));

    this.graphql
      .mutate<{ bulkSaveStaffAttendance: StaffAttendance[] }>(
        BULK_SAVE_STAFF_ATTENDANCE_MUTATION,
        { records }
      )
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showToast('Staff attendance saved successfully.');
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to save staff attendance:', err);
          this.errorMessage.set(err.message || 'Failed to save attendance.');
        },
      });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3500);
  }
}
