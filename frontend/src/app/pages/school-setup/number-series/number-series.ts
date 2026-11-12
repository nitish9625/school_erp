import { Component, OnInit, signal, computed, inject, effect, untracked, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  DataTableComponent,
  TableColumn,
  TableStatCard,
  TableRowAction,
} from '../../../core/shared/data-table';
import { NumberSeries, NumberSeriesInput } from '../../../core/interfaces';
import {
  GET_NUMBER_SERIES_QUERY,
  UPDATE_NUMBER_SERIES_MUTATION,
  TOGGLE_ARCHIVE_NUMBER_SERIES_MUTATION,
  RESET_NUMBER_SERIES_SEQUENCE_MUTATION,
  CREATE_NUMBER_SERIES_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-number-series',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './number-series.html',
})
export class NumberSeriesPage implements OnInit {
  @ViewChild('numberSeriesTable') numberSeriesTable?: DataTableComponent<NumberSeries>;

  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  constructor() {
    effect(() => {
      this.currentOrg();
      untracked(() => {
        this.fetchSeries();
      });
    });
  }

  // Data signals
  readonly allSeries = signal<NumberSeries[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');
  readonly copiedPreview = signal<boolean>(false);

  // Modals state
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isConfigModalOpen = signal<boolean>(false);
  readonly isResetModalOpen = signal<boolean>(false);
  readonly editingSeries = signal<NumberSeries | null>(null);
  readonly resettingSeries = signal<NumberSeries | null>(null);
  readonly isAddMode = signal<boolean>(false);

  // Modal editing form signals
  readonly formName = signal<string>('');
  readonly formCode = signal<string>('');
  readonly formPrefix = signal<string>('');
  readonly formSuffix = signal<string>('');
  readonly formPadding = signal<number>(5);
  readonly formResetRule = signal<string>('NEVER');
  readonly formCampusCode = signal<string>('MAIN');
  readonly formSession = signal<string>('2026-27');
  readonly formIncludeCampus = signal<boolean>(false);
  readonly formIncludeSession = signal<boolean>(false);
  readonly formIncludeFinancialYear = signal<boolean>(false);

  // ─── Stat Cards Metrics (Exact Match to Academic Setup Style) ──────────────
  readonly statCards = computed<TableStatCard[]>(() => {
    const list = this.allSeries();
    const total = list.length;
    const active = list.filter((s) => !s.isArchived).length;
    const sessionReset = list.filter((s) => s.resetRule === 'EVERY_SESSION' && !s.isArchived).length;
    const permanent = list.filter((s) => s.resetRule === 'NEVER' && !s.isArchived).length;
    const campusScoped = list.filter((s) => s.includeCampus && !s.isArchived).length;
    const fyScoped = list.filter((s) => s.includeFinancialYear && !s.isArchived).length;

    return [
      { label: 'TOTAL SERIES', value: total, color: 'blue' },
      { label: 'ACTIVE', value: active, color: 'emerald' },
      { label: 'SESSION-RESET', value: sessionReset, color: 'sky' },
      { label: 'PERMANENT', value: permanent, color: 'purple' },
      { label: 'CAMPUS-SCOPED', value: campusScoped, color: 'amber' },
      { label: 'FINANCIAL YEAR', value: fyScoped, color: 'rose' },
    ];
  });

  // ─── Table Columns Configuration ──────────────────────────────────────────
  readonly tableColumns: TableColumn<NumberSeries>[] = [
    {
      key: 'name',
      header: 'SERIES NAME',
      sortable: true,
      formatter: (val) => val,
      subFormatter: (_, row) => row.code,
      iconFormatter: (_, row) => this.getSeriesIcon(row.code),
    },
    {
      key: 'prefix',
      header: 'PREFIX',
      sortable: true,
      align: 'center',
      width: '110px',
      type: 'badge',
      badgeConfig: {
        default: 'app-badge app-badge-neutral font-mono font-bold px-2.5 py-0.5',
      },
      formatter: (val) => val || '—',
    },
    {
      key: 'resetRule',
      header: 'RESET RULE',
      sortable: true,
      align: 'center',
      type: 'badge',
      badgeConfig: {
        'Every Session': 'app-badge app-badge-accent',
        EVERY_SESSION: 'app-badge app-badge-accent',
        Never: 'app-badge app-badge-neutral',
        NEVER: 'app-badge app-badge-neutral',
        'Every Year': 'app-badge app-badge-warning',
        EVERY_YEAR: 'app-badge app-badge-warning',
        'Every Month': 'app-badge app-badge-purple',
        EVERY_MONTH: 'app-badge app-badge-purple',
      },
      formatter: (val) => this.formatResetRule(val),
    },
    {
      key: 'paddingDigits',
      header: 'PADDING',
      sortable: true,
      align: 'center',
      width: '110px',
      formatter: (val) => `${val ?? 5} digits`,
    },
    {
      key: 'livePreview',
      header: 'LIVE PREVIEW (API)',
      sortable: true,
      align: 'center',
      width: '230px',
      type: 'badge',
      badgeConfig: {
        default: 'app-badge app-badge-primary font-mono font-bold tracking-wide px-3 py-1 text-xs',
      },
      formatter: (val, row) => row.livePreview || this.computePreview(row),
    },
    {
      key: 'currentSequence',
      header: 'CURRENT SEQ',
      sortable: true,
      align: 'center',
      width: '120px',
      formatter: (val) => `#${val ?? 0}`,
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      align: 'center',
      type: 'badge',
      badgeConfig: {
        Active: 'app-badge app-badge-success',
        Archived: 'app-badge app-badge-neutral',
      },
      formatter: (_, row) => (row.isArchived ? 'Archived' : 'Active'),
    },
  ];

  getSeriesIcon(code: string): string {
    const c = (code || '').toLowerCase();
    if (c.includes('transport')) return 'ri-bus-line';
    if (c.includes('library')) return 'ri-book-2-line';
    if (c.includes('certificate')) return 'ri-award-line';
    if (c.includes('invoice')) return 'ri-file-text-line';
    if (c.includes('refund')) return 'ri-refund-2-line';
    if (c.includes('advance')) return 'ri-hand-coin-line';
    if (c.includes('adjustment')) return 'ri-scales-3-line';
    if (c.includes('receipt')) return 'ri-bill-line';
    if (c.includes('employee')) return 'ri-user-star-line';
    if (c.includes('roll')) return 'ri-sort-number-asc';
    if (c.includes('student')) return 'ri-user-smile-line';
    if (c.includes('admission')) return 'ri-user-add-line';
    return 'ri-hashtag';
  }

  // ─── Table Row Actions ─────────────────────────────────────────────────────
  readonly tableRowActions: TableRowAction<NumberSeries>[] = [
    {
      id: 'configure',
      label: 'Configure Series',
      icon: 'ri-settings-4-line',
    },
    {
      id: 'reset-sequence',
      label: 'Reset Sequence Counter',
      icon: 'ri-restart-line',
    },
    {
      id: 'toggle-archive',
      label: 'Archive / Unarchive',
      icon: 'ri-archive-line',
      divider: true,
    },
  ];

  // ─── Modal Live Preview Calculation ───────────────────────────────────────
  readonly modalLivePreview = computed(() => {
    const prefix = this.formPrefix();
    const campus = this.formIncludeCampus() ? this.formCampusCode() : '';
    const session = this.formIncludeSession() ? this.formSession() : '';
    const fy = this.formIncludeFinancialYear() ? '2026' : '';
    const padding = Math.max(1, Math.min(10, this.formPadding() || 5));
    const suffix = this.formSuffix();

    const parts: string[] = [];
    if (prefix) parts.push(prefix);
    if (campus) parts.push(campus);
    if (session) parts.push(session);
    if (fy) parts.push(fy);

    const seqStr = '1'.padStart(padding, '0');
    parts.push(seqStr);

    let res = parts.join('-');
    if (suffix) {
      res = `${res}${suffix}`;
    }
    return res;
  });

  ngOnInit(): void {
    this.fetchSeries();
  }

  fetchSeries(): void {
    const org = this.currentOrg();
    this.isLoading.set(true);

    this.graphql
      .query<{ numberSeries: NumberSeries[] }>(GET_NUMBER_SERIES_QUERY, {
        organizationId: org?.id || null,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const list = res?.numberSeries || [];
          this.allSeries.set(list);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to load number series:', err);
          this.errorMessage.set('Could not load number series.');
        },
      });
  }

