import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  AcademicSession,
  Campus,
  ClassLevel,
  PromotionLog,
  RunPromotionInput,
  PromotionResult,
} from '../../../core/interfaces';
import {
  GET_ACADEMIC_SESSIONS_QUERY,
  GET_CAMPUSES_QUERY,
  GET_CLASS_LEVELS_QUERY,
  GET_PROMOTION_LOGS_QUERY,
  RUN_ACADEMIC_PROMOTION_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-promotion-wizard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './promotion-wizard.html',
})
export class PromotionWizardPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  // Master Data signals
  readonly sessions = signal<AcademicSession[]>([]);
  readonly campuses = signal<Campus[]>([]);
  readonly classes = signal<ClassLevel[]>([]);
  readonly promotionLogs = signal<PromotionLog[]>([]);

  // Form signals (Matching Screenshot 4)
  readonly fromSessionId = signal<string>('');
  readonly toSessionId = signal<string>('');
  readonly sourceClass = signal<string>('All classes');
  readonly targetClass = signal<string>('All classes');
  readonly selectedCampus = signal<string>('Main Campus');

  // Promotion Options Checkboxes (Matching Screenshot 4)
  readonly optCopySubjectMapping = signal<boolean>(true);
  readonly optCopyTeachers = signal<boolean>(true);
  readonly optCopyBellSchedule = signal<boolean>(false);
  readonly optCopyExaminationStructure = signal<boolean>(false);
  readonly optCopyGradingRules = signal<boolean>(true);

  readonly optCopyCurriculum = signal<boolean>(true);
  readonly optCopyWeeklyPeriods = signal<boolean>(true);
  readonly optCopyHomeworkRules = signal<boolean>(false);
  readonly optCopyAssessmentRules = signal<boolean>(true);

  // Execution states
  readonly isRunning = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');
  readonly successResult = signal<PromotionResult | null>(null);

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadPrerequisites();
        this.loadLogs();
      }
    });
  }

  ngOnInit(): void {
    this.loadPrerequisites();
    this.loadLogs();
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
          const current = list.find((s) => s.isCurrent) || list[0];
          if (current) {
            this.fromSessionId.set(String(current.id));
            // Find next session or duplicate
            const next = list.find((s) => s.id !== current.id) || current;
            this.toSessionId.set(String(next.id));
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
            this.selectedCampus.set(list[0].name);
          }
        },
      });

    this.graphql
      .query<{ classLevels: ClassLevel[] }>(GET_CLASS_LEVELS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res) => {
          this.classes.set(res?.classLevels || []);
        },
      });
  }

  loadLogs(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    this.graphql
      .query<{ promotionLogs: PromotionLog[] }>(GET_PROMOTION_LOGS_QUERY, {
        organizationId: orgId,
      })
      .subscribe({
        next: (res) => {
          this.promotionLogs.set(res?.promotionLogs || []);
        },
        error: (err) => console.error('Failed to load promotion logs:', err),
      });
  }

  runPromotion(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const fromId = this.fromSessionId();
    const toId = this.toSessionId();

    if (!orgId || !fromId || !toId) {
      this.errorMessage.set('Please select both From Session and To Session.');
      return;
    }

    if (fromId === toId) {
      this.errorMessage.set('Source and Target sessions must be different.');
      return;
    }

    this.isRunning.set(true);
    this.errorMessage.set('');
    this.successResult.set(null);

    const input: RunPromotionInput = {
      organizationId: orgId,
      fromSessionId: fromId,
      toSessionId: toId,
      sourceClass: this.sourceClass(),
      targetClass: this.targetClass(),
      campuses: [this.selectedCampus()],
      copySubjectMapping: this.optCopySubjectMapping(),
      copyTeachers: this.optCopyTeachers(),
      copyBellSchedule: this.optCopyBellSchedule(),
      copyExaminationStructure: this.optCopyExaminationStructure(),
      copyGradingRules: this.optCopyGradingRules(),
      copyCurriculum: this.optCopyCurriculum(),
      copyWeeklyPeriods: this.optCopyWeeklyPeriods(),
      copyHomeworkRules: this.optCopyHomeworkRules(),
      copyAssessmentRules: this.optCopyAssessmentRules(),
    };

    this.graphql
      .mutate<{ runAcademicPromotion: PromotionResult }>(RUN_ACADEMIC_PROMOTION_MUTATION, { input })
      .subscribe({
        next: (res) => {
          this.isRunning.set(false);
          const result = res?.runAcademicPromotion;
          if (result && result.success) {
            this.successResult.set(result);
            this.showToast('Academic promotion completed successfully!');
            this.loadLogs();
          } else {
            this.errorMessage.set(result?.message || 'Academic promotion failed.');
          }
        },
        error: (err) => {
          this.isRunning.set(false);
          console.error('Error running promotion:', err);
          this.errorMessage.set(err.message || 'Error executing academic promotion.');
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

