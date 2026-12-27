import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../core/services';
import { Teacher, TeacherInput, FormFieldConfig } from '../../core/interfaces';
import {
  GET_TEACHERS_QUERY,
  GET_FORM_FIELD_CONFIGS_QUERY,
  CREATE_TEACHER_MUTATION,
  UPDATE_TEACHER_MUTATION,
  DELETE_TEACHER_MUTATION,
  PROVISION_TEACHER_PORTAL_ACCOUNT_MUTATION,
} from '../../graphql';

@Component({
  selector: 'app-teachers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './teachers.html',
})
export class TeachersPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly teachers = signal<Teacher[]>([]);
  readonly formFields = signal<FormFieldConfig[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly selectedDepartment = signal<string>('');

  // Toast & Error alerts
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Add / Edit Modal State
  readonly isFormModalOpen = signal<boolean>(false);
  readonly isEditing = signal<boolean>(false);
  readonly editingTeacherId = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly formValidationError = signal<string>('');

  // Teacher Form Data Model (Standard Fields)
  formData: Record<string, any> = {
    employeeId: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    designation: '',
    department: '',
    qualification: '',
    gender: 'Male',
    dateOfBirth: '',
    dateOfJoining: '',
    bloodGroup: '',
    emergencyContact: '',
    address: '',
    status: 'ACTIVE',
  };

  // Dynamic Custom Fields Model (key -> value)
  customData: Record<string, any> = {};

  // View Details Drawer / Modal
  readonly isViewModalOpen = signal<boolean>(false);
  readonly viewingTeacher = signal<Teacher | null>(null);

  // Delete Confirmation Modal
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingTeacher = signal<Teacher | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // Teacher Portal Credentials Modal
  readonly portalCredsTeacher = signal<Teacher | null>(null);
  portalPasswordInput = 'teacher123';
  readonly isProvisioningPortal = signal<boolean>(false);

  // Distinct Departments for filter dropdown
  readonly departmentsList = computed(() => {
    const set = new Set<string>();
    this.teachers().forEach((t) => {
      if (t.department) set.add(t.department);
    });
    return Array.from(set).sort();
  });

  // Departments Overview Grouping
  readonly departmentsSummary = computed(() => {
    const map = new Map<string, Teacher[]>();
    this.teachers().forEach((t) => {
      const dept = t.department || 'General / Unassigned';
      if (!map.has(dept)) map.set(dept, []);
      map.get(dept)!.push(t);
    });
    return Array.from(map.entries()).map(([name, members]) => ({
      name,
      count: members.length,
      members,
    }));
  });

  readonly isDepartmentsModalOpen = signal<boolean>(false);

  // Filtered teachers list
  readonly filteredTeachers = computed(() => {
    let list = this.teachers();
    const q = this.searchQuery().toLowerCase().trim();
    const dept = this.selectedDepartment().trim();

    if (q) {
      list = list.filter(
        (t) =>
          t.fullName.toLowerCase().includes(q) ||
          t.employeeId.toLowerCase().includes(q) ||
          (t.email && t.email.toLowerCase().includes(q)) ||
          (t.department && t.department.toLowerCase().includes(q))
      );
    }

    if (dept) {
      list = list.filter((t) => t.department === dept);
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
    this.fetchTeachers();
    this.fetchFormFields();

    this.route.queryParams.subscribe((params) => {
      if (params['action'] === 'add') {
        this.router.navigate(['/teachers/add']);
      }
      if (params['department']) {
        this.selectedDepartment.set(params['department']);
      }
      if (params['view'] === 'departments') {
        this.isDepartmentsModalOpen.set(true);
      }
    });
  }

  filterByDepartmentFromSummary(deptName: string): void {
    this.isDepartmentsModalOpen.set(false);
    this.selectedDepartment.set(deptName === 'General / Unassigned' ? '' : deptName);
  }

  fetchTeachers(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ teachers: Teacher[] }>(GET_TEACHERS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const list = (res?.teachers || []).map((t) => {
            let parsed = {};
            try {
              if (t.customFieldsJson) parsed = JSON.parse(t.customFieldsJson);
            } catch (e) {}
            return { ...t, customFieldsData: parsed };
          });
          this.teachers.set(list);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err.message || 'Failed to load teachers.');
        },
      });
  }

  fetchFormFields(): void {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ formFieldConfigs: FormFieldConfig[] }>(
        GET_FORM_FIELD_CONFIGS_QUERY,
        {
          formType: 'TEACHER',
          organizationId: orgId,
        }
      )
      .subscribe({
        next: (res) => {
          this.formFields.set(res?.formFieldConfigs || []);
        },
      });
  }

  openAddTeacherModal(): void {
    this.isEditing.set(false);
    this.editingTeacherId.set(null);
    this.formValidationError.set('');

    // Reset standard form
    this.formData = {
      employeeId: this.generateEmployeeIdSuggestion(),
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      designation: '',
      department: '',
      qualification: '',
      gender: '',
      dateOfBirth: '',
      dateOfJoining: new Date().toISOString().substring(0, 10),
      bloodGroup: '',
      emergencyContact: '',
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

  openEditTeacherModal(t: Teacher): void {
    this.isEditing.set(true);
    this.editingTeacherId.set(t.id);
    this.formValidationError.set('');

    this.formData = {
      employeeId: t.employeeId,
      firstName: t.firstName,
      lastName: t.lastName,
      email: t.email || '',
      phoneNumber: t.phoneNumber || '',
      designation: t.designation || '',
      department: t.department || '',
      qualification: t.qualification || '',
      gender: t.gender || '',
      dateOfBirth: t.dateOfBirth || '',
      dateOfJoining: t.dateOfJoining || '',
      bloodGroup: t.bloodGroup || '',
      emergencyContact: t.emergencyContact || '',
      address: t.address || '',
      status: t.status || 'ACTIVE',
    };

    this.customData = { ...(t.customFieldsData || {}) };
    this.isFormModalOpen.set(true);
  }

  generateEmployeeIdSuggestion(): string {
    const count = this.teachers().length + 1;
    const pad = count < 10 ? `00${count}` : count < 100 ? `0${count}` : `${count}`;
    return `TCH-${pad}`;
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

  saveTeacher(): void {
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
        // Map snake_case or standard fieldKey to camelCase formData key
        const propKey = this.toCamelCase(cfg.fieldKey);
        const val = this.formData[propKey];
        if (val === undefined || val === null || (typeof val === 'string' && !val.trim())) {
          this.formValidationError.set(`Field "${cfg.fieldLabel}" is required.`);
          return;
        }
      }
    }

    if (!this.formData['employeeId']?.trim()) {
      this.formValidationError.set('Employee ID is required.');
      return;
    }
    if (!this.formData['firstName']?.trim()) {
      this.formValidationError.set('First name is required.');
      return;
    }

    this.isSaving.set(true);

    const input: TeacherInput = {
      employeeId: this.formData['employeeId'].trim(),
      firstName: this.formData['firstName'].trim(),
      lastName: this.formData['lastName']?.trim() || '',
      email: this.formData['email']?.trim() || null,
      phoneNumber: this.formData['phoneNumber']?.trim() || null,
      designation: this.formData['designation']?.trim() || null,
      department: this.formData['department']?.trim() || null,
      qualification: this.formData['qualification']?.trim() || null,
      gender: this.formData['gender'] || null,
      dateOfBirth: this.formData['dateOfBirth'] || null,
      dateOfJoining: this.formData['dateOfJoining'] || null,
      bloodGroup: this.formData['bloodGroup'] || null,
      emergencyContact: this.formData['emergencyContact']?.trim() || null,
      address: this.formData['address']?.trim() || null,
      status: this.formData['status'] || 'ACTIVE',
      customFieldsJson: JSON.stringify(this.customData),
      organizationId: this.currentOrg()?.id || null,
    };

    if (this.isEditing()) {
      this.graphql
        .mutate(UPDATE_TEACHER_MUTATION, {
          id: this.editingTeacherId(),
          input,
        })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.isFormModalOpen.set(false);
            this.showToast(`Teacher "${input.firstName} ${input.lastName}" updated successfully!`);
            this.fetchTeachers();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to update teacher.');
          },
        });
    } else {
      this.graphql
        .mutate(CREATE_TEACHER_MUTATION, { input })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.isFormModalOpen.set(false);
            this.showToast(`Teacher "${input.firstName} ${input.lastName}" added successfully!`);
            this.fetchTeachers();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to create teacher.');
          },
        });
    }
  }

  openViewModal(t: Teacher): void {
    this.viewingTeacher.set(t);
    this.isViewModalOpen.set(true);
  }

  openPortalCredsModal(t: Teacher): void {
    this.portalCredsTeacher.set(t);
    this.portalPasswordInput = 'teacher123';
  }

  savePortalCredentials(): void {
    const t = this.portalCredsTeacher();
    if (!t) return;
    this.isProvisioningPortal.set(true);
    const pwd = (this.portalPasswordInput || '').trim() || 'teacher123';
    this.graphql
      .mutate<{ provisionTeacherPortalAccount: Teacher }>(PROVISION_TEACHER_PORTAL_ACCOUNT_MUTATION, {
        teacherId: t.id,
        password: pwd,
      })
      .subscribe({
        next: (res) => {
          this.isProvisioningPortal.set(false);
          const uname = res?.provisionTeacherPortalAccount?.portalUsername || t.employeeId.toLowerCase();
          this.portalCredsTeacher.set(null);
          this.showToast(`Teacher Portal login ready for ${t.fullName}: username "${uname}", password "${pwd}".`);
          this.fetchTeachers();
        },
        error: (err) => {
          this.isProvisioningPortal.set(false);
          this.errorMessage.set(err?.message || 'Could not update teacher portal login.');
        },
      });
  }

  confirmDelete(t: Teacher): void {
    this.deletingTeacher.set(t);
    this.isDeleteModalOpen.set(true);
  }

  deleteTeacher(): void {
    const t = this.deletingTeacher();
    if (!t) return;

    this.isDeleting.set(true);
    this.graphql.mutate(DELETE_TEACHER_MUTATION, { id: t.id }).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.isDeleteModalOpen.set(false);
        this.showToast(`Teacher "${t.fullName}" removed.`);
        this.fetchTeachers();
      },
      error: (err) => {
        this.isDeleting.set(false);
        this.errorMessage.set(err.message || 'Failed to delete teacher.');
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