  // ─── Handle Table Actions ──────────────────────────────────────────────────
  onRowAction(event: { action: string; row: NumberSeries }): void {
    const { action, row } = event;

    if (action === 'configure') {
      this.openConfigModal(row);
    } else if (action === 'reset-sequence') {
      this.resettingSeries.set(row);
      this.isResetModalOpen.set(true);
    } else if (action === 'toggle-archive') {
      this.toggleArchive(row);
    }
  }

  openAddModal(): void {
    this.isAddMode.set(true);
    this.editingSeries.set(null);
    this.formName.set('');
    this.formCode.set('');
    this.formPrefix.set('');
    this.formSuffix.set('');
    this.formPadding.set(5);
    this.formResetRule.set('NEVER');
    this.formCampusCode.set('MAIN');
    this.formSession.set('2026-27');
    this.formIncludeCampus.set(false);
    this.formIncludeSession.set(false);
    this.formIncludeFinancialYear.set(false);
    this.isConfigModalOpen.set(true);
  }

  openConfigModal(series: NumberSeries): void {
    this.isAddMode.set(false);
    this.editingSeries.set(series);
    this.formName.set(series.name);
    this.formCode.set(series.code);
    this.formPrefix.set(series.prefix || '');
    this.formSuffix.set(series.suffix || '');
    this.formPadding.set(series.paddingDigits || 5);
    this.formResetRule.set(series.resetRule || 'NEVER');
    this.formCampusCode.set(series.campusCodePreview || 'MAIN');
    this.formSession.set(series.sessionPreview || '2026-27');
    this.formIncludeCampus.set(Boolean(series.includeCampus));
    this.formIncludeSession.set(Boolean(series.includeSession));
    this.formIncludeFinancialYear.set(Boolean(series.includeFinancialYear));
    this.isConfigModalOpen.set(true);
  }

