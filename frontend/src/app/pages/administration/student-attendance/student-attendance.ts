import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { ClassLevel, Section, Student, StudentAttendance, StudentAttendanceInput } from '../../../core/interfaces';
import {
  GET_CLASS_LEVELS_QUERY,
  GET_SECTIONS_QUERY,
  GET_STUDENTS_QUERY,
  GET_STUDENT_ATTENDANCE_QUERY,
  BULK_SAVE_STUDENT_ATTENDANCE_MUTATION,
} from '../../../graphql';

interface EditableStudentAttendanceRow {
  studentId: string | number;
  rollNumber: string;
  admissionNumber: string;
  studentName: string;
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE';
  remarks: string;
}

@Component({
  selector: 'app-student-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-attendance.html',
})
export class StudentAttendancePage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly selectedDate = signal<string>(new Date().toISOString().slice(0, 10));
  readonly selectedClassId = signal<string>('');
  readonly selectedSectionId = signal<string>('');

  readonly classes = signal<ClassLevel[]>([]);
  readonly sections = signal<Section[]>([]);
  readonly students = signal<Student[]>([]);
  readonly attendanceRows = signal<EditableStudentAttendanceRow[]>([]);

  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  readonly totalCount = computed(() => this.attendanceRows().length);
  readonly presentCount = computed(() => this.attendanceRows().filter((r) => r.status === 'PRESENT').length);
  readonly absentCount = computed(() => this.attendanceRows().filter((r) => r.status === 'ABSENT').length);

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadPrerequisites();
      }
    });
  }

  ngOnInit(): void {
    this.loadPrerequisites();
  }

  loadPrerequisites(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;

    this.graphql
      .query<{ classLevels: ClassLevel[] }>(GET_CLASS_LEVELS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res: { classLevels: ClassLevel[] }) => {
          const list = res?.classLevels || [];
          this.classes.set(list);
          if (list[0] && !this.selectedClassId()) {
            this.selectedClassId.set(String(list[0].id));
          }
        },
      });

    this.graphql
      .query<{ sections: Section[] }>(GET_SECTIONS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res: { sections: Section[] }) => {
          const list = res?.sections || [];
          this.sections.set(list);
          if (list[0] && !this.selectedSectionId()) {
            this.selectedSectionId.set(String(list[0].id));
          }
          this.loadAttendanceForClass();
        },
      });
  }

  loadAttendanceForClass(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const classId = this.selectedClassId();
    const secId = this.selectedSectionId();
    if (!classId || !secId) return;

    this.isLoading.set(true);

    this.graphql
      .query<{ students: Student[] }>(GET_STUDENTS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (stRes: { students: Student[] }) => {
          const allStudents = stRes?.students || [];
          this.students.set(allStudents);

          this.graphql
            .query<{ studentAttendances: StudentAttendance[] }>(GET_STUDENT_ATTENDANCE_QUERY, {
              date: this.selectedDate(),
              classLevelId: classId,
              sectionId: secId,
              organizationId: orgId,
            })
            .subscribe({
              next: (attRes: { studentAttendances: StudentAttendance[] }) => {
                this.isLoading.set(false);
                const existingMap = new Map<string, StudentAttendance>();
                for (const att of attRes?.studentAttendances || []) {
                  if (att.student?.id) {
                    existingMap.set(String(att.student.id), att);
                  }
                }

                const rows: EditableStudentAttendanceRow[] = allStudents.map((s: Student, idx: number) => {
                  const existing = existingMap.get(String(s.id));
                  return {
                    studentId: s.id,
                    rollNumber: s.rollNumber || String(idx + 1),
                    admissionNumber: s.admissionNumber || `ADM-${1000 + idx}`,
                    studentName: `${s.firstName} ${s.lastName}`,
                    status: (existing?.status as any) || 'PRESENT',
                    remarks: existing?.remarks || '',
                  };
                });

                this.attendanceRows.set(rows);
              },
              error: (err: any) => {
                this.isLoading.set(false);
                console.error('Failed to load student attendance:', err);
              },
            });
        },
        error: (err: any) => {
          this.isLoading.set(false);
          console.error('Failed to load students:', err);
        },
      });
  }

  markAllPresent(): void {
    this.attendanceRows.update((rows) => rows.map((r) => ({ ...r, status: 'PRESENT' })));
  }

  markAllAbsent(): void {
    this.attendanceRows.update((rows) => rows.map((r) => ({ ...r, status: 'ABSENT' })));
  }

  setStatus(row: EditableStudentAttendanceRow, status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE'): void {
    row.status = status;
  }

  saveAttendance(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const classId = this.selectedClassId();
    const secId = this.selectedSectionId();
    if (!classId || !secId) {
      this.errorMessage.set('Please select class and section.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const records: StudentAttendanceInput[] = this.attendanceRows().map((r) => ({
      organizationId: orgId,
      studentId: r.studentId,
      classLevelId: classId,
      sectionId: secId,
      date: this.selectedDate(),
      status: r.status,
      remarks: r.remarks,
    }));

    this.graphql
      .mutate<{ bulkSaveStudentAttendance: StudentAttendance[] }>(
        BULK_SAVE_STUDENT_ATTENDANCE_MUTATION,
        { records }
      )
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showToast('Student attendance saved successfully.');
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Failed to save student attendance:', err);
          this.errorMessage.set(err.message || 'Failed to save student attendance.');
        },
      });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3500);
  }
}
