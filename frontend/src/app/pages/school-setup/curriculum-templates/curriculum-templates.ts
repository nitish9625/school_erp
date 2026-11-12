import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  AcademicSession,
  Campus,
  ClassLevel,
  Subject,
  CurriculumTemplate,
  CurriculumTemplateSubject,
  CurriculumTemplateInput,
  CurriculumTemplateSubjectInput,
} from '../../../core/interfaces';
import {
  GET_ACADEMIC_SESSIONS_QUERY,
  GET_CAMPUSES_QUERY,
  GET_CLASS_LEVELS_QUERY,
  GET_SUBJECTS_QUERY,
  GET_CURRICULUM_TEMPLATES_QUERY,
  SAVE_CURRICULUM_TEMPLATE_MUTATION,
  DELETE_CURRICULUM_TEMPLATE_MUTATION,
  APPLY_CURRICULUM_TEMPLATE_MUTATION,
} from '../../../graphql';

interface EditableTemplateSubjectRow {
  subjectId?: string | number | null;
  subjectCode: string;
  subjectName: string;
  teacherRule: string;
  weeklyPeriods: number;
  category: string;
  includeInExam: boolean;
  assessmentType: string;
  order: number;
}

@Component({
  selector: 'app-curriculum-templates',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './curriculum-templates.html',
})
export class CurriculumTemplatesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Master Data signals
  readonly sessions = signal<AcademicSession[]>([]);
  readonly campuses = signal<Campus[]>([]);
  readonly classes = signal<ClassLevel[]>([]);
  readonly availableSubjects = signal<Subject[]>([]);
  readonly templates = signal<CurriculumTemplate[]>([]);

  // State signals
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Modals & Panels state
  readonly isEditorOpen = signal<boolean>(false);
  readonly isApplyModalOpen = signal<boolean>(false);
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingTemplate = signal<CurriculumTemplate | null>(null);
  readonly applyingTemplate = signal<CurriculumTemplate | null>(null);

  // Search & Filter
  readonly searchQuery = signal<string>('');
  readonly filterView = signal<string>('ACTIVE'); // 'ACTIVE' | 'ALL' | 'ARCHIVED'
  readonly selectedSessionId = signal<string>('');

  // Form Fields (Matching Screenshot 3)
  readonly editingId = signal<string | number | null>(null);
  readonly formCode = signal<string>('cbse-nursery');
  readonly formName = signal<string>('CBSE Nursery');
  readonly formBoard = signal<string>('CBSE');
  readonly formClassName = signal<string>('Any class');
  readonly formDescription = signal<string>('CBSE kindergarten curriculum based on nursery structure.');
  readonly formSubjects = signal<EditableTemplateSubjectRow[]>([]);

  // Apply Modal form fields
  readonly applySessionId = signal<string>('');
  readonly applyCampusId = signal<string>('');
  readonly applyClassId = signal<string>('');

  // Library Preset definitions (Matching Screenshot 2 chips)
  readonly presetLibrary = [
    {
      code: 'cbse-nursery',
      name: 'CBSE Nursery',
      board: 'CBSE',
      className: 'Nursery',
      description: 'CBSE kindergarten curriculum based on nursery structure.',
      subjects: [
        { code: 'ENG', name: 'English', rule: 'Auto on apply', periods: 4, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'RHY', name: 'Rhymes & Story', rule: 'Auto on apply', periods: 3, cat: 'Co-curricular', exam: false, assess: 'Grading Only' },
        { code: 'NUM', name: 'Number Work', rule: 'Auto on apply', periods: 4, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'cbse-kg',
      name: 'CBSE KG',
      board: 'CBSE',
      className: 'KG',
      description: 'CBSE kindergarten curriculum for Kindergarten senior section.',
      subjects: [
        { code: 'ENG', name: 'English', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'MATH', name: 'Mathematics', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'EVS', name: 'Environmental Studies', rule: 'Auto on apply', periods: 3, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'montessori-nursery',
      name: 'Montessori Nursery',
      board: 'Montessori',
      className: 'Nursery',
      description: 'Montessori early childhood foundation template.',
      subjects: [
        { code: 'SEN', name: 'Sensorial Development', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: false, assess: 'Grading Only' },
        { code: 'EPL', name: 'Exercises of Practical Life', rule: 'Auto on apply', periods: 4, cat: 'Co-curricular', exam: false, assess: 'Grading Only' },
      ],
    },
    {
      code: 'montessori-kg',
      name: 'Montessori KG',
      board: 'Montessori',
      className: 'KG',
      description: 'Montessori kindergarten curriculum.',
      subjects: [
        { code: 'LANG', name: 'Montessori Language', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'MATH', name: 'Montessori Math', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'state-board-primary',
      name: 'State Board Primary',
      board: 'State Board',
      className: 'Grade 1',
      description: 'State board primary foundational curriculum.',
      subjects: [
        { code: 'LANG1', name: 'Regional Language', rule: 'Auto on apply', periods: 6, cat: 'Language', exam: true, assess: 'Theory' },
        { code: 'ENG', name: 'English', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'MATH', name: 'Mathematics', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'icse-primary',
      name: 'ICSE Primary',
      board: 'ICSE',
      className: 'Grade 1',
      description: 'ICSE primary school curriculum with comprehensive assessment.',
      subjects: [
        { code: 'ENG1', name: 'English Language', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'ENG2', name: 'English Literature', rule: 'Auto on apply', periods: 4, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'MATH', name: 'Mathematics', rule: 'Auto on apply', periods: 6, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'EVS', name: 'Environmental Education', rule: 'Auto on apply', periods: 3, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'cbse-lkg',
      name: 'CBSE LKG',
      board: 'CBSE',
      className: 'LKG',
      description: 'CBSE Lower Kindergarten standard curriculum.',
      subjects: [
        { code: 'ENG', name: 'English', rule: 'Auto on apply', periods: 4, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'MATH', name: 'Mathematics', rule: 'Auto on apply', periods: 4, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'cbse-ukg',
      name: 'CBSE UKG',
      board: 'CBSE',
      className: 'UKG',
      description: 'CBSE Upper Kindergarten curriculum.',
      subjects: [
        { code: 'ENG', name: 'English', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'MATH', name: 'Mathematics', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'EVS', name: 'General Awareness', rule: 'Auto on apply', periods: 3, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'cbse-grade-1',
      name: 'CBSE Grade 1',
      board: 'CBSE',
      className: 'Grade 1',
      description: 'CBSE Grade 1 foundational curriculum with English, Math, and EVS.',
      subjects: [
        { code: 'ENG', name: 'English', rule: 'Auto on apply', periods: 6, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'HIN', name: 'Hindi / Second Language', rule: 'Auto on apply', periods: 5, cat: 'Language', exam: true, assess: 'Theory' },
        { code: 'MATH', name: 'Mathematics', rule: 'Auto on apply', periods: 6, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'EVS', name: 'Environmental Studies', rule: 'Auto on apply', periods: 4, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
    {
      code: 'international-curriculum',
      name: 'International Curriculum',
      board: 'IB',
      className: 'Any class',
      description: 'International Baccalaureate PYP foundation curriculum.',
      subjects: [
        { code: 'IB-ENG', name: 'English Language Arts', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'IB-MATH', name: 'Inquiry Mathematics', rule: 'Auto on apply', periods: 5, cat: 'Core', exam: true, assess: 'Theory' },
        { code: 'IB-UOI', name: 'Units of Inquiry', rule: 'Auto on apply', periods: 6, cat: 'Core', exam: false, assess: 'Internal' },
      ],
    },
    {
      code: 'custom-template',
      name: 'Custom Template',
      board: 'Other',
      className: 'Any class',
      description: 'Customized curriculum template tailored for specific institutional standards.',
      subjects: [
        { code: 'CORE-1', name: 'Core Subject 1', rule: 'Auto on apply', periods: 4, cat: 'Core', exam: true, assess: 'Theory' },
      ],
    },
  ];

  // Filtered Templates
  readonly filteredTemplates = computed(() => {
    let list = this.templates();
    const query = this.searchQuery().trim().toLowerCase();
    const view = this.filterView();

    if (view === 'ACTIVE') {
      list = list.filter((t) => t.isActive && !t.isArchived);
    } else if (view === 'ARCHIVED') {
      list = list.filter((t) => t.isArchived);
    }

    if (query) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.code.toLowerCase().includes(query) ||
          t.board.toLowerCase().includes(query) ||
          t.className.toLowerCase().includes(query)
      );
    }

    return list;
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadTemplates();
        this.loadPrerequisites();
      }
    });
  }

  ngOnInit(): void {
    this.loadTemplates();
    this.loadPrerequisites();
  }

  loadPrerequisites(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    if (!orgId) return;

    this.graphql
      .query<{ academicSessions: AcademicSession[] }>(GET_ACADEMIC_SESSIONS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          const list = res?.academicSessions || [];
          this.sessions.set(list);
          const curr = list.find((s) => s.isCurrent) || list[0];
          if (curr) {
            this.selectedSessionId.set(String(curr.id));
            this.applySessionId.set(String(curr.id));
          }
        },
      });

    this.graphql
      .query<{ campuses: Campus[] }>(GET_CAMPUSES_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          const list = res?.campuses || [];
          this.campuses.set(list);
          if (list[0]) {
            this.applyCampusId.set(String(list[0].id));
          }
        },
      });

    this.graphql
      .query<{ classLevels: ClassLevel[] }>(GET_CLASS_LEVELS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          const list = res?.classLevels || [];
          this.classes.set(list);
          if (list[0]) {
            this.applyClassId.set(String(list[0].id));
          }
        },
      });

    this.graphql
      .query<{ subjects: Subject[] }>(GET_SUBJECTS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          this.availableSubjects.set(res?.subjects || []);
        },
      });
  }

  loadTemplates(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    this.isLoading.set(true);

    this.graphql
      .query<{ curriculumTemplates: CurriculumTemplate[] }>(GET_CURRICULUM_TEMPLATES_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.templates.set(res?.curriculumTemplates || []);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to load templates:', err);
        },
      });
  }

  selectPresetChip(preset: (typeof this.presetLibrary)[0]): void {
    this.editingId.set(null);
    this.formCode.set(preset.code);
    this.formName.set(preset.name);
    this.formBoard.set(preset.board);
    this.formClassName.set(preset.className);
    this.formDescription.set(preset.description);

    const rows: EditableTemplateSubjectRow[] = preset.subjects.map((s, idx) => ({
      subjectCode: s.code,
      subjectName: s.name,
      teacherRule: s.rule,
      weeklyPeriods: s.periods,
      category: s.cat,
      includeInExam: s.exam,
      assessmentType: s.assess,
      order: idx + 1,
    }));
    this.formSubjects.set(rows);
    this.isEditorOpen.set(true);
    this.showToast(`Loaded preset template: ${preset.name}`);
  }

  openCreateBlank(): void {
    this.editingId.set(null);
    this.formCode.set('');
    this.formName.set('');
    this.formBoard.set('CBSE');
    this.formClassName.set('Any class');
    this.formDescription.set('');
    this.formSubjects.set([
      {
        subjectCode: 'ENG',
        subjectName: 'English',
        teacherRule: 'Auto on apply',
        weeklyPeriods: 4,
        category: 'Core',
        includeInExam: true,
        assessmentType: 'Theory',
        order: 1,
      },
    ]);
    this.isEditorOpen.set(true);
  }

  editTemplate(tmpl: CurriculumTemplate): void {
    this.editingId.set(tmpl.id);
    this.formCode.set(tmpl.code);
    this.formName.set(tmpl.name);
    this.formBoard.set(tmpl.board);
    this.formClassName.set(tmpl.className);
    this.formDescription.set(tmpl.description || '');

    const subs = (tmpl.subjects || []).map((s, idx) => ({
      subjectId: s.subject?.id || null,
      subjectCode: s.subjectCode,
      subjectName: s.subjectName,
      teacherRule: s.teacherRule || 'Auto on apply',
      weeklyPeriods: s.weeklyPeriods || 4,
      category: s.category || 'Core',
      includeInExam: s.includeInExam !== false,
      assessmentType: s.assessmentType || 'Theory',
      order: s.order || idx + 1,
    }));
    this.formSubjects.set(subs);
    this.isEditorOpen.set(true);
  }

  closeEditor(): void {
    this.isEditorOpen.set(false);
    this.editingId.set(null);
  }

  addSubjectRow(): void {
    const nextOrder = this.formSubjects().length + 1;
    this.formSubjects.update((rows) => [
      ...rows,
      {
        subjectCode: `SUB-${nextOrder}`,
        subjectName: 'New Subject',
        teacherRule: 'Auto on apply',
        weeklyPeriods: 4,
        category: 'Core',
        includeInExam: true,
        assessmentType: 'Theory',
        order: nextOrder,
      },
    ]);
  }

  removeSubjectRow(index: number): void {
    this.formSubjects.update((rows) => rows.filter((_, i) => i !== index));
  }

  saveTemplate(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const code = this.formCode().trim();
    const name = this.formName().trim();

    if (!code || !name) {
      this.errorMessage.set('Code and Name are required.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const subjectInputs: CurriculumTemplateSubjectInput[] = this.formSubjects().map((s, idx) => ({
      subjectId: s.subjectId ? String(s.subjectId) : null,
      subjectCode: s.subjectCode.trim(),
      subjectName: s.subjectName.trim(),
      teacherRule: s.teacherRule,
      weeklyPeriods: s.weeklyPeriods,
      category: s.category,
      includeInExam: s.includeInExam,
      assessmentType: s.assessmentType,
      order: idx + 1,
    }));

    const input: CurriculumTemplateInput = {
      id: this.editingId() ? String(this.editingId()) : undefined,
      organizationId: orgId,
      code,
      name,
      board: this.formBoard(),
      className: this.formClassName(),
      description: this.formDescription().trim() || null,
      status: 'ACTIVE',
      subjects: subjectInputs,
    };

    this.graphql
      .mutate<{ saveCurriculumTemplate: CurriculumTemplate }>(SAVE_CURRICULUM_TEMPLATE_MUTATION, {
        input,
      })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.showToast('Curriculum template saved successfully');
          this.closeEditor();
          this.loadTemplates();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error saving template:', err);
          this.errorMessage.set(err.message || 'Failed to save curriculum template.');
        },
      });
  }

  openApplyModal(tmpl: CurriculumTemplate): void {
    this.applyingTemplate.set(tmpl);
    this.isApplyModalOpen.set(true);
  }

  closeApplyModal(): void {
    this.isApplyModalOpen.set(false);
    this.applyingTemplate.set(null);
  }

  applyTemplate(): void {
    const tmpl = this.applyingTemplate();
    const sessId = this.applySessionId();
    const campusId = this.applyCampusId();
    const classId = this.applyClassId();

    if (!tmpl || !sessId || !campusId || !classId) {
      this.errorMessage.set('Please select Session, Campus, and Class to apply template.');
      return;
    }

    this.isSaving.set(true);
    this.graphql
      .mutate<{ applyCurriculumTemplate: any[] }>(APPLY_CURRICULUM_TEMPLATE_MUTATION, {
        templateId: String(tmpl.id),
        academicSessionId: String(sessId),
        campusId: String(campusId),
        classLevelId: String(classId),
      })
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.closeApplyModal();
          this.showToast(`Applied ${tmpl.name} to class successfully!`);
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error applying template:', err);
          this.errorMessage.set(err.message || 'Failed to apply template.');
        },
      });
  }

  confirmDelete(tmpl: CurriculumTemplate): void {
    this.deletingTemplate.set(tmpl);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.deletingTemplate.set(null);
  }

  deleteTemplate(): void {
    const target = this.deletingTemplate();
    if (!target) return;

    this.isSaving.set(true);
    this.graphql
      .mutate<{ deleteCurriculumTemplate: boolean }>(DELETE_CURRICULUM_TEMPLATE_MUTATION, {
        id: String(target.id),
      })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showToast('Curriculum template deleted');
          this.closeDeleteModal();
          this.loadTemplates();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error deleting template:', err);
          this.errorMessage.set('Failed to delete template');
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