  saveConfigModal(): void {
    const org = this.currentOrg();
    this.isSaving.set(true);

    const input: NumberSeriesInput = {
      name: this.formName().trim(),
      code: this.formCode().trim(),
      prefix: this.formPrefix().trim(),
      suffix: this.formSuffix().trim(),
      paddingDigits: Number(this.formPadding() || 5),
      resetRule: this.formResetRule(),
      campusCodePreview: this.formCampusCode().trim(),
      sessionPreview: this.formSession().trim(),
      includeCampus: this.formIncludeCampus(),
      includeSession: this.formIncludeSession(),
      includeFinancialYear: this.formIncludeFinancialYear(),
      organizationId: org?.id || null,
    };

    if (this.isAddMode()) {
      this.graphql
        .mutate<{ createNumberSeries: NumberSeries }>(CREATE_NUMBER_SERIES_MUTATION, { input })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.isConfigModalOpen.set(false);
            this.showToast(`Series "${input.name}" successfully created.`);
            this.fetchSeries();
          },
          error: (err) => {
            this.isSaving.set(false);
            console.error('Failed to create series:', err);
            this.errorMessage.set(err?.message || 'Could not create series.');
          },
        });
    } else {
      const current = this.editingSeries();
      if (!current) return;

      this.graphql
        .mutate<{ updateNumberSeries: NumberSeries }>(UPDATE_NUMBER_SERIES_MUTATION, {
          id: current.id,
          input,
        })
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.isConfigModalOpen.set(false);
            this.showToast(`Saved settings for ${input.name}.`);
            this.fetchSeries();
          },
          error: (err) => {
            this.isSaving.set(false);
            console.error('Failed to update series:', err);
            this.errorMessage.set(err?.message || 'Could not update series.');
          },
        });
    }
  }

  toggleArchive(series: NumberSeries): void {
    this.graphql
      .mutate<{ toggleArchiveNumberSeries: NumberSeries }>(TOGGLE_ARCHIVE_NUMBER_SERIES_MUTATION, {
        id: series.id,
      })
      .subscribe({
        next: (res) => {
          const isArchived = res?.toggleArchiveNumberSeries?.isArchived;
          this.showToast(`${series.name} is now ${isArchived ? 'archived' : 'active'}.`);
          this.fetchSeries();
        },
        error: (err) => {
          console.error('Failed to toggle archive:', err);
          this.errorMessage.set('Could not update archive status.');
        },
      });
  }

  confirmResetSequence(): void {
    const target = this.resettingSeries();
    if (!target) return;

    this.graphql
      .mutate<{ resetNumberSeriesSequence: NumberSeries }>(RESET_NUMBER_SERIES_SEQUENCE_MUTATION, {
        id: target.id,
      })
      .subscribe({
        next: () => {
          this.isResetModalOpen.set(false);
          this.resettingSeries.set(null);
          this.showToast(`Sequence counter reset to 0 for ${target.name}.`);
          this.fetchSeries();
        },
        error: (err) => {
          console.error('Failed to reset sequence:', err);
          this.errorMessage.set('Could not reset sequence counter.');
        },
      });
  }

  copyPreview(text: string): void {
    if (!text || text === '—') return;
    navigator.clipboard.writeText(text).then(() => {
      this.copiedPreview.set(true);
      setTimeout(() => this.copiedPreview.set(false), 2000);
    });
  }

  computePreview(s: NumberSeries): string {
    const parts: string[] = [];
    if (s.prefix) parts.push(s.prefix);
    if (s.includeCampus && s.campusCodePreview) parts.push(s.campusCodePreview);
    if (s.includeSession && s.sessionPreview) parts.push(s.sessionPreview);
    if (s.includeFinancialYear) parts.push('2026');

    const seqNum = (s.currentSequence || 0) + 1;
    const padding = Math.max(1, Math.min(10, s.paddingDigits || 5));
    parts.push(String(seqNum).padStart(padding, '0'));

    let res = parts.join('-');
    if (s.suffix) res = `${res}${s.suffix}`;
    return res;
  }

  formatResetRule(rule?: string | null): string {
    if (!rule) return 'Never';
    switch (rule.toUpperCase()) {
      case 'EVERY_SESSION':
        return 'Every Session';
      case 'EVERY_YEAR':
        return 'Every Year';
      case 'EVERY_MONTH':
        return 'Every Month';
      default:
        return 'Never';
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 4000);
  }
}
