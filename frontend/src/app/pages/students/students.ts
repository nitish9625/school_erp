import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../core/services';
import { Student, StudentInput, FormFieldConfig } from '../../core/interfaces';
import {
  GET_STUDENTS_QUERY,
  GET_FORM_FIELD_CONFIGS_QUERY,
  CREATE_STUDENT_MUTATION,
  UPDATE_STUDENT_MUTATION,
  DELETE_STUDENT_MUTATION,
  PROVISION_STUDENT_PORTAL_ACCOUNT_MUTATION,
} from '../../graphql';

@Component({
  selector: 'app-students',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './students.html',
})
export class StudentsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly students = signal<Student[]>([]);
  readonly formFields = signal<FormFieldConfig[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly selectedGrade = signal<string>('');

  // Toast & Error alerts
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Add / Edit Modal State
  readonly isFormModalOpen = signal<boolean>(false);
  readonly isEditing = signal<boolean>(false);
  readonly editingStudentId = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly formValidationError = signal<string>('');

  // Student Form Data Model (Standard Fields)
  formData: Record<string, any> = {
    admissionNumber: '',
    rollNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    gradeLevel: '',
    section: '',
    gender: 'Male',
    dateOfBirth: '',
    dateOfAdmission: '',
    bloodGroup: '',
    guardianName: '',
    guardianPhone: '',
    guardianRelation: 'Father',
    address: '',
    status: 'ACTIVE',
  };

  // Dynamic Custom Fields Model (key -> value)
  customData: Record<string, any> = {};

  // View Details Drawer / Modal
  readonly isViewModalOpen = signal<boolean>(false);
  readonly viewingStudent = signal<Student | null>(null);

  // Delete Confirmation Modal
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingStudent = signal<Student | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // Student Portal Credentials Modal
  readonly portalCredsStudent = signal<Student | null>(null);
  portalPasswordInput = 'student123';
  readonly isProvisioningPortal = signal<boolean>(false);

  // Distinct Classes / Grades for filter dropdown
  readonly gradesList = computed(() => {
    const set = new Set<string>();
    this.students().forEach((s) => {
      if (s.gradeLevel) set.add(s.gradeLevel);
    });
    return Array.from(set).sort();
  });

  // Filtered students list
  readonly filteredStudents = computed(() => {
    let list = this.students();
    const q = this.searchQuery().toLowerCase().trim();
    const grade = this.selectedGrade().trim();

    if (q) {
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.admissionNumber.toLowerCase().includes(q) ||
          (s.rollNumber && s.rollNumber.toLowerCase().includes(q)) ||
          (s.gradeLevel && s.gradeLevel.toLowerCase().includes(q)) ||
          (s.guardianName && s.guardianName.toLowerCase().includes(q))
      );
    }

    if (grade) {
      list = list.filter((s) => s.gradeLevel === grade);
    }

    return list;
  });

  // Standard vs Custom field configs
  readonly standardConfigs = computed(() =>
    this.formFields().filter((f) => !f.isCustom && f.isVisible)
  );

  readonly customConfigs = computed(() =>
    this.formFields().filter((f) => f.isCustom && f.isVisible)
  );

  ngOnInit(): void {
    this.fetchStudents();
    this.fetchFormFields();

    this.route.queryParams.subscribe((params) => {
      if (params['action'] === 'add') {
        this.router.navigate(['/students/add']);
      }
      if (params['grade']) {
        this.selectedGrade.set(params['grade']);
      }
    });
  }

  fetchStudents(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ students: Student[] }>(GET_STUDENTS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const list = (res?.students || []).map((s) => {
            let parsed = {};
            try {
              if (s.customFieldsJson) parsed = JSON.parse(s.customFieldsJson);
            } catch (e) {}
            return { ...s, customFieldsData: parsed };
          });
          this.students.set(list);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err.message || 'Failed to load students.');
        },
      });
  }

  fetchFormFields(): void {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ formFieldConfigs: FormFieldConfig[] }>(
        GET_FORM_FIELD_CONFIGS_QUERY,
        {
          formType: 'STUDENT',
          organizationId: orgId,
        }
      )
      .subscribe({
        next: (res) => {
          this.formFields.set(res?.formFieldConfigs || []);
        },
      });
  }

  openAddStudentModal(): void {
    this.isEditing.set(false);
    this.editingStudentId.set(null);
    this.formValidationError.set('');

    this.formData = {
      admissionNumber: this.generateAdmissionNumberSuggestion(),
      rollNumber: '',
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      gradeLevel: '',
      section: 'A',
      gender: '',
      dateOfBirth: '',
      dateOfAdmission: new Date().toISOString().substring(0, 10),
      bloodGroup: '',
      guardianName: '',
      guardianPhone: '',
      guardianRelation: 'Father',
      address: '',
      status: 'ACTIVE',
    };

    // Reset custom fields
    this.customData = {};
    for (const cfg of this.customConfigs()) {
      this.customData[cfg.fieldKey] = cfg.defaultValue || '';
    }

    this.isFormModalOpen.set(true);
  }

  openEditStudentModal(s: Student): void {
    this.isEditing.set(true);
    this.editingStudentId.set(s.id);
    this.formValidationError.set('');

    this.formData = {
      admissionNumber: s.admissionNumber,
      rollNumber: s.rollNumber || '',
      firstName: s.firstName,
      lastName: s.lastName,
      email: s.email || '',
      phoneNumber: s.phoneNumber || '',
      gradeLevel: s.gradeLevel || '',
      section: s.section || '',
      gender: s.gender || '',
      dateOfBirth: s.dateOfBirth || '',
      dateOfAdmission: s.dateOfAdmission || '',
      bloodGroup: s.bloodGroup || '',
      guardianName: s.guardianName || '',
      guardianPhone: s.guardianPhone || '',
      guardianRelation: s.guardianRelation || '',
      address: s.address || '',
      status: s.status || 'ACTIVE',
    };

    this.customData = { ...(s.customFieldsData || {}) };
    this.isFormModalOpen.set(true);
  }

  generateAdmissionNumberSuggestion(): string {
    const year = new Date().getFullYear();
    const count = this.students().length + 1;
    const pad = count < 10 ? `00${count}` : count < 100 ? `0${count}` : `${count}`;
    return `ADM-${year}-${pad}`;
  }

  getFieldConfig(key: string): FormFieldConfig | undefined {
    return this.formFields().find((f) => f.fieldKey === key);
  }

  isFieldRequired(key: string): boolean {
    const cfg = this.getFieldConfig(key);
    return !!(cfg && cfg.isRequired);
  }

  isFieldVisible(key: string): boolean {
    const cfg = this.getFieldConfig(key);
    return cfg ? cfg.isVisible : true;
  }

  getFieldLabel(key: string, fallback: string): string {
    const cfg = this.getFieldConfig(key);
    return cfg?.fieldLabel || fallback;
  }

  getFieldPlaceholder(key: string, fallback: string): string {
    const cfg = this.getFieldConfig(key);
    return cfg?.placeholder || fallback;
  }

  getFieldOptions(key: string): string[] {
    const cfg = this.getFieldConfig(key);
    return cfg?.options || [];
  }

  saveStudent(): void {
    this.formValidationError.set('');

    // Dynamic validation based on Form Setup rules!
    const activeConfigs = this.formFields().filter((f) => f.isVisible && f.isRequired);

    for (const cfg of activeConfigs) {
      if (cfg.isCustom) {
        const val = this.customData[cfg.fieldKey];
        if (val === undefined || val === null || (typeof val === 'string' && !val.trim())) {
          this.formValidationError.set(`Custom field "${cfg.fieldLabel}" is required.`);
          return;
        }
      } else {
        const propKey = this.toCamelCase(cfg.fieldKey);
        const val = this.formData[propKey];
        if (val === undefined || val === null || (typeof val === 'string' && !val.trim())) {
          this.formValidationError.set(`Field "${cfg.fieldLabel}" is required.`);
          return;
        }
      }
    }

    if (!this.formData['admissionNumber']?.trim()) {
      this.formValidationError.set('Admission Number is required.');
      return;
    }
    if (!this.formData['firstName']?.trim()) {
      this.formValidationError.set('First name is required.');
      return;
    }

    this.isSaving.set(true);

    const input: StudentInput = {
      admissionNumber: this.formData['admissionNumber'].trim(),
      firstName: this.formData['firstName'].trim(),
      lastName: this.formData['lastName']?.trim() || '',
      email: this.formData['email']?.trim() || null,
      phoneNumber: this.formData['phoneNumber']?.trim() || null,
      rollNumber: this.formData['rollNumber']?.trim() || null,
      gradeLevel: this.formData['gradeLevel']?.trim() || null,
      section: this.formData['section']?.trim() || null,
      gender: this.formData['gender'] || null,
      dateOfBirth: this.formData['dateOfBirth'] || null,
      dateOfAdmission: this.formData['dateOfAdmission'] || null,
      bloodGroup: this.formData['bloodGroup'] || null,
      guardianName: this.formData['guardianName']?.trim() || null,
      guardianPhone: this.formData['guardianPhone']?.trim() || null,
      guardianRelation: this.formData['guardianRelation']?.trim() || null,
      address: this.formData['address']?.trim() || null,
      status: this.formData['status'] || 'ACTIVE',
      customFieldsJson: JSON.stringify(this.customData),
      organizationId: this.currentOrg()?.id || null,
    };

    if (this.isEditing()) {
      this.graphql
        .mutate(UPDATE_STUDENT_MUTATION, {
          id: this.editingStudentId(),
          input,
        })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.isFormModalOpen.set(false);
            this.showToast(`Student "${input.firstName} ${input.lastName}" updated successfully!`);
            this.fetchStudents();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to update student.');
          },
        });
    } else {
      this.graphql
        .mutate(CREATE_STUDENT_MUTATION, { input })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.isFormModalOpen.set(false);
            this.showToast(`Student "${input.firstName} ${input.lastName}" enrolled successfully!`);
            this.fetchStudents();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to enroll student.');
          },
        });
    }
  }

  openViewModal(s: Student): void {
    this.viewingStudent.set(s);
    this.isViewModalOpen.set(true);
  }

  openPortalCredsModal(s: Student): void {
    this.portalCredsStudent.set(s);
    this.portalPasswordInput = 'student123';
  }

  savePortalCredentials(): void {
    const s = this.portalCredsStudent();
    if (!s) return;
    this.isProvisioningPortal.set(true);
    const pwd = (this.portalPasswordInput || '').trim() || 'student123';
    this.graphql
      .mutate<{ provisionStudentPortalAccount: Student }>(PROVISION_STUDENT_PORTAL_ACCOUNT_MUTATION, {
        studentId: s.id,
        password: pwd,
      })
      .subscribe({
        next: (res) => {
          this.isProvisioningPortal.set(false);
          const uname = res?.provisionStudentPortalAccount?.portalUsername || s.admissionNumber.toLowerCase();
          this.portalCredsStudent.set(null);
          this.showToast(`Portal login ready for ${s.fullName}: username "${uname}", password "${pwd}".`);
          this.fetchStudents();
        },
        error: (err) => {
          this.isProvisioningPortal.set(false);
          this.errorMessage.set(err?.message || 'Could not update portal login.');
        },
      });
  }

  confirmDelete(s: Student): void {
    this.deletingStudent.set(s);
    this.isDeleteModalOpen.set(true);
  }

  deleteStudent(): void {
    const s = this.deletingStudent();
    if (!s) return;

    this.isDeleting.set(true);
    this.graphql.mutate(DELETE_STUDENT_MUTATION, { id: s.id }).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.isDeleteModalOpen.set(false);
        this.showToast(`Student "${s.fullName}" removed.`);
        this.fetchStudents();
      },
      error: (err) => {
        this.isDeleting.set(false);
        this.errorMessage.set(err.message || 'Failed to delete student.');
      },
    });
  }

  toCamelCase(str: string): string {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 4000);
  }

  getCustomEntries(data?: Record<string, any>): { label: string; value: any; isImage: boolean }[] {
    if (!data) return [];
    const entries: { label: string; value: any; isImage: boolean }[] = [];
    for (const [key, val] of Object.entries(data)) {
      if (val !== undefined && val !== null && val !== '') {
        const cfg = this.getFieldConfig(key);
        const isImage = cfg?.fieldType === 'image' || (typeof val === 'string' && val.startsWith('data:image/'));
        entries.push({
          label: cfg ? cfg.fieldLabel : key,
          value: val,
          isImage,
        });
      }
    }
    return entries;
  }
}
