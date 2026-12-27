import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../../core/services';
import { Student, StudentInput, FormFieldConfig } from '../../../core/interfaces';
import {
  GET_STUDENT_BY_ID_QUERY,
  GET_FORM_FIELD_CONFIGS_QUERY,
  CREATE_STUDENT_MUTATION,
  UPDATE_STUDENT_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-student-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './student-form.html',
})
export class StudentFormPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly formFields = signal<FormFieldConfig[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly isEditing = signal<boolean>(false);
  readonly studentId = signal<string | null>(null);

  readonly formValidationError = signal<string>('');
  readonly errorMessage = signal<string>('');
  readonly successMessage = signal<string>('');

  // Standard Form Model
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
    portalPassword: '',
  };

  // Dynamic Custom Fields Model (key -> value)
  customData: Record<string, any> = {};

  // Standard vs Custom field configs
  readonly standardConfigs = computed(() =>
    this.formFields().filter((f) => !f.isCustom && f.isVisible)
  );

  readonly customConfigs = computed(() =>
    this.formFields().filter((f) => f.isCustom && f.isVisible)
  );

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditing.set(true);
      this.studentId.set(id);
      this.fetchStudentById(id);
    } else {
      this.isEditing.set(false);
      this.formData['dateOfAdmission'] = new Date().toISOString().substring(0, 10);
      this.formData['admissionNumber'] = `ADM-2026-${Math.floor(100 + Math.random() * 900)}`;
    }

    this.fetchFormFields();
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
          const fields = res?.formFieldConfigs || [];
          this.formFields.set(fields);
          if (!this.isEditing()) {
            for (const cfg of fields.filter((f) => f.isCustom && f.isVisible)) {
              if (this.customData[cfg.fieldKey] === undefined) {
                this.customData[cfg.fieldKey] = cfg.defaultValue || '';
              }
            }
          }
        },
      });
  }

  fetchStudentById(id: string): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.graphql
      .query<{ studentById: Student }>(GET_STUDENT_BY_ID_QUERY, { id })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const s = res?.studentById;
          if (!s) {
            this.errorMessage.set('Student record not found.');
            return;
          }

          this.formData = {
            admissionNumber: s.admissionNumber || '',
            rollNumber: s.rollNumber || '',
            firstName: s.firstName || '',
            lastName: s.lastName || '',
            email: s.email || '',
            phoneNumber: s.phoneNumber || '',
            gradeLevel: s.gradeLevel || '',
            section: s.section || '',
            gender: s.gender || 'Male',
            dateOfBirth: s.dateOfBirth || '',
            dateOfAdmission: s.dateOfAdmission || '',
            bloodGroup: s.bloodGroup || '',
            guardianName: s.guardianName || '',
            guardianPhone: s.guardianPhone || '',
            guardianRelation: s.guardianRelation || 'Father',
            address: s.address || '',
            status: s.status || 'ACTIVE',
          };

          if (s.customFieldsJson) {
            try {
              this.customData = JSON.parse(s.customFieldsJson);
            } catch (e) {
              this.customData = {};
            }
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err.message || 'Failed to fetch student details.');
        },
      });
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
    this.errorMessage.set('');

    // Dynamic validation based on Form Setup configuration
    const activeConfigs = this.formFields().filter((f) => f.isVisible && f.isRequired);

    for (const cfg of activeConfigs) {
      if (cfg.isCustom) {
        const val = this.customData[cfg.fieldKey];
        if (val === undefined || val === null || (typeof val === 'string' && !val.trim())) {
          this.formValidationError.set(`Custom field "${cfg.fieldLabel}" is required.`);
          this.scrollToTop();
          return;
        }
      } else {
        const propKey = this.toCamelCase(cfg.fieldKey);
        const val = this.formData[propKey];
        if (val === undefined || val === null || (typeof val === 'string' && !val.trim())) {
          this.formValidationError.set(`Field "${cfg.fieldLabel}" is required.`);
          this.scrollToTop();
          return;
        }
      }
    }

    if (!this.formData['admissionNumber']?.trim()) {
      this.formValidationError.set('Admission Number is required.');
      this.scrollToTop();
      return;
    }
    if (!this.formData['firstName']?.trim()) {
      this.formValidationError.set('First name is required.');
      this.scrollToTop();
      return;
    }

    this.isSaving.set(true);

    const input: StudentInput = {
      organizationId: this.currentOrg()?.id,
      admissionNumber: this.formData['admissionNumber'].trim(),
      rollNumber: this.formData['rollNumber']?.trim() || null,
      firstName: this.formData['firstName'].trim(),
      lastName: this.formData['lastName']?.trim() || '',
      email: this.formData['email']?.trim() || null,
      phoneNumber: this.formData['phoneNumber']?.trim() || null,
      gradeLevel: this.formData['gradeLevel']?.trim() || null,
      section: this.formData['section']?.trim() || null,
      gender: this.formData['gender'] || null,
      dateOfBirth: this.formData['dateOfBirth'] || null,
      dateOfAdmission: this.formData['dateOfAdmission'] || null,
      bloodGroup: this.formData['bloodGroup'] || null,
      guardianName: this.formData['guardianName']?.trim() || null,
      guardianPhone: this.formData['guardianPhone']?.trim() || null,
      guardianRelation: this.formData['guardianRelation'] || null,
      address: this.formData['address']?.trim() || null,
      status: this.formData['status'] || 'ACTIVE',
      customFieldsJson: JSON.stringify(this.customData),
      portalPassword: this.formData['portalPassword']?.trim() || null,
    };

    if (this.isEditing() && this.studentId()) {
      this.graphql
        .mutate<{ updateStudent: Student }>(UPDATE_STUDENT_MUTATION, {
          id: this.studentId(),
          input,
        })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.successMessage.set('Student record successfully updated!');
            setTimeout(() => this.router.navigate(['/students']), 700);
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to update student record.');
            this.scrollToTop();
          },
        });
    } else {
      this.graphql
        .mutate<{ createStudent: Student }>(CREATE_STUDENT_MUTATION, { input })
        .subscribe({
          next: (res) => {
            this.isSaving.set(false);
            const uname = res?.createStudent?.portalUsername || input.admissionNumber.toLowerCase();
            const pwd = input.portalPassword || 'student123';
            this.successMessage.set(`Scholar enrolled! Portal login ready — Username: ${uname} | Password: ${pwd}`);
            setTimeout(() => this.router.navigate(['/students']), 1400);
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to enroll student.');
            this.scrollToTop();
          },
        });
    }
  }

  onCustomImageSelect(event: Event, fieldKey: string): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (!file.type.startsWith('image/')) {
        this.formValidationError.set('Please select a valid image file (PNG, JPG, WEBP).');
        this.scrollToTop();
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        this.formValidationError.set('Image size should be less than 5MB.');
        this.scrollToTop();
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        this.customData[fieldKey] = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeCustomImage(fieldKey: string): void {
    delete this.customData[fieldKey];
  }

  cancel(): void {
    this.router.navigate(['/students']);
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private toCamelCase(str: string): string {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }
}
