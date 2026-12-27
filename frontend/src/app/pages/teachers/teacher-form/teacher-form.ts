import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../../core/services';
import { Teacher, TeacherInput, FormFieldConfig } from '../../../core/interfaces';
import {
  GET_TEACHER_BY_ID_QUERY,
  GET_FORM_FIELD_CONFIGS_QUERY,
  CREATE_TEACHER_MUTATION,
  UPDATE_TEACHER_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-teacher-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './teacher-form.html',
})
export class TeacherFormPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly formFields = signal<FormFieldConfig[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly isEditing = signal<boolean>(false);
  readonly teacherId = signal<string | null>(null);

  readonly formValidationError = signal<string>('');
  readonly errorMessage = signal<string>('');
  readonly successMessage = signal<string>('');

  // Standard Form Model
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
      this.teacherId.set(id);
      this.fetchTeacherById(id);
    } else {
      this.isEditing.set(false);
      this.formData['dateOfJoining'] = new Date().toISOString().substring(0, 10);
      this.formData['employeeId'] = `TCH-${Math.floor(100 + Math.random() * 900)}`;
    }

    this.fetchFormFields();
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

  fetchTeacherById(id: string): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.graphql
      .query<{ teacherById: Teacher }>(GET_TEACHER_BY_ID_QUERY, { id })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const t = res?.teacherById;
          if (!t) {
            this.errorMessage.set('Teacher record not found.');
            return;
          }

          this.formData = {
            employeeId: t.employeeId || '',
            firstName: t.firstName || '',
            lastName: t.lastName || '',
            email: t.email || '',
            phoneNumber: t.phoneNumber || '',
            designation: t.designation || '',
            department: t.department || '',
            qualification: t.qualification || '',
            gender: t.gender || 'Male',
            dateOfBirth: t.dateOfBirth || '',
            dateOfJoining: t.dateOfJoining || '',
            bloodGroup: t.bloodGroup || '',
            emergencyContact: t.emergencyContact || '',
            address: t.address || '',
            status: t.status || 'ACTIVE',
          };

          if (t.customFieldsJson) {
            try {
              this.customData = JSON.parse(t.customFieldsJson);
            } catch (e) {
              this.customData = {};
            }
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err.message || 'Failed to fetch teacher details.');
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

  saveTeacher(): void {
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

    if (!this.formData['employeeId']?.trim()) {
      this.formValidationError.set('Employee ID / Staff Code is required.');
      this.scrollToTop();
      return;
    }
    if (!this.formData['firstName']?.trim()) {
      this.formValidationError.set('First name is required.');
      this.scrollToTop();
      return;
    }

    this.isSaving.set(true);

    const input: TeacherInput = {
      organizationId: this.currentOrg()?.id,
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
      portalPassword: this.formData['portalPassword']?.trim() || null,
    };

    if (this.isEditing() && this.teacherId()) {
      this.graphql
        .mutate<{ updateTeacher: Teacher }>(UPDATE_TEACHER_MUTATION, {
          id: this.teacherId(),
          input,
        })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.successMessage.set('Teacher details successfully updated!');
            setTimeout(() => this.router.navigate(['/teachers']), 700);
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to update teacher.');
            this.scrollToTop();
          },
        });
    } else {
      this.graphql
        .mutate<{ createTeacher: Teacher }>(CREATE_TEACHER_MUTATION, { input })
        .subscribe({
          next: (res) => {
            this.isSaving.set(false);
            const uname = res?.createTeacher?.portalUsername || input.employeeId.toLowerCase();
            const pwd = input.portalPassword || 'teacher123';
            this.successMessage.set(`Teacher created! Portal login ready — Username: ${uname} | Password: ${pwd}`);
            setTimeout(() => this.router.navigate(['/teachers']), 1400);
          },
          error: (err) => {
            this.isSaving.set(false);
            this.formValidationError.set(err.message || 'Failed to create teacher.');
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
    this.router.navigate(['/teachers']);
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
