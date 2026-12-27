import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../../../core/services';
import {
  Department,
  Designation,
  STANDARD_DEPARTMENTS,
  STANDARD_DESIGNATIONS,
  Shift,
  ClassLevel,
  Section,
  Subject,
  Teacher,
  FormFieldConfig,
} from '../../../../core/interfaces';
import {
  GET_TEACHERS_QUERY,
  GET_SHIFTS_QUERY,
  GET_CLASS_LEVELS_QUERY,
  GET_SECTIONS_QUERY,
  GET_SUBJECTS_QUERY,
  GET_FORM_FIELD_CONFIGS_QUERY,
  GET_ORGANIZATION_GROUPS_QUERY,
  CREATE_TEACHER_MUTATION,
} from '../../../../graphql';

export interface StepDefinition {
  id: number;
  key: string;
  label: string;
  description: string;
}

export const ONBOARDING_STEPS: StepDefinition[] = [
  { id: 1, key: 'identity', label: 'Employment Identity', description: 'Employee identifiers and legal name.' },
  { id: 2, key: 'employment_details', label: 'Employment Details', description: 'Joining dates, status, and operational assignments.' },
  { id: 3, key: 'personal', label: 'Personal Information', description: 'Demographics and personal attributes.' },
  { id: 4, key: 'contact', label: 'Contact Information', description: 'Work and personal contact channels.' },
  { id: 5, key: 'address', label: 'Address', description: 'Current residential address.' },
  { id: 6, key: 'reporting', label: 'Reporting Structure', description: 'Department, designation, and reporting hierarchy.' },
  { id: 7, key: 'documents', label: 'Documents', description: 'Profile photo for ID cards.' },
  { id: 8, key: 'bank', label: 'Bank Details', description: 'Salary disbursement account.' },
  { id: 9, key: 'emergency', label: 'Emergency Contact', description: 'Primary emergency contact.' },
  { id: 10, key: 'compliance', label: 'Government Compliance', description: 'Statutory identity numbers.' },
  { id: 11, key: 'review', label: 'Review & Submit', description: 'Confirm details before saving.' },
];

