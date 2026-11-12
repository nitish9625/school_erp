import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  AcademicSession,
  Campus,
  ClassLevel,
  Section,
  Shift,
  Subject,
  Teacher,
  SubjectMapping,
  SubjectMappingInput,
} from '../../../core/interfaces';
import {
  GET_ACADEMIC_SESSIONS_QUERY,
  GET_CAMPUSES_QUERY,
  GET_CLASS_LEVELS_QUERY,
  GET_SECTIONS_QUERY,
  GET_SHIFTS_QUERY,
  GET_SUBJECTS_QUERY,
  GET_TEACHERS_QUERY,
  GET_SUBJECT_MAPPINGS_QUERY,
  SAVE_SUBJECT_MAPPING_MUTATION,
  BULK_SAVE_SUBJECT_MAPPINGS_MUTATION,
  DELETE_SUBJECT_MAPPING_MUTATION,
} from '../../../graphql';

interface EditableMappingRow {
  id?: string | number;
  subjectId: string | number;
  subjectCode: string;
  subjectName: string;
  category: string;
  teacherId: string | number | null;
  weeklyPeriods: number;
  includeInExam: boolean;
  assessmentType: string;
  isExtra: boolean;
  isActive: boolean;
  isNew?: boolean;
}

@Component({
  selector: 'app-subject-mapping',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './subject-mapping.html',
})
export class SubjectMappingPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Master Data signals
  readonly sessions = signal<AcademicSession[]>([]);
  readonly campuses = signal<Campus[]>([]);
  readonly shifts = signal<Shift[]>([]);
  readonly classes = signal<ClassLevel[]>([]);
  readonly sections = signal<Section[]>([]);
  readonly availableSubjects = signal<Subject[]>([]);
  readonly teachers = signal<Teacher[]>([]);

  // Filter Selection signals (Matching Screenshot 1)
  readonly selectedSessionId = signal<string>('');
  readonly selectedCampusId = signal<string>('');
  readonly selectedShiftId = signal<string>('');
  readonly selectedClassId = signal<string>('');
  readonly selectedSectionId = signal<string>(''); // empty string means "Class catalogue (all sections)"

  // State signals
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly hasLoaded = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isAddSubjectModalOpen = signal<boolean>(false);

  // Mapped rows
  readonly mappingRows = signal<EditableMappingRow[]>([]);
  readonly selectedSubjectToAdd = signal<string>('');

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
    if (!orgId) return;

    // Load Sessions
    this.graphql
      .query<{ academicSessions: AcademicSession[] }>(GET_ACADEMIC_SESSIONS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          const list = res?.academicSessions || [];
          this.sessions.set(list);
          const current = list.find((s) => s.isCurrent) || list[0];
          if (current && !this.selectedSessionId()) {
            this.selectedSessionId.set(String(current.id));
          }
        },
      });

    // Load Campuses
    this.graphql
      .query<{ campuses: Campus[] }>(GET_CAMPUSES_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          const list = res?.campuses || [];
          this.campuses.set(list);
          if (list[0] && !this.selectedCampusId()) {
            this.selectedCampusId.set(String(list[0].id));
          }
        },
      });

    // Load Shifts
    this.graphql
      .query<{ shifts: Shift[] }>(GET_SHIFTS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          const list = res?.shifts || [];
          this.shifts.set(list);
          if (list[0] && !this.selectedShiftId()) {
            this.selectedShiftId.set(String(list[0].id));
          }
        },
      });

    // Load Classes
    this.graphql
      .query<{ classLevels: ClassLevel[] }>(GET_CLASS_LEVELS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          this.classes.set(res?.classLevels || []);
        },
      });

    // Load Sections
    this.graphql
      .query<{ sections: Section[] }>(GET_SECTIONS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          this.sections.set(res?.sections || []);
        },
      });

    // Load Subjects
    this.graphql
      .query<{ subjects: Subject[] }>(GET_SUBJECTS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          this.availableSubjects.set(res?.subjects || []);
        },
      });

    // Load Teachers
    this.graphql
      .query<{ teachers: Teacher[] }>(GET_TEACHERS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          this.teachers.set(res?.teachers || []);
        },
      });
  }

  loadExistingMapping(): void {
    const classId = this.selectedClassId();
    if (!classId) {
      this.errorMessage.set('Please select a class first.');
      return;
    }

    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.graphql
      .query<{ subjectMappings: SubjectMapping[] }>(GET_SUBJECT_MAPPINGS_QUERY, {
        organizationId: orgId,
        academicSessionId: this.selectedSessionId() || null,
        campusId: this.selectedCampusId() || null,
        classLevelId: classId,
        sectionId: this.selectedSectionId() || null,
        shiftId: this.selectedShiftId() || null,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.hasLoaded.set(true);
          const raw = res?.subjectMappings || [];
          const rows: EditableMappingRow[] = raw.map((m) => ({
            id: m.id,
            subjectId: m.subject?.id || '',
            subjectCode: m.subject?.code || '',
            subjectName: m.subject?.name || '',
            category: m.category || m.subject?.category || 'Core',
            teacherId: m.teacher?.id || null,
            weeklyPeriods: m.weeklyPeriods || 4,
            includeInExam: m.includeInExam !== false,
            assessmentType: m.assessmentType || 'Theory',
            isExtra: m.isExtra || false,
            isActive: m.isActive !== false,
          }));
          this.mappingRows.set(rows);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to load mappings:', err);
          this.errorMessage.set('Failed to load subject mappings.');
        },
      });
  }

  openAddSubjectModal(): void {
    this.selectedSubjectToAdd.set('');
    this.isAddSubjectModalOpen.set(true);
  }

  addSelectedSubject(): void {
    const subId = this.selectedSubjectToAdd();
    if (!subId) return;

    const subjectObj = this.availableSubjects().find((s) => String(s.id) === String(subId));
    if (!subjectObj) return;

    // Check if already mapped
    const existing = this.mappingRows().find((r) => String(r.subjectId) === String(subId));
    if (existing) {
      this.showToast(`${subjectObj.name} is already in the list`);
      this.isAddSubjectModalOpen.set(false);
      return;
    }

    const newRow: EditableMappingRow = {
      subjectId: subjectObj.id,
      subjectCode: subjectObj.code,
      subjectName: subjectObj.name,
      category: subjectObj.category || 'Core',
      teacherId: null,
      weeklyPeriods: 4,
      includeInExam: true,
      assessmentType: 'Theory',
      isExtra: false,
      isActive: true,
      isNew: true,
    };

    this.mappingRows.update((rows) => [...rows, newRow]);
    this.isAddSubjectModalOpen.set(false);
    this.showToast(`Added ${subjectObj.name}`);
  }

  removeRow(index: number): void {
    const row = this.mappingRows()[index];
    if (row && row.id) {
      // Delete on backend
      this.graphql
        .mutate<{ deleteSubjectMapping: boolean }>(DELETE_SUBJECT_MAPPING_MUTATION, {
          id: row.id,
        })
        .subscribe({
          next: () => {
            this.mappingRows.update((rows) => rows.filter((_, i) => i !== index));
            this.showToast('Subject mapping removed');
          },
          error: (err) => {
            console.error('Error deleting mapping:', err);
            this.errorMessage.set('Failed to delete subject mapping');
          },
        });
    } else {
      this.mappingRows.update((rows) => rows.filter((_, i) => i !== index));
    }
  }

  saveAllMappings(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const sessId = this.selectedSessionId();
    const campusId = this.selectedCampusId();
    const classId = this.selectedClassId();
    const shiftId = this.selectedShiftId();
    const secId = this.selectedSectionId();

    if (!orgId || !sessId || !campusId || !classId) {
      this.errorMessage.set('Please select Session, Campus, and Class.');
      return;
    }

    const rows = this.mappingRows();
    if (rows.length === 0) {
      this.showToast('No mappings to save');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const inputs: SubjectMappingInput[] = rows.map((r) => ({
      id: r.id ? String(r.id) : undefined,
      organizationId: orgId,
      academicSessionId: sessId,
      campusId: campusId,
      classLevelId: classId,
      subjectId: String(r.subjectId),
      shiftId: shiftId ? String(shiftId) : null,
      sectionId: secId ? String(secId) : null,
      teacherId: r.teacherId ? String(r.teacherId) : null,
      weeklyPeriods: r.weeklyPeriods,
      category: r.category,
      includeInExam: r.includeInExam,
      assessmentType: r.assessmentType,
      isExtra: r.isExtra,
      isActive: r.isActive,
    }));

    this.graphql
      .mutate<{ bulkSaveSubjectMappings: SubjectMapping[] }>(BULK_SAVE_SUBJECT_MAPPINGS_MUTATION, {
        mappings: inputs,
      })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.showToast('All subject mappings saved successfully!');
          this.loadExistingMapping();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error saving subject mappings:', err);
          this.errorMessage.set(err.message || 'Failed to save subject mappings.');
        },
      });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 3500);
  }
}

