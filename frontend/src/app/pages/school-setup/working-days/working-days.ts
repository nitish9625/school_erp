import { Component, OnInit, signal, computed, inject, effect, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  WorkingDaysConfig,
  WorkingDaysConfigInput,
  DayScheduleItem,
  AcademicSession,
} from '../../../core/interfaces';
import {
  GET_WORKING_DAY_CONFIGS_QUERY,
  GET_ACADEMIC_SESSIONS_QUERY,
  SAVE_WORKING_DAYS_CONFIG_MUTATION,
  TOGGLE_ARCHIVE_WORKING_DAYS_CONFIG_MUTATION,
  DELETE_WORKING_DAYS_CONFIG_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-working-days',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './working-days.html',
})
export class WorkingDaysPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Data signals
  readonly configs = signal<WorkingDaysConfig[]>([]);
  readonly academicSessions = signal<AcademicSession[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // Top Filter signals (Screenshot 1)
  readonly searchSession = signal<string>('');
  readonly filterSessionId = signal<string>('ALL');
  readonly filterArchived = signal<string>('HIDE');

  // Table Level Search (Screenshot 1)
  readonly tableSearch = signal<string>('');
  readonly selectedIds = signal<Set<string>>(new Set());

  // Modals
  readonly isConfigureModalOpen = signal<boolean>(false);
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingConfig = signal<WorkingDaysConfig | null>(null);

  // Form State
  readonly formConfigId = signal<string | null>(null);
  readonly formSessionId = signal<string>('');
  readonly formSaturdayRule = signal<string>('HALF_DAY');

  // Day Schedule form signals
  readonly mondayWorking = signal<boolean>(true);
  readonly mondayHalfDay = signal<boolean>(false);
  readonly mondayHalfDayTime = signal<string>('');

  readonly tuesdayWorking = signal<boolean>(true);
  readonly tuesdayHalfDay = signal<boolean>(false);
  readonly tuesdayHalfDayTime = signal<string>('');

  readonly wednesdayWorking = signal<boolean>(true);
  readonly wednesdayHalfDay = signal<boolean>(false);
  readonly wednesdayHalfDayTime = signal<string>('');

  readonly thursdayWorking = signal<boolean>(true);
  readonly thursdayHalfDay = signal<boolean>(false);
  readonly thursdayHalfDayTime = signal<string>('');

  readonly fridayWorking = signal<boolean>(true);
  readonly fridayHalfDay = signal<boolean>(false);
  readonly fridayHalfDayTime = signal<string>('');

  readonly saturdayWorking = signal<boolean>(true);
  readonly saturdayHalfDay = signal<boolean>(true);
  readonly saturdayHalfDayTime = signal<string>('12:30 PM');

  readonly sundayWorking = signal<boolean>(false);
  readonly sundayHalfDay = signal<boolean>(false);
  readonly sundayHalfDayTime = signal<string>('');

  readonly scheduleList = signal<Array<{ key: DayScheduleItem['key']; label: string }>>([
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
    { key: 'saturday', label: 'Saturday' },
    { key: 'sunday', label: 'Sunday' },
  ]);

  constructor() {
    effect(() => {
      this.currentOrg();
      untracked(() => {
        this.fetchAcademicSessions();
        this.fetchWorkingDayConfigs();
      });
    });
  }

  ngOnInit(): void {
    this.fetchAcademicSessions();
    this.fetchWorkingDayConfigs();
  }

  // ─── Filtered Data Computed ────────────────────────────────────────────────
  readonly filteredConfigs = computed<WorkingDaysConfig[]>(() => {
    let list = this.configs();
    const sessionQuery = this.searchSession().toLowerCase().trim();
    const tableQuery = this.tableSearch().toLowerCase().trim();
    const sessionFilter = this.filterSessionId();
    const archivedFilter = this.filterArchived();

    if (sessionQuery) {
      list = list.filter((c) =>
        c.academicSession?.name?.toLowerCase().includes(sessionQuery) ||
        c.academicSession?.code?.toLowerCase().includes(sessionQuery)
      );
    }

    if (tableQuery) {
      list = list.filter((c) =>
        c.academicSession?.name?.toLowerCase().includes(tableQuery) ||
        c.saturdayRule?.toLowerCase().includes(tableQuery) ||
        c.workingDaysSummary?.toLowerCase().includes(tableQuery) ||
        c.status?.toLowerCase().includes(tableQuery)
      );
    }

    if (sessionFilter !== 'ALL') {
      list = list.filter((c) => String(c.academicSession?.id) === String(sessionFilter));
    }

    if (archivedFilter === 'HIDE') {
      list = list.filter((c) => !c.isArchived);
    }

    return list;
  });

  readonly isAllSelected = computed<boolean>(() => {
    const list = this.filteredConfigs();
    if (list.length === 0) return false;
    const sel = this.selectedIds();
    return list.every((c) => sel.has(c.id));
  });

  // ─── Network Fetch Operations ─────────────────────────────────────────────
  fetchAcademicSessions(): void {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ academicSessions: AcademicSession[] }>(GET_ACADEMIC_SESSIONS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          if (res?.academicSessions) {
            this.academicSessions.set(res.academicSessions);
          }
        },
        error: (err) => {
          console.error('Failed to load academic sessions:', err);
        },
      });
  }

  fetchWorkingDayConfigs(): void {
    this.isLoading.set(true);
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ workingDayConfigs: WorkingDaysConfig[] }>(GET_WORKING_DAY_CONFIGS_QUERY, {
        organizationId: orgId,
        includeArchived: true,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res?.workingDayConfigs) {
            this.configs.set(res.workingDayConfigs);
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err.message || 'Failed to fetch working day configurations.');
        },
      });
  }

  // ─── Day Toggle Helpers ───────────────────────────────────────────────────
  getDayWorking(day: DayScheduleItem['key']): boolean {
    switch (day) {
      case 'monday': return this.mondayWorking();
      case 'tuesday': return this.tuesdayWorking();
      case 'wednesday': return this.wednesdayWorking();
      case 'thursday': return this.thursdayWorking();
      case 'friday': return this.fridayWorking();
      case 'saturday': return this.saturdayWorking();
      case 'sunday': return this.sundayWorking();
    }
  }

  toggleDayWorking(day: DayScheduleItem['key']): void {
    switch (day) {
      case 'monday': this.mondayWorking.update((v) => !v); break;
      case 'tuesday': this.tuesdayWorking.update((v) => !v); break;
      case 'wednesday': this.wednesdayWorking.update((v) => !v); break;
      case 'thursday': this.thursdayWorking.update((v) => !v); break;
      case 'friday': this.fridayWorking.update((v) => !v); break;
      case 'saturday': {
        const next = !this.saturdayWorking();
        this.saturdayWorking.set(next);
        if (!next) {
          this.formSaturdayRule.set('OFF');
          this.saturdayHalfDay.set(false);
        } else {
          this.formSaturdayRule.set(this.saturdayHalfDay() ? 'HALF_DAY' : 'FULL_DAY');
        }
        break;
      }
      case 'sunday': this.sundayWorking.update((v) => !v); break;
    }
  }

  getDayHalfDay(day: DayScheduleItem['key']): boolean {
    switch (day) {
      case 'monday': return this.mondayHalfDay();
      case 'tuesday': return this.tuesdayHalfDay();
      case 'wednesday': return this.wednesdayHalfDay();
      case 'thursday': return this.thursdayHalfDay();
      case 'friday': return this.fridayHalfDay();
      case 'saturday': return this.saturdayHalfDay();
      case 'sunday': return this.sundayHalfDay();
    }
  }

  toggleDayHalfDay(day: DayScheduleItem['key']): void {
    switch (day) {
      case 'monday': this.mondayHalfDay.update((v) => !v); break;
      case 'tuesday': this.tuesdayHalfDay.update((v) => !v); break;
      case 'wednesday': this.wednesdayHalfDay.update((v) => !v); break;
      case 'thursday': this.thursdayHalfDay.update((v) => !v); break;
      case 'friday': this.fridayHalfDay.update((v) => !v); break;
      case 'saturday': {
        const next = !this.saturdayHalfDay();
        this.saturdayHalfDay.set(next);
        if (next) {
          this.saturdayWorking.set(true);
          this.formSaturdayRule.set('HALF_DAY');
          if (!this.saturdayHalfDayTime()) {
            this.saturdayHalfDayTime.set('12:30 PM');
          }
        } else {
          this.formSaturdayRule.set('FULL_DAY');
        }
        break;
      }
      case 'sunday': this.sundayHalfDay.update((v) => !v); break;
    }
  }

  getDayHalfDayTime(day: DayScheduleItem['key']): string {
    switch (day) {
      case 'monday': return this.mondayHalfDayTime();
      case 'tuesday': return this.tuesdayHalfDayTime();
      case 'wednesday': return this.wednesdayHalfDayTime();
      case 'thursday': return this.thursdayHalfDayTime();
      case 'friday': return this.fridayHalfDayTime();
      case 'saturday': return this.saturdayHalfDayTime();
      case 'sunday': return this.sundayHalfDayTime();
    }
  }

  setDayHalfDayTime(day: DayScheduleItem['key'], val: string): void {
    switch (day) {
      case 'monday': this.mondayHalfDayTime.set(val); break;
      case 'tuesday': this.tuesdayHalfDayTime.set(val); break;
      case 'wednesday': this.wednesdayHalfDayTime.set(val); break;
      case 'thursday': this.thursdayHalfDayTime.set(val); break;
      case 'friday': this.fridayHalfDayTime.set(val); break;
      case 'saturday': this.saturdayHalfDayTime.set(val); break;
      case 'sunday': this.sundayHalfDayTime.set(val); break;
    }
  }

  onSaturdayRuleChange(rule: string): void {
    this.formSaturdayRule.set(rule);
    if (rule === 'HALF_DAY') {
      this.saturdayWorking.set(true);
      this.saturdayHalfDay.set(true);
      if (!this.saturdayHalfDayTime()) {
        this.saturdayHalfDayTime.set('12:30 PM');
      }
    } else if (rule === 'FULL_DAY') {
      this.saturdayWorking.set(true);
      this.saturdayHalfDay.set(false);
    } else if (rule === 'OFF') {
      this.saturdayWorking.set(false);
      this.saturdayHalfDay.set(false);
    }
  }

  onSessionSelectChange(sessionId: string): void {
    this.formSessionId.set(sessionId);
    // Check if configuration already exists for this session
    const existing = this.configs().find((c) => String(c.academicSession?.id) === String(sessionId));
    if (existing) {
      this.populateFormWithConfig(existing);
    }
  }

  // ─── Modal Open & Form Setup ──────────────────────────────────────────────
  openConfigureModal(config?: WorkingDaysConfig): void {
    this.errorMessage.set('');
    if (config) {
      this.populateFormWithConfig(config);
    } else {
      // Pick current or first session by default
      const currentSession = this.academicSessions().find((s) => s.isCurrent) || this.academicSessions()[0];
      const targetSessionId = currentSession ? String(currentSession.id) : '';
      const existing = this.configs().find((c) => String(c.academicSession?.id) === targetSessionId);

      if (existing) {
        this.populateFormWithConfig(existing);
      } else {
        this.formConfigId.set(null);
        this.formSessionId.set(targetSessionId);
        this.formSaturdayRule.set('HALF_DAY');
        this.mondayWorking.set(true);
        this.mondayHalfDay.set(false);
        this.mondayHalfDayTime.set('');
        this.tuesdayWorking.set(true);
        this.tuesdayHalfDay.set(false);
        this.tuesdayHalfDayTime.set('');
        this.wednesdayWorking.set(true);
        this.wednesdayHalfDay.set(false);
        this.wednesdayHalfDayTime.set('');
        this.thursdayWorking.set(true);
        this.thursdayHalfDay.set(false);
        this.thursdayHalfDayTime.set('');
        this.fridayWorking.set(true);
        this.fridayHalfDay.set(false);
        this.fridayHalfDayTime.set('');
        this.saturdayWorking.set(true);
        this.saturdayHalfDay.set(true);
        this.saturdayHalfDayTime.set('12:30 PM');
        this.sundayWorking.set(false);
        this.sundayHalfDay.set(false);
        this.sundayHalfDayTime.set('');
      }
    }
    this.isConfigureModalOpen.set(true);
  }

  private populateFormWithConfig(c: WorkingDaysConfig): void {
    this.formConfigId.set(c.id);
    this.formSessionId.set(String(c.academicSession?.id || ''));
    this.formSaturdayRule.set(c.saturdayRule || 'HALF_DAY');

    this.mondayWorking.set(c.mondayWorking);
    this.mondayHalfDay.set(c.mondayHalfDay);
    this.mondayHalfDayTime.set(c.mondayHalfDayTime || '');

    this.tuesdayWorking.set(c.tuesdayWorking);
    this.tuesdayHalfDay.set(c.tuesdayHalfDay);
    this.tuesdayHalfDayTime.set(c.tuesdayHalfDayTime || '');

    this.wednesdayWorking.set(c.wednesdayWorking);
    this.wednesdayHalfDay.set(c.wednesdayHalfDay);
    this.wednesdayHalfDayTime.set(c.wednesdayHalfDayTime || '');

    this.thursdayWorking.set(c.thursdayWorking);
    this.thursdayHalfDay.set(c.thursdayHalfDay);
    this.thursdayHalfDayTime.set(c.thursdayHalfDayTime || '');

    this.fridayWorking.set(c.fridayWorking);
    this.fridayHalfDay.set(c.fridayHalfDay);
    this.fridayHalfDayTime.set(c.fridayHalfDayTime || '');

    this.saturdayWorking.set(c.saturdayWorking);
    this.saturdayHalfDay.set(c.saturdayHalfDay);
    this.saturdayHalfDayTime.set(c.saturdayHalfDayTime || '12:30 PM');

    this.sundayWorking.set(c.sundayWorking);
    this.sundayHalfDay.set(c.sundayHalfDay);
    this.sundayHalfDayTime.set(c.sundayHalfDayTime || '');
  }

  // ─── Save Configuration ───────────────────────────────────────────────────
  saveConfiguration(): void {
    const sessionId = this.formSessionId();
    if (!sessionId) {
      this.errorMessage.set('Please select an Academic Session.');
      return;
    }

    this.isSaving.set(true);
    const orgId = this.currentOrg()?.id;

    const input: WorkingDaysConfigInput = {
      id: this.formConfigId(),
      academicSessionId: sessionId,
      organizationId: orgId,
      saturdayRule: this.formSaturdayRule(),
      mondayWorking: this.mondayWorking(),
      mondayHalfDay: this.mondayHalfDay(),
      mondayHalfDayTime: this.mondayHalfDayTime() || null,
      tuesdayWorking: this.tuesdayWorking(),
      tuesdayHalfDay: this.tuesdayHalfDay(),
      tuesdayHalfDayTime: this.tuesdayHalfDayTime() || null,
      wednesdayWorking: this.wednesdayWorking(),
      wednesdayHalfDay: this.wednesdayHalfDay(),
      wednesdayHalfDayTime: this.wednesdayHalfDayTime() || null,
      thursdayWorking: this.thursdayWorking(),
      thursdayHalfDay: this.thursdayHalfDay(),
      thursdayHalfDayTime: this.thursdayHalfDayTime() || null,
      fridayWorking: this.fridayWorking(),
      fridayHalfDay: this.fridayHalfDay(),
      fridayHalfDayTime: this.fridayHalfDayTime() || null,
      saturdayWorking: this.saturdayWorking(),
      saturdayHalfDay: this.saturdayHalfDay(),
      saturdayHalfDayTime: this.saturdayHalfDayTime() || '12:30 PM',
      sundayWorking: this.sundayWorking(),
      sundayHalfDay: this.sundayHalfDay(),
      sundayHalfDayTime: this.sundayHalfDayTime() || null,
      status: 'ACTIVE',
      isArchived: false,
    };

    this.graphql
      .mutate<{ saveWorkingDaysConfig: WorkingDaysConfig }>(
        SAVE_WORKING_DAYS_CONFIG_MUTATION,
        { input }
      )
      .subscribe({
        next: (res: { saveWorkingDaysConfig: WorkingDaysConfig }) => {
          this.isSaving.set(false);
          this.isConfigureModalOpen.set(false);
          this.showToast('Working days configuration saved successfully!');
          this.fetchWorkingDayConfigs();
        },
        error: (err: Error) => {
          this.isSaving.set(false);
          this.errorMessage.set(err.message || 'Failed to save working days configuration.');
        },
      });
  }

  // ─── Archive & Delete Actions ─────────────────────────────────────────────
  toggleArchive(c: WorkingDaysConfig): void {
    this.graphql
      .mutate<{ toggleArchiveWorkingDaysConfig: { id: string; isArchived: boolean } }>(
        TOGGLE_ARCHIVE_WORKING_DAYS_CONFIG_MUTATION,
        { id: c.id }
      )
      .subscribe({
        next: () => {
          const action = c.isArchived ? 'restored' : 'archived';
          this.showToast(`Configuration ${action} successfully.`);
          this.fetchWorkingDayConfigs();
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message || 'Failed to toggle archive status.');
        },
      });
  }

  promptDelete(c: WorkingDaysConfig): void {
    this.deletingConfig.set(c);
    this.isDeleteModalOpen.set(true);
  }

  confirmDelete(): void {
    const target = this.deletingConfig();
    if (!target) return;

    this.graphql
      .mutate<{ deleteWorkingDaysConfig: boolean }>(DELETE_WORKING_DAYS_CONFIG_MUTATION, {
        id: target.id,
      })
      .subscribe({
        next: () => {
          this.isDeleteModalOpen.set(false);
          this.deletingConfig.set(null);
          this.showToast('Configuration deleted successfully.');
          this.fetchWorkingDayConfigs();
        },
        error: (err: Error) => {
          this.isDeleteModalOpen.set(false);
          this.errorMessage.set(err.message || 'Failed to delete configuration.');
        },
      });
  }

  // ─── Table Row Selection ──────────────────────────────────────────────────
  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const next = new Set<string>();
    if (checked) {
      for (const item of this.filteredConfigs()) {
        next.add(item.id);
      }
    }
    this.selectedIds.set(next);
  }

  toggleSelectRow(id: string): void {
    const next = new Set(this.selectedIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.selectedIds.set(next);
  }

  formatSaturdayRule(rule?: string): string {
    switch (rule) {
      case 'HALF_DAY': return 'Half Day';
      case 'FULL_DAY': return 'Full Day';
      case 'OFF': return 'Off';
      case 'ALTERNATE_OFF': return 'Alternate Off';
      case 'CUSTOM': return 'Custom';
      default: return rule || 'Half Day';
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set('');
    }, 4000);
  }
}