@Component({
  selector: 'app-employee-new',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './employee-new.html',
})
export class EmployeeNewPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly currentOrg = computed(() => this.authService.currentOrganization());
  readonly steps = ONBOARDING_STEPS;

  readonly currentStepIndex = signal<number>(0);
  readonly currentStep = computed(() => this.steps[this.currentStepIndex()]);

  // Master options signals
  readonly departments = signal<Department[]>([]);
  readonly designations = signal<Designation[]>([]);
  readonly shifts = signal<Shift[]>([]);
  readonly classes = signal<ClassLevel[]>([]);
  readonly sections = signal<Section[]>([]);
  readonly subjects = signal<Subject[]>([]);
  readonly staffList = signal<Teacher[]>([]);
  readonly roles = signal<{ id: string | number; name: string }[]>([]);
  readonly allFormFields = signal<FormFieldConfig[]>([]);
  readonly dynamicCustomFields = signal<FormFieldConfig[]>([]);

  // State signals
  readonly isSaving = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly hasDraftPrompt = signal<boolean>(false);
  readonly isGuideModalOpen = signal<boolean>(false);
  readonly maxCompletedStep = signal<number>(-1);

  readonly standardPortalRoles: string[] = [
    'Teacher',
    'Class Teacher',
    'Coordinator',
    'Principal',
    'Vice Principal',
    'School Admin',
    'Accountant',
    'Admission Manager',
    'HR',
    'Librarian',
    'Transport Manager',
    'Receptionist',
    'Gatekeeper',
  ];

  // Form Model matching Klassena 11 Steps
  formData: Record<string, any> = {
    // Step 1: Employment Identity
    employeeNumber: '',
    staffCode: '',
    salutation: '',
    firstName: '',
    middleName: '',
    lastName: '',

    // Step 2: Employment Details
    joiningDate: new Date().toISOString().slice(0, 10),
    confirmationDate: '',
    probationEndDate: '',
    status: 'active',
    workShiftId: '',
    transportRouteId: '',
    vehicleId: '',
    hostelId: '',
    gateAssignmentId: '',

    // Step 3: Personal Information
    gender: 'Male',
    dob: '',
    bloodGroup: '',
    religion: '',
    nationality: 'Indian',
    maritalStatus: '',
    motherTongue: '',

    // Step 4: Contact Information
    mobile: '',
    alternateMobile: '',
    whatsapp: '',
    email: '',
    personalEmail: '',
    officeExtension: '',

    // Step 5: Address
    line1: '',
    line2: '',
    city: '',
    state: '',
    country: 'India',
    postalCode: '',

    // Step 6: Reporting Structure & Academic
    employeeCategory: 'teaching',
    employeeType: 'full_time',
    employmentTypeId: 'permanent',
    departmentId: '',
    designationId: '',
    reportingManagerId: '',
    roleId: '',
    portalUsername: '',
    sendInvite: false,
    subjectIds: [] as string[],
    classIds: [] as string[],
    sectionIds: [] as string[],
    classTeacherSectionIds: [] as string[],
    timetableAssignmentId: '',

    // Step 7: Documents
    photoUrl: '',

    // Step 8: Bank Details
    bankName: '',
    ifscCode: '',
    accountNumber: '',
    accountHolderName: '',

    // Step 9: Emergency Contact
    emergencyName: '',
    emergencyRelation: '',
    emergencyMobile: '',

    // Step 10: Government Compliance
    aadhaar: '',
    pan: '',
    passport: '',
    drivingLicence: '',
    drivingLicenceExpiry: '',
    uanNumber: '',
    esicNumber: '',

    // Dynamic Form Custom Attributes (Loaded dynamically from Tenant Form Setup)
    customData: {} as Record<string, any>,
  };

  readonly completionPercentage = computed(() => {
    const step = this.maxCompletedStep() + 1;
    const stepPct = Math.min(100, Math.max(0, Math.round((step / 10) * 100)));
    return Math.max(stepPct, this.currentStepIndex() * 10);
  });

  readonly filteredStaffRoles = computed(() => {
    const backendRoles = this.roles().filter((r) => {
      const n = (r.name || '').toLowerCase();
      return !n.includes('student') && !n.includes('scholar') && !n.includes('trainee') && !n.includes('parent');
    });
    const existingNames = new Set(backendRoles.map((r) => r.name.toLowerCase()));
    const combined = [...backendRoles.map((r) => ({ id: String(r.id), name: r.name }))];
    for (const rName of this.standardPortalRoles) {
      if (!existingNames.has(rName.toLowerCase())) {
        combined.push({ id: rName, name: rName });
      }
    }
    return combined;
  });

  get fullNameDisplay(): string {
    return [
      this.formData['salutation'],
      this.formData['firstName'],
      this.formData['middleName'],
      this.formData['lastName'],
    ]
      .map((s) => (s ? String(s).trim() : ''))
      .filter(Boolean)
      .join(' ');
  }

  get formattedAddress(): string {
    const parts = [
      this.formData['line1'],
      this.formData['line2'],
      this.formData['city'],
      this.formData['state'],
      this.formData['postalCode'],
      this.formData['country'] && this.formData['line1'] ? this.formData['country'] : '',
    ]
      .map((s) => (s ? String(s).trim() : ''))
      .filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : '—';
  }

  get formattedEmergencyContact(): string {
    const name = this.formData['emergencyName']?.trim();
    const rel = this.formData['emergencyRelation']?.trim();
    const mob = this.formData['emergencyMobile']?.trim();
    if (!name && !mob) return '—';
    const relPart = rel ? ` (${rel})` : '';
    const mobPart = mob ? ` · ${mob}` : '';
    return `${name || 'Contact'}${relPart}${mobPart}`;
  }

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadPrerequisites();
      }
    });
  }

  ngOnInit(): void {
    this.checkForDraft();
    this.loadPrerequisites();
  }

  checkForDraft(): void {
    if (typeof localStorage === 'undefined') return;
    const saved = localStorage.getItem('employee_draft');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.firstName || parsed.email || parsed.mobile) {
          this.hasDraftPrompt.set(true);
        }
      } catch (e) {
        localStorage.removeItem('employee_draft');
      }
    }
  }

  resumeDraft(): void {
    const saved = localStorage.getItem('employee_draft');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        Object.assign(this.formData, parsed);
      } catch (e) {}
    }
    this.hasDraftPrompt.set(false);
  }

  discardDraft(): void {
    localStorage.removeItem('employee_draft');
    this.hasDraftPrompt.set(false);
  }

  saveDraft(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('employee_draft', JSON.stringify(this.formData));
    }
  }

  loadPrerequisites(): void {
    this.departments.set(STANDARD_DEPARTMENTS);
    this.designations.set(STANDARD_DESIGNATIONS);

    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;

    this.graphql
      .query<{ shifts: Shift[] }>(GET_SHIFTS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => this.shifts.set(res?.shifts || []),
      });

    this.graphql
      .query<{ classLevels: ClassLevel[] }>(GET_CLASS_LEVELS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => this.classes.set(res?.classLevels || []),
      });

    this.graphql
      .query<{ sections: Section[] }>(GET_SECTIONS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => this.sections.set(res?.sections || []),
      });

    this.graphql
      .query<{ subjects: Subject[] }>(GET_SUBJECTS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => this.subjects.set(res?.subjects || []),
      });

    this.graphql
      .query<{ teachers: Teacher[] }>(GET_TEACHERS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => this.staffList.set(res?.teachers || []),
      });

    this.graphql
      .query<{ organizationGroups: { id: string | number; name: string }[] }>(
        GET_ORGANIZATION_GROUPS_QUERY,
        { organizationId: orgId }
      )
      .subscribe({
        next: (res) => this.roles.set(res?.organizationGroups || []),
      });

    // Dynamic Form Fields (Standard + Custom Configured in Form Setup)
    this.graphql
      .query<{ formFieldConfigs: FormFieldConfig[] }>(GET_FORM_FIELD_CONFIGS_QUERY, {
        formType: 'TEACHER',
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          const all = res?.formFieldConfigs || [];
          this.allFormFields.set(all);
          const customs = all.filter((f) => f.isCustom && f.isVisible);
          this.dynamicCustomFields.set(customs);
          if (!this.formData['customData']) {
            this.formData['customData'] = {};
          }
          for (const f of customs) {
            if (this.formData['customData'][f.fieldKey] === undefined) {
              this.formData['customData'][f.fieldKey] = f.defaultValue || '';
            }
          }
        },
      });
  }

  getFieldConfig(key: string): FormFieldConfig | undefined {
    return this.allFormFields().find((f) => f.fieldKey === key);
  }

  isFieldVisible(key: string): boolean {
    const cfg = this.getFieldConfig(key);
    return cfg ? cfg.isVisible : true;
  }

  isFieldRequired(key: string): boolean {
    if (key === 'first_name') return true;
    const cfg = this.getFieldConfig(key);
    return cfg ? cfg.isVisible && cfg.isRequired : false;
  }

  private validateStep(idx: number): string | null {
    if (idx === 0) {
      if (!this.formData['firstName']?.trim()) {
        return 'First Name is required to continue.';
      }
      if (this.isFieldRequired('last_name') && !this.formData['lastName']?.trim()) {
        return 'Last Name is required to continue.';
      }
    }

    if (idx === 1) {
      if (!this.formData['joiningDate']?.trim()) {
        return 'Joining Date is required to continue.';
      }
    }

    if (idx === 3) {
      const mobileRaw = (this.formData['mobile'] || '').trim();
      const digitsOnly = mobileRaw.replace(/\D/g, '');
      if (this.isFieldRequired('phone_number') && !mobileRaw) {
        return 'Mobile Phone is required to continue.';
      }
      if (mobileRaw && digitsOnly.length < 10) {
        return 'Enter a valid 10-digit mobile number.';
      }
      if (this.isFieldRequired('email') && !this.formData['email']?.trim()) {
        return 'Work Email is required to continue.';
      }
    }

    if (idx === 5) {
      if (!this.formData['employmentTypeId']?.trim()) {
        return 'Employment Type is required to continue.';
      }
      if (!this.formData['departmentId']?.trim()) {
        return 'Department is required to continue.';
      }
      if (!this.formData['designationId']?.trim()) {
        return 'Designation is required to continue.';
      }
    }

    if (idx === 9) {
      for (const field of this.dynamicCustomFields()) {
        if (field.isRequired) {
          const val = this.formData['customData']?.[field.fieldKey];
          if (val === undefined || val === null || String(val).trim() === '') {
            return `"${field.fieldLabel}" is required.`;
          }
        }
      }
    }

    return null;
  }

  private onBeforeEnterStep(targetIdx: number): void {
    // Auto-fill Bank Account Holder Name from Step 1 full name when entering Step 8 (index 7)
    if (targetIdx === 7 && !this.formData['accountHolderName']?.trim() && this.fullNameDisplay) {
      this.formData['accountHolderName'] = this.fullNameDisplay;
    }
    // Default emergency relation to Other cleanly if empty
    if (targetIdx === 8 && !this.formData['emergencyRelation']) {
      this.formData['emergencyRelation'] = 'Other';
    }
  }

  goToStep(index: number): void {
    if (index >= 0 && index < this.steps.length) {
      this.onBeforeEnterStep(index);
      this.currentStepIndex.set(index);
      this.errorMessage.set('');
    }
  }

  nextStep(): void {
    const idx = this.currentStepIndex();
    const err = this.validateStep(idx);
    if (err) {
      this.errorMessage.set(err);
      return;
    }

    if (idx > this.maxCompletedStep()) {
      this.maxCompletedStep.set(idx);
    }
    this.saveDraft();
    this.errorMessage.set('');

    if (idx < this.steps.length - 1) {
      const nextIdx = idx + 1;
      this.onBeforeEnterStep(nextIdx);
      this.currentStepIndex.set(nextIdx);
    } else {
      this.submitEmployee();
    }
  }

  previousStep(): void {
    const idx = this.currentStepIndex();
    if (idx > 0) {
      this.currentStepIndex.set(idx - 1);
      this.errorMessage.set('');
    }
  }

  cancel(): void {
    this.router.navigate(['/employees']);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        this.formData['photoUrl'] = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removePhoto(): void {
    this.formData['photoUrl'] = '';
  }

  private toggleIdInList(key: string, id: string | number): void {
    const list: string[] = [...(this.formData[key] || [])];
    const strId = String(id);
    const i = list.indexOf(strId);
    if (i >= 0) {
      list.splice(i, 1);
    } else {
      list.push(strId);
    }
    this.formData[key] = list;
  }

  isSubjectSelected(id: string | number): boolean {
    return (this.formData['subjectIds'] || []).includes(String(id));
  }

  toggleSubject(id: string | number): void {
    this.toggleIdInList('subjectIds', id);
  }

  isClassSelected(id: string | number): boolean {
    return (this.formData['classIds'] || []).includes(String(id));
  }

  toggleClass(id: string | number): void {
    this.toggleIdInList('classIds', id);
  }

  isSectionSelected(id: string | number): boolean {
    return (this.formData['sectionIds'] || []).includes(String(id));
  }

  toggleSection(id: string | number): void {
    this.toggleIdInList('sectionIds', id);
  }

  isClassTeacherSectionSelected(id: string | number): boolean {
    return (this.formData['classTeacherSectionIds'] || []).includes(String(id));
  }

  toggleClassTeacherSection(id: string | number): void {
    this.toggleIdInList('classTeacherSectionIds', id);
  }

  submitEmployee(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    for (const checkIdx of [0, 3, 5, 9]) {
      const err = this.validateStep(checkIdx);
      if (err) {
        this.currentStepIndex.set(checkIdx);
        this.errorMessage.set(err);
        return;
      }
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    // Generate employee id if empty
    const empId =
      this.formData['employeeNumber']?.trim() ||
      this.formData['staffCode']?.trim() ||
      `EMP-${Math.floor(1000 + Math.random() * 9000)}`;

    const customFields: Record<string, any> = {
      staffCode: this.formData['staffCode'] || empId,
      salutation: this.formData['salutation'] || null,
      middleName: this.formData['middleName'] || null,
      confirmationDate: this.formData['confirmationDate'] || null,
      probationEndDate: this.formData['probationEndDate'] || null,
      workShiftId: this.formData['workShiftId'] || null,
      transportRouteId: this.formData['transportRouteId'] || null,
      vehicleId: this.formData['vehicleId'] || null,
      hostelId: this.formData['hostelId'] || null,
      gateAssignmentId: this.formData['gateAssignmentId'] || null,
      religion: this.formData['religion'] || null,
      nationality: this.formData['nationality'] || 'Indian',
      maritalStatus: this.formData['maritalStatus'] || null,
      motherTongue: this.formData['motherTongue'] || null,
      alternateMobile: this.formData['alternateMobile'] || null,
      whatsapp: this.formData['whatsapp'] || null,
      personalEmail: this.formData['personalEmail'] || null,
      officeExtension: this.formData['officeExtension'] || null,
      line1: this.formData['line1'] || null,
      line2: this.formData['line2'] || null,
      city: this.formData['city'] || null,
      state: this.formData['state'] || null,
      country: this.formData['country'] || 'India',
      postalCode: this.formData['postalCode'] || null,
      employeeCategory: this.formData['employeeCategory'] || 'teaching',
      employeeType: this.formData['employeeType'] || 'full_time',
      employmentTypeId: this.formData['employmentTypeId'] || 'permanent',
      reportingManagerId: this.formData['reportingManagerId'] || null,
      roleId: this.formData['roleId'] || null,
      portalUsername: this.formData['portalUsername'] || null,
      subjectIds: this.formData['subjectIds'] || [],
      classIds: this.formData['classIds'] || [],
      sectionIds: this.formData['sectionIds'] || [],
      classTeacherSectionIds: this.formData['classTeacherSectionIds'] || [],
      timetableAssignmentId: this.formData['timetableAssignmentId'] || null,
      photoUrl: this.formData['photoUrl'] || null,
      bankName: this.formData['bankName'] || null,
      ifscCode: this.formData['ifscCode'] || null,
      accountNumber: this.formData['accountNumber'] || null,
      accountHolderName: this.formData['accountHolderName'] || null,
      emergencyName: this.formData['emergencyName'] || null,
      emergencyRelation: this.formData['emergencyRelation'] || null,
      emergencyMobile: this.formData['emergencyMobile'] || null,
      aadhaar: this.formData['aadhaar'] || null,
      pan: this.formData['pan'] || null,
      passport: this.formData['passport'] || null,
      drivingLicence: this.formData['drivingLicence'] || null,
      drivingLicenceExpiry: this.formData['drivingLicenceExpiry'] || null,
      uanNumber: this.formData['uanNumber'] || null,
      esicNumber: this.formData['esicNumber'] || null,
    };

    // Merge Dynamic Form custom attributes (configured by tenant in Form Setup)
    if (this.formData['customData']) {
      Object.assign(customFields, this.formData['customData']);
    }

    const input = {
      organizationId: orgId,
      employeeId: empId,
      firstName: this.formData['firstName'].trim(),
      lastName: this.formData['lastName']?.trim() || '',
      email: this.formData['email']?.trim() || null,
      phoneNumber: this.formData['mobile']?.trim() || null,
      designation: this.formData['designationId'] || null,
      department: this.formData['departmentId'] || null,
      gender: this.formData['gender'] || 'Male',
      dateOfBirth: this.formData['dob'] || null,
      dateOfJoining: this.formData['joiningDate'] || null,
      bloodGroup: this.formData['bloodGroup'] || null,
      emergencyContact: this.formData['emergencyMobile'] || null,
      address: [this.formData['line1'], this.formData['city'], this.formData['state']].filter(Boolean).join(', ') || null,
      status: (this.formData['status'] || 'active').toUpperCase(),
      customFieldsJson: JSON.stringify(customFields),
    };

    this.graphql
      .mutate<{ createTeacher: Teacher }>(CREATE_TEACHER_MUTATION, { input })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          localStorage.removeItem('employee_draft');
          this.router.navigate(['/employees'], {
            queryParams: { created: 'success' },
          });
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Failed to create employee:', err);
          this.errorMessage.set(err.message || 'Failed to create employee record.');
        },
      });
  }
}
