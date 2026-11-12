import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { GraphQLService, AuthService } from '../../core/services';
import { FormFieldConfig, FormFieldConfigInput } from '../../core/interfaces';
import {
  GET_FORM_FIELD_CONFIGS_QUERY,
  SAVE_FORM_FIELD_CONFIG_MUTATION,
  TOGGLE_FIELD_REQUIRED_MUTATION,
  TOGGLE_FIELD_VISIBILITY_MUTATION,
  DELETE_CUSTOM_FIELD_MUTATION,
  RESET_FORM_FIELDS_MUTATION,
} from '../../graphql';

@Component({
  selector: 'app-form-setup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './form-setup.html',
})
export class FormSetupPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Active Tab: 'TEACHER' | 'STUDENT'
  readonly activeTab = signal<'TEACHER' | 'STUDENT'>('TEACHER');
  readonly fieldConfigs = signal<FormFieldConfig[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly filterRequiredOnly = signal<boolean>(false);
  readonly isPreviewOpen = signal<boolean>(false);

  // Success / notification message
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Add / Edit Custom Field Modal State
  readonly isFieldModalOpen = signal<boolean>(false);
  readonly isEditing = signal<boolean>(false);
  readonly editingFieldId = signal<string | null>(null);

  readonly modalFieldLabel = signal<string>('');
  readonly modalFieldKey = signal<string>('');
  readonly modalFieldType = signal<string>('text');
  readonly modalIsRequired = signal<boolean>(false);
  readonly modalIsVisible = signal<boolean>(true);
  readonly modalPlaceholder = signal<string>('');
  readonly modalHelpText = signal<string>('');
  readonly modalOptionsRaw = signal<string>('');
  readonly modalIsSaving = signal<boolean>(false);
  readonly modalError = signal<string>('');

  // Delete Confirmation Modal
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingField = signal<FormFieldConfig | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // Quick Edit Modal for standard field
  readonly isStandardEditOpen = signal<boolean>(false);
  readonly editingStandardField = signal<FormFieldConfig | null>(null);
  readonly stdLabel = signal<string>('');
  readonly stdPlaceholder = signal<string>('');
  readonly stdHelpText = signal<string>('');
  readonly stdIsRequired = signal<boolean>(false);
  readonly stdIsVisible = signal<boolean>(true);

  // Filtered field configs
  readonly filteredFields = computed(() => {
    let list = this.fieldConfigs();
    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(
        (f) =>
          f.fieldLabel.toLowerCase().includes(q) ||
          f.fieldKey.toLowerCase().includes(q) ||
          f.fieldType.toLowerCase().includes(q)
      );
    }
    if (this.filterRequiredOnly()) {
      list = list.filter((f) => f.isRequired);
    }
    return list;
  });

  // Separate standard vs custom
  readonly standardFields = computed(() =>
    this.filteredFields().filter((f) => !f.isCustom)
  );

  readonly customFields = computed(() =>
    this.filteredFields().filter((f) => f.isCustom)
  );

  readonly totalFieldsCount = computed(() => this.fieldConfigs().length);
  readonly requiredCount = computed(
    () => this.fieldConfigs().filter((f) => f.isRequired && f.isVisible).length
  );
  readonly optionalCount = computed(
    () => this.fieldConfigs().filter((f) => !f.isRequired && f.isVisible).length
  );
  readonly customCount = computed(
    () => this.fieldConfigs().filter((f) => f.isCustom).length
  );

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['tab'] === 'STUDENT' || params['tab'] === 'student') {
        this.activeTab.set('STUDENT');
      } else {
        this.activeTab.set('TEACHER');
      }
      this.fetchFieldConfigs();
    });
  }

  setTab(tab: 'TEACHER' | 'STUDENT'): void {
    if (this.activeTab() === tab) return;
    this.activeTab.set(tab);
    this.searchQuery.set('');
    this.fetchFieldConfigs();
  }

  fetchFieldConfigs(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    const orgId = this.currentOrg()?.id;

    this.graphql
      .query<{ formFieldConfigs: FormFieldConfig[] }>(
        GET_FORM_FIELD_CONFIGS_QUERY,
        {
          formType: this.activeTab(),
          organizationId: orgId,
        }
      )
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.fieldConfigs.set(res?.formFieldConfigs || []);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(
            err.message || 'Failed to load form field configurations.'
          );
        },
      });
  }

  toggleRequired(field: FormFieldConfig): void {
    const newStatus = !field.isRequired;
    // Optimistic UI update
    this.fieldConfigs.update((list) =>
      list.map((f) => (f.id === field.id ? { ...f, isRequired: newStatus } : f))
    );

    this.graphql
      .mutate(TOGGLE_FIELD_REQUIRED_MUTATION, {
        fieldId: field.id,
        isRequired: newStatus,
      })
      .subscribe({
        next: () => {
          this.showToast(
            `Field "${field.fieldLabel}" is now ${
              newStatus ? 'REQUIRED' : 'OPTIONAL'
            }.`
          );
        },
        error: (err) => {
          // Revert on error
          this.fieldConfigs.update((list) =>
            list.map((f) =>
              f.id === field.id ? { ...f, isRequired: !newStatus } : f
            )
          );
          this.errorMessage.set(
            err.message || 'Failed to update field requirement setting.'
          );
        },
      });
  }

  toggleVisibility(field: FormFieldConfig): void {
    const newStatus = !field.isVisible;
    this.fieldConfigs.update((list) =>
      list.map((f) => (f.id === field.id ? { ...f, isVisible: newStatus } : f))
    );

    this.graphql
      .mutate(TOGGLE_FIELD_VISIBILITY_MUTATION, {
        fieldId: field.id,
        isVisible: newStatus,
      })
      .subscribe({
        next: () => {
          this.showToast(
            `Field "${field.fieldLabel}" is now ${
              newStatus ? 'VISIBLE' : 'HIDDEN'
            }.`
          );
        },
        error: (err) => {
          this.fieldConfigs.update((list) =>
            list.map((f) =>
              f.id === field.id ? { ...f, isVisible: !newStatus } : f
            )
          );
          this.errorMessage.set(
            err.message || 'Failed to update field visibility.'
          );
        },
      });
  }

  openAddFieldModal(): void {
    this.isEditing.set(false);
    this.editingFieldId.set(null);
    this.modalFieldLabel.set('');
    this.modalFieldKey.set('');
    this.modalFieldType.set('text');
    this.modalIsRequired.set(false);
    this.modalIsVisible.set(true);
    this.modalPlaceholder.set('');
    this.modalHelpText.set('');
    this.modalOptionsRaw.set('');
    this.modalError.set('');
    this.isFieldModalOpen.set(true);
  }

  openEditFieldModal(field: FormFieldConfig): void {
    this.isEditing.set(true);
    this.editingFieldId.set(field.id);
    this.modalFieldLabel.set(field.fieldLabel);
    this.modalFieldKey.set(field.fieldKey);
    this.modalFieldType.set(field.fieldType);
    this.modalIsRequired.set(field.isRequired);
    this.modalIsVisible.set(field.isVisible);
    this.modalPlaceholder.set(field.placeholder || '');
    this.modalHelpText.set(field.helpText || '');
    this.modalOptionsRaw.set(
      field.options && field.options.length ? field.options.join(', ') : ''
    );
    this.modalError.set('');
    this.isFieldModalOpen.set(true);
  }

  onLabelInput(val: string): void {
    this.modalFieldLabel.set(val);
    if (!this.isEditing()) {
      // Auto-generate key
      const slug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      this.modalFieldKey.set(slug ? `custom_${slug}` : '');
    }
  }

  saveCustomField(): void {
    const label = this.modalFieldLabel().trim();
    if (!label) {
      this.modalError.set('Field label is required.');
      return;
    }

    let key = this.modalFieldKey().trim();
    if (!key) {
      key = `custom_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    }

    const type = this.modalFieldType();
    let options: string[] = [];
    if (type === 'select') {
      const raw = this.modalOptionsRaw().trim();
      if (!raw) {
        this.modalError.set(
          'Please specify at least 2 dropdown options (separated by commas).'
        );
        return;
      }
      options = raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (options.length < 1) {
        this.modalError.set('Please provide valid options.');
        return;
      }
    }

    this.modalIsSaving.set(true);
    this.modalError.set('');

    const input: FormFieldConfigInput = {
      id: this.isEditing() ? this.editingFieldId() : null,
      formType: this.activeTab(),
      fieldKey: key,
      fieldLabel: label,
      fieldType: type,
      isCustom: true,
      isRequired: this.modalIsRequired(),
      isVisible: this.modalIsVisible(),
      placeholder: this.modalPlaceholder().trim() || null,
      helpText: this.modalHelpText().trim() || null,
      options: options.length ? options : null,
      organizationId: this.currentOrg()?.id || null,
    };

    this.graphql
      .mutate<{ saveFormFieldConfig: FormFieldConfig }>(
        SAVE_FORM_FIELD_CONFIG_MUTATION,
        { input }
      )
      .subscribe({
        next: (res) => {
          this.modalIsSaving.set(false);
          this.isFieldModalOpen.set(false);
          this.showToast(
            this.isEditing()
              ? `Custom field "${label}" updated!`
              : `Custom field "${label}" created successfully!`
          );
          this.fetchFieldConfigs();
        },
        error: (err) => {
          this.modalIsSaving.set(false);
          this.modalError.set(err.message || 'Failed to save field configuration.');
        },
      });
  }

  // Quick Edit Standard Field
  openEditStandardModal(field: FormFieldConfig): void {
    this.editingStandardField.set(field);
    this.stdLabel.set(field.fieldLabel);
    this.stdPlaceholder.set(field.placeholder || '');
    this.stdHelpText.set(field.helpText || '');
    this.stdIsRequired.set(field.isRequired);
    this.stdIsVisible.set(field.isVisible);
    this.isStandardEditOpen.set(true);
  }

  saveStandardField(): void {
    const field = this.editingStandardField();
    if (!field) return;

    const input: FormFieldConfigInput = {
      id: field.id,
      formType: field.formType,
      fieldKey: field.fieldKey,
      fieldLabel: this.stdLabel().trim() || field.fieldLabel,
      fieldType: field.fieldType,
      isCustom: false,
      isRequired: this.stdIsRequired(),
      isVisible: this.stdIsVisible(),
      placeholder: this.stdPlaceholder().trim() || null,
      helpText: this.stdHelpText().trim() || null,
      options: field.options,
      organizationId: this.currentOrg()?.id || null,
    };

    this.graphql
      .mutate<{ saveFormFieldConfig: FormFieldConfig }>(
        SAVE_FORM_FIELD_CONFIG_MUTATION,
        { input }
      )
      .subscribe({
        next: () => {
          this.isStandardEditOpen.set(false);
          this.showToast(`Standard field "${field.fieldLabel}" updated.`);
          this.fetchFieldConfigs();
        },
        error: (err) => {
          this.errorMessage.set(err.message || 'Failed to update field.');
        },
      });
  }

  // Delete Custom Field
  confirmDelete(field: FormFieldConfig): void {
    this.deletingField.set(field);
    this.isDeleteModalOpen.set(true);
  }

  deleteField(): void {
    const field = this.deletingField();
    if (!field) return;

    this.isDeleting.set(true);
    this.graphql
      .mutate<{ deleteCustomField: boolean }>(DELETE_CUSTOM_FIELD_MUTATION, {
        fieldId: field.id,
      })
      .subscribe({
        next: () => {
          this.isDeleting.set(false);
          this.isDeleteModalOpen.set(false);
          this.showToast(`Field "${field.fieldLabel}" deleted.`);
          this.fetchFieldConfigs();
        },
        error: (err) => {
          this.isDeleting.set(false);
          this.errorMessage.set(err.message || 'Failed to delete field.');
        },
      });
  }

  // Reset to Defaults
  resetDefaults(): void {
    if (
      !confirm(
        `Are you sure you want to reset all standard fields for ${this.activeTab()} form back to system defaults? Custom fields will be preserved.`
      )
    ) {
      return;
    }

    this.isLoading.set(true);
    this.graphql
      .mutate(RESET_FORM_FIELDS_MUTATION, {
        formType: this.activeTab(),
        organizationId: this.currentOrg()?.id,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.showToast('Reset standard fields to default configuration.');
          this.fetchFieldConfigs();
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err.message || 'Failed to reset fields.');
        },
      });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 4000);
  }

  getTypeBadgeClass(type: string): string {
    switch (type) {
      case 'text':
        return 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/60';
      case 'email':
        return 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-900/60';
      case 'phone':
        return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60';
      case 'select':
        return 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-900/60';
      case 'date':
        return 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60';
      case 'textarea':
        return 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900/60';
      case 'number':
        return 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60';
      case 'checkbox':
        return 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-900/60';
      case 'image':
        return 'bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 border-pink-200 dark:border-pink-900/60';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  }
}

