import { Component, OnInit, signal, computed, inject, effect, untracked, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import {
  DataTableComponent,
  TableColumn,
  TableStatCard,
  TableRowAction,
  DynamicFormField,
} from '../../../core/shared/data-table';
import {
  ClassLevel,
  ClassLevelInput,
  Section,
  SectionInput,
  Campus,
  AcademicSession,
  Shift,
  ClassSectionMapping,
} from '../../../core/interfaces';
import {
  GET_CLASS_LEVELS_QUERY,
  CREATE_CLASS_LEVEL_MUTATION,
  UPDATE_CLASS_LEVEL_MUTATION,
  DELETE_CLASS_LEVEL_MUTATION,
  TOGGLE_ARCHIVE_CLASS_LEVEL_MUTATION,
  GET_SECTIONS_QUERY,
  CREATE_SECTION_MUTATION,
  UPDATE_SECTION_MUTATION,
  DELETE_SECTION_MUTATION,
  TOGGLE_ARCHIVE_SECTION_MUTATION,
  GET_CLASS_SECTION_MAPPINGS_SETUP_QUERY,
  SAVE_CLASS_SECTION_MAPPINGS_MUTATION,
  REMOVE_CLASS_SECTION_MAPPING_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-classes',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './classes.html',
})
export class ClassesPage implements OnInit {
  @ViewChild('classesDataTable') classesDataTable?: DataTableComponent<ClassLevel>;
  @ViewChild('sectionsDataTable') sectionsDataTable?: DataTableComponent<Section>;

  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  constructor() {
    effect(() => {
      this.currentOrg();
      untracked(() => {
        this.loadAllData();
      });
    });
  }

  // Active top tab: Classes / Sections / Class-Section Mapping
  readonly activeTab = signal<'classes' | 'sections' | 'mapping'>('classes');

  // Shared state
  readonly isLoading = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  // ─── Classes Data ──────────────────────────────────────────────────────────
  readonly classLevels = signal<ClassLevel[]>([]);
  readonly isHelpModalOpen = signal<boolean>(false);
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly deletingClass = signal<ClassLevel | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // ─── Sections Data ────────────────────────────────────────────────────────
  readonly sections = signal<Section[]>([]);
  readonly totalSections = computed(() => this.sections().length);
  readonly isDeleteSectionModalOpen = signal<boolean>(false);
  readonly deletingSection = signal<Section | null>(null);
  readonly isDeletingSection = signal<boolean>(false);

  // ─── Class-Section Mapping Data ───────────────────────────────────────────
  readonly campuses = signal<Campus[]>([]);
  readonly academicSessions = signal<AcademicSession[]>([]);
  readonly shifts = signal<Shift[]>([]);
  readonly selectedCampusId = signal<string>('');
  readonly selectedSessionId = signal<string>('');
  readonly selectedShiftId = signal<string>('');
  readonly mappings = signal<Record<string, string[]>>({});
  readonly isSavingMappings = signal<boolean>(false);

  // ─── Stat Cards Metrics (Shared Across Tabs) ──────────────────────────────
  readonly statCards = computed<TableStatCard[]>(() => {
    const list = this.classLevels().filter((c) => !c.isArchived);
    const groupOf = (c: ClassLevel) => this.resolveClassGroup(c.classGroup, c.name);

    const prePrimaryCount = list.filter((c) => groupOf(c) === 'PRE_PRIMARY').length;
    const primaryCount = list.filter((c) => groupOf(c) === 'PRIMARY').length;
    const middleCount = list.filter((c) => groupOf(c) === 'MIDDLE').length;
    const highSchoolCount = list.filter((c) => groupOf(c) === 'HIGH_SCHOOL').length;
    const higherSecCount = list.filter((c) => groupOf(c) === 'HIGHER_SECONDARY').length;

    const secCount = this.sections().filter((s) => !s.isArchived).length;

    return [
      { label: 'PRE-PRIMARY', value: prePrimaryCount, color: 'rose' },
      { label: 'PRIMARY', value: primaryCount, color: 'amber' },
      { label: 'MIDDLE', value: middleCount, color: 'emerald' },
      { label: 'HIGH SCHOOL', value: highSchoolCount, color: 'sky' },
      { label: 'HIGHER SECONDARY', value: higherSecCount, color: 'purple' },
      { label: 'SECTIONS', value: secCount, color: 'blue' },
    ];
  });

  // ─── Table Columns Configuration: Classes ─────────────────────────────────
  readonly classTableColumns: TableColumn<ClassLevel>[] = [
    {
      key: 'name',
      header: 'CLASS NAME',
      sortable: true,
    },
    {
      key: 'classGroup',
      header: 'GROUP',
      sortable: true,
      formatter: (val, row) => this.formatGroupLabel(this.resolveClassGroup(val, row.name)),
    },
    {
      key: 'shortName',
      header: 'SHORT NAME',
      sortable: true,
      formatter: (val, row) => val || row.code || '—',
    },
    {
      key: 'displayOrder',
      header: 'DISPLAY ORDER',
      sortable: true,
      align: 'center',
      width: '130px',
      formatter: (val, row) => String(val ?? row.orderIndex ?? 1),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      type: 'badge',
      badgeConfig: {
        Active: 'app-badge app-badge-success',
        ACTIVE: 'app-badge app-badge-success',
        Inactive: 'app-badge app-badge-neutral',
        INACTIVE: 'app-badge app-badge-neutral',
        Archived: 'app-badge app-badge-info',
        ARCHIVED: 'app-badge app-badge-info',
      },
      formatter: (val, row) => {
        if (row.isArchived) return 'Archived';
        return val ? String(val).charAt(0).toUpperCase() + String(val).slice(1).toLowerCase() : (row.isActive ? 'Active' : 'Inactive');
      },
    },
  ];

  // ─── Table Columns Configuration: Sections (Matches Screenshot 1) ─────────
  readonly sectionTableColumns: TableColumn<Section>[] = [
    {
      key: 'displayOrder',
      header: 'DISPLAY ORDER',
      sortable: true,
      align: 'center',
      width: '140px',
      formatter: (val) => String(val ?? 1),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      type: 'badge',
      badgeConfig: {
        Active: 'app-badge app-badge-success',
        ACTIVE: 'app-badge app-badge-success',
        Inactive: 'app-badge app-badge-neutral',
        INACTIVE: 'app-badge app-badge-neutral',
        Archived: 'app-badge app-badge-info',
        ARCHIVED: 'app-badge app-badge-info',
      },
      formatter: (val, row) => {
        if (row.isArchived) return 'Archived';
        return val ? String(val).charAt(0).toUpperCase() + String(val).slice(1).toLowerCase() : (row.isActive ? 'Active' : 'Inactive');
      },
    },
    {
      key: 'name',
      header: 'SECTION NAME',
      sortable: true,
    },
  ];

  // ─── Dynamic Add/Edit Modal Form Fields: Classes ──────────────────────────
  readonly classFormFields: DynamicFormField[] = [
    {
      name: 'name',
      label: 'Class Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Class 1, Grade 5, Kindergarten',
      colSpan: 1,
    },
    {
      name: 'shortName',
      label: 'Short Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. 1, 5, KG',
      colSpan: 1,
    },
    {
      name: 'classGroup',
      label: 'Class group',
      type: 'select',
      defaultValue: '',
      helpText: 'Leave blank and we pick from the class name. Playgroup, Nursery, LKG, UKG, KG · Classes 1 to 5 · Classes 6 to 8 · Classes 9 and 10 · Classes 11 and 12',
      options: [
        { label: '—', value: '' },
        { label: 'Pre-primary', value: 'Pre-primary' },
        { label: 'Primary', value: 'Primary' },
        { label: 'Middle', value: 'Middle' },
        { label: 'High school', value: 'High school' },
        { label: 'Higher secondary', value: 'Higher secondary' },
      ],
      colSpan: 1,
    },
    {
      name: 'displayOrder',
      label: 'Display Order',
      type: 'number',
      defaultValue: 1,
      colSpan: 1,
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      required: true,
      defaultValue: 'Active',
      options: [
        { label: 'Active', value: 'Active' },
        { label: 'Inactive', value: 'Inactive' },
        { label: 'Archived', value: 'Archived' },
      ],
      colSpan: 1,
    },
  ];

  // ─── Dynamic Add/Edit Modal Form Fields: Sections (Matches Screenshot 3) ──
  readonly sectionFormFields: DynamicFormField[] = [
    {
      name: 'name',
      label: 'Section Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Sec - A, Sec - B',
      colSpan: 1,
    },
    {
      name: 'displayOrder',
      label: 'Display Order',
      type: 'number',
      defaultValue: 1,
      colSpan: 1,
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      required: true,
      defaultValue: 'Active',
      options: [
        { label: 'Active', value: 'Active' },
        { label: 'Inactive', value: 'Inactive' },
        { label: 'Archived', value: 'Archived' },
      ],
      colSpan: 1,
    },
  ];

  // ─── Row Actions: Classes ─────────────────────────────────────────────────
  readonly classRowActions: TableRowAction<ClassLevel>[] = [
    {
      id: 'edit',
      label: 'Edit Class',
      icon: 'ri-edit-line',
    },
    {
      id: 'toggle-archive',
      label: 'Archive / Unarchive',
      icon: 'ri-archive-line',
    },
    {
      id: 'delete',
      label: 'Delete Class',
      icon: 'ri-delete-bin-line',
      danger: true,
      divider: true,
    },
  ];

  // ─── Row Actions: Sections ────────────────────────────────────────────────
  readonly sectionRowActions: TableRowAction<Section>[] = [
    {
      id: 'edit',
      label: 'Edit Section',
      icon: 'ri-edit-line',
    },
    {
      id: 'toggle-archive',
      label: 'Archive / Unarchive',
      icon: 'ri-archive-line',
    },
    {
      id: 'delete',
      label: 'Delete Section',
      icon: 'ri-delete-bin-line',
      danger: true,
      divider: true,
    },
  ];

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData(): void {
    this.fetchClassLevels();
    this.fetchSections();
    this.fetchClassSectionMappingsSetup();
  }

  setTab(tab: 'classes' | 'sections' | 'mapping'): void {
    this.activeTab.set(tab);
    if (tab === 'mapping') {
      this.fetchClassSectionMappingsSetup();
    }
  }

  // ─── Fetch Class Levels ───────────────────────────────────────────────────
  fetchClassLevels(): void {
    const org = this.currentOrg();
    const orgId = org?.id;

    this.isLoading.set(true);
    this.graphql
      .query<{ classLevels: any[] }>(GET_CLASS_LEVELS_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          const rawList = res?.classLevels || [];
          const normalized: ClassLevel[] = rawList.map((item) => ({
            id: item.id,
            name: item.name,
            shortName: item.shortName || item.code,
            code: item.code,
            classGroup: item.classGroup,
            displayOrder: item.displayOrder ?? item.orderIndex ?? 1,
            orderIndex: item.orderIndex ?? item.displayOrder ?? 1,
            status: item.status || (item.isActive ? 'Active' : 'Inactive'),
            isActive: item.isActive,
            isArchived: item.isArchived,
            sectionsCount: item.sectionsCount ?? 0,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
            organization: item.organization,
          }));
          this.classLevels.set(normalized);
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error('Failed to fetch class levels:', err);
          this.errorMessage.set('Could not load academic classes.');
        },
      });
  }

  // ─── Fetch Sections ───────────────────────────────────────────────────────
  fetchSections(): void {
    const org = this.currentOrg();
    const orgId = org?.id;

    this.graphql
      .query<{ sections: any[] }>(GET_SECTIONS_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => {
          const rawList = res?.sections || [];
          const normalized: Section[] = rawList.map((item) => ({
            id: item.id,
            name: item.name,
            displayOrder: item.displayOrder ?? 1,
            status: item.status || (item.isActive ? 'Active' : 'Inactive'),
            capacity: item.capacity ?? 40,
            isActive: item.isActive,
            isArchived: item.isArchived,
            classLevel: item.classLevel,
            organization: item.organization,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          }));
          this.sections.set(normalized);
        },
        error: (err) => {
          console.error('Failed to fetch sections:', err);
        },
      });
  }

  // ─── Fetch Mapping Setup (Campuses, Sessions, Shifts, Mappings) ────────────
  fetchClassSectionMappingsSetup(): void {
    const org = this.currentOrg();
    const orgId = org?.id;

    this.graphql
      .query<{
        campuses: any[];
        academicSessions: any[];
        shifts: any[];
        classLevels: any[];
        sections: any[];
        classSectionMappings: any[];
      }>(GET_CLASS_SECTION_MAPPINGS_SETUP_QUERY, {
        organizationId: orgId || null,
        campusId: this.selectedCampusId() || null,
        academicSessionId: this.selectedSessionId() || null,
        shiftId: this.selectedShiftId() || null,
      })
      .subscribe({
        next: (res) => {
          const camps = res?.campuses || [];
          const sess = res?.academicSessions || [];
          const shfs = res?.shifts || [];
          const clss = res?.classLevels || [];
          const secs = res?.sections || [];
          const maps = res?.classSectionMappings || [];

          this.campuses.set(camps);
          this.academicSessions.set(sess);
          this.shifts.set(shfs);

          if (!this.selectedCampusId() && camps.length > 0) {
            const main = camps.find((c: any) => c.isMain) || camps[0];
            this.selectedCampusId.set(main.id);
          }

          if (!this.selectedSessionId() && sess.length > 0) {
            const curr = sess.find((s: any) => s.isCurrent) || sess[0];
            this.selectedSessionId.set(curr.id);
          }

          if (!this.selectedShiftId() && shfs.length > 0) {
            this.selectedShiftId.set(shfs[0].id);
          }

          if (clss.length > 0) {
            this.classLevels.set(
              clss.map((item) => ({
                id: item.id,
                name: item.name,
                shortName: item.shortName || item.code,
                code: item.code,
                classGroup: item.classGroup,
                displayOrder: item.displayOrder ?? 1,
                status: item.status || 'Active',
                isActive: item.isActive,
                isArchived: item.isArchived,
              }))
            );
          }

          if (secs.length > 0) {
            this.sections.set(
              secs.map((item) => ({
                id: item.id,
                name: item.name,
                displayOrder: item.displayOrder ?? 1,
                status: item.status || 'Active',
                isActive: item.isActive,
                isArchived: item.isArchived,
              }))
            );
          }

          // Build dictionary of classLevelId -> array of sectionIds
          const mappingDict: Record<string, string[]> = {};
          maps.forEach((m: any) => {
            const cId = m.classLevel?.id;
            const sId = m.section?.id;
            if (cId && sId) {
              if (!mappingDict[cId]) {
                mappingDict[cId] = [];
              }
              if (!mappingDict[cId].includes(sId)) {
                mappingDict[cId].push(sId);
              }
            }
          });
          this.mappings.set(mappingDict);
        },
        error: (err) => {
          console.error('Failed to load class-section mappings setup:', err);
        },
      });
  }

  onMappingFilterChange(): void {
    this.fetchClassSectionMappingsSetup();
  }

  isSectionMapped(classId: string, sectionId: string): boolean {
    const list = this.mappings()[classId] || [];
    return list.includes(sectionId);
  }

  toggleSectionMapping(classId: string, sectionId: string): void {
    const current = { ...this.mappings() };
    const list = [...(current[classId] || [])];
    const index = list.indexOf(sectionId);
    if (index > -1) {
      list.splice(index, 1);
    } else {
      list.push(sectionId);
    }
    current[classId] = list;
    this.mappings.set(current);
  }

  removeMapping(cls: ClassLevel): void {
    const current = { ...this.mappings() };
    current[cls.id] = [];
    this.mappings.set(current);

    const org = this.currentOrg();
    this.graphql
      .mutate<{ removeClassSectionMapping: boolean }>(REMOVE_CLASS_SECTION_MAPPING_MUTATION, {
        classLevelId: cls.id,
        organizationId: org?.id || null,
        campusId: this.selectedCampusId() || null,
        academicSessionId: this.selectedSessionId() || null,
        shiftId: this.selectedShiftId() || null,
      })
      .subscribe({
        next: () => {
          this.showToast(`Mappings cleared for ${cls.name}.`);
          this.fetchClassLevels();
        },
        error: (err) => {
          console.error('Failed to remove mappings:', err);
          this.errorMessage.set('Could not clear section mappings.');
        },
      });
  }

  saveMappings(): void {
    const org = this.currentOrg();
    this.isSavingMappings.set(true);

    const entries = Object.entries(this.mappings()).map(([classLevelId, sectionIds]) => ({
      classLevelId,
      sectionIds,
    }));

    this.graphql
      .mutate<{ saveClassSectionMappings: any[] }>(SAVE_CLASS_SECTION_MAPPINGS_MUTATION, {
        input: {
          organizationId: org?.id || null,
          campusId: this.selectedCampusId() || null,
          academicSessionId: this.selectedSessionId() || null,
          shiftId: this.selectedShiftId() || null,
          mappings: entries,
        },
      })
      .subscribe({
        next: () => {
          this.isSavingMappings.set(false);
          this.showToast('Class–Section mappings saved successfully!');
          this.fetchClassLevels();
        },
        error: (err) => {
          this.isSavingMappings.set(false);
          console.error('Failed to save mappings:', err);
          this.errorMessage.set(err?.message || 'Could not save mappings.');
        },
      });
  }

  // ─── Form Submission: Classes ─────────────────────────────────────────────
  onClassFormSubmit(event: { mode: 'add' | 'edit'; data: Record<string, any>; rowId?: any }): void {
    const { mode, data, rowId } = event;
    const org = this.currentOrg();

    const statusVal = data['status'] || 'Active';
    const input: ClassLevelInput = {
      name: data['name']?.trim(),
      shortName: data['shortName']?.trim() || null,
      classGroup: data['classGroup'] || null,
      displayOrder: Number(data['displayOrder'] || 1),
      status: statusVal,
      isActive: statusVal === 'Active',
      isArchived: statusVal === 'Archived',
      organizationId: org?.id || null,
    };

    if (mode === 'add') {
      this.graphql.mutate<{ createClassLevel: any }>(CREATE_CLASS_LEVEL_MUTATION, { input }).subscribe({
        next: () => {
          this.showToast('Class successfully created.');
          this.fetchClassLevels();
        },
        error: (err) => {
          console.error('Error creating class level:', err);
          this.errorMessage.set(err?.message || 'Failed to create class.');
        },
      });
    } else {
      this.graphql.mutate<{ updateClassLevel: any }>(UPDATE_CLASS_LEVEL_MUTATION, { id: rowId, input }).subscribe({
        next: () => {
          this.showToast('Class successfully updated.');
          this.fetchClassLevels();
        },
        error: (err) => {
          console.error('Error updating class level:', err);
          this.errorMessage.set(err?.message || 'Failed to update class.');
        },
      });
    }
  }

  // ─── Form Submission: Sections ────────────────────────────────────────────
  onSectionFormSubmit(event: { mode: 'add' | 'edit'; data: Record<string, any>; rowId?: any }): void {
    const { mode, data, rowId } = event;
    const org = this.currentOrg();

    const statusVal = data['status'] || 'Active';
    const input: SectionInput = {
      name: data['name']?.trim(),
      displayOrder: Number(data['displayOrder'] || 1),
      status: statusVal,
      isActive: statusVal === 'Active',
      isArchived: statusVal === 'Archived',
      capacity: 40,
      organizationId: org?.id || null,
    };

    if (mode === 'add') {
      this.graphql.mutate<{ createSection: any }>(CREATE_SECTION_MUTATION, { input }).subscribe({
        next: () => {
          this.showToast('Section successfully created.');
          this.fetchSections();
        },
        error: (err) => {
          console.error('Error creating section:', err);
          this.errorMessage.set(err?.message || 'Failed to create section.');
        },
      });
    } else {
      this.graphql.mutate<{ updateSection: any }>(UPDATE_SECTION_MUTATION, { id: rowId, input }).subscribe({
        next: () => {
          this.showToast('Section successfully updated.');
          this.fetchSections();
        },
        error: (err) => {
          console.error('Error updating section:', err);
          this.errorMessage.set(err?.message || 'Failed to update section.');
        },
      });
    }
  }

  // ─── Table Row Actions: Classes ───────────────────────────────────────────
  onClassRowAction(event: { action: string; row: ClassLevel }): void {
    const { action, row } = event;

    if (action === 'edit') {
      this.classesDataTable?.openEditModal({
        ...row,
        shortName: row.shortName || row.code,
        classGroup: this.formatGroupLabel(row.classGroup),
        status: row.isArchived ? 'Archived' : row.isActive ? 'Active' : 'Inactive',
      });
    } else if (action === 'toggle-archive') {
      this.toggleArchiveClass(row);
    } else if (action === 'delete') {
      this.deletingClass.set(row);
      this.isDeleteModalOpen.set(true);
    }
  }

  // ─── Table Row Actions: Sections ──────────────────────────────────────────
  onSectionRowAction(event: { action: string; row: Section }): void {
    const { action, row } = event;

    if (action === 'edit') {
      this.sectionsDataTable?.openEditModal({
        ...row,
        displayOrder: row.displayOrder ?? 1,
        status: row.isArchived ? 'Archived' : row.isActive ? 'Active' : 'Inactive',
      });
    } else if (action === 'toggle-archive') {
      this.toggleArchiveSection(row);
    } else if (action === 'delete') {
      this.deletingSection.set(row);
      this.isDeleteSectionModalOpen.set(true);
    }
  }

  // ─── Archive / Unarchive Action: Classes ──────────────────────────────────
  toggleArchiveClass(cls: ClassLevel): void {
    this.graphql.mutate<{ toggleArchiveClassLevel: any }>(TOGGLE_ARCHIVE_CLASS_LEVEL_MUTATION, { id: cls.id }).subscribe({
      next: (res) => {
        const isNowArchived = res?.toggleArchiveClassLevel?.isArchived;
        this.showToast(`Class "${cls.name}" is now ${isNowArchived ? 'archived' : 'active'}.`);
        this.fetchClassLevels();
      },
      error: (err) => {
        console.error('Error toggling archive for class:', err);
        this.errorMessage.set('Could not update archive status.');
      },
    });
  }

  // ─── Archive / Unarchive Action: Sections ─────────────────────────────────
  toggleArchiveSection(sec: Section): void {
    this.graphql.mutate<{ toggleArchiveSection: any }>(TOGGLE_ARCHIVE_SECTION_MUTATION, { id: sec.id }).subscribe({
      next: (res) => {
        const isNowArchived = res?.toggleArchiveSection?.isArchived;
        this.showToast(`Section "${sec.name}" is now ${isNowArchived ? 'archived' : 'active'}.`);
        this.fetchSections();
      },
      error: (err) => {
        console.error('Error toggling archive for section:', err);
        this.errorMessage.set('Could not update archive status.');
      },
    });
  }

  // ─── Delete Confirmation: Classes ─────────────────────────────────────────
  confirmDeleteClass(): void {
    const target = this.deletingClass();
    if (!target) return;

    this.isDeleting.set(true);
    this.graphql.mutate<{ deleteClassLevel: boolean }>(DELETE_CLASS_LEVEL_MUTATION, { id: target.id }).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.isDeleteModalOpen.set(false);
        this.deletingClass.set(null);
        this.showToast(`Class "${target.name}" has been deleted.`);
        this.fetchClassLevels();
      },
      error: (err) => {
        this.isDeleting.set(false);
        console.error('Failed to delete class level:', err);
        this.errorMessage.set(err?.message || 'Could not delete class.');
      },
    });
  }

  // ─── Delete Confirmation: Sections ────────────────────────────────────────
  confirmDeleteSection(): void {
    const target = this.deletingSection();
    if (!target) return;

    this.isDeletingSection.set(true);
    this.graphql.mutate<{ deleteSection: boolean }>(DELETE_SECTION_MUTATION, { id: target.id }).subscribe({
      next: () => {
        this.isDeletingSection.set(false);
        this.isDeleteSectionModalOpen.set(false);
        this.deletingSection.set(null);
        this.showToast(`Section "${target.name}" has been deleted.`);
        this.fetchSections();
      },
      error: (err) => {
        this.isDeletingSection.set(false);
        console.error('Failed to delete section:', err);
        this.errorMessage.set(err?.message || 'Could not delete section.');
      },
    });
  }

  // ─── Formatters ────────────────────────────────────────────────────────────
  /** Normalizes raw classGroup or infers the academic tier from the class name. */
  resolveClassGroup(groupKey?: string | null, className?: string): string | null {
    if (groupKey && groupKey.trim()) {
      return groupKey.trim().toUpperCase().replace(/[\s-]+/g, '_');
    }
    const name = (className || '').trim().toLowerCase();
    if (!name) return null;
    if (/(nursery|lkg|ukg|\bkg\b|pre[-\s]?kg|prep|playgroup|montessori)/.test(name)) {
      return 'PRE_PRIMARY';
    }
    const gradeMatch = name.match(/(?:grade|class|std|standard)?\s*(\d{1,2})\b/);
    if (gradeMatch) {
      const n = Number(gradeMatch[1]);
      if (n >= 1 && n <= 5) return 'PRIMARY';
      if (n >= 6 && n <= 8) return 'MIDDLE';
      if (n >= 9 && n <= 10) return 'HIGH_SCHOOL';
      if (n >= 11 && n <= 12) return 'HIGHER_SECONDARY';
    }
    return null;
  }

  formatGroupLabel(groupKey?: string | null): string {
    if (!groupKey) return '—';
    switch (groupKey.toUpperCase()) {
      case 'PRE_PRIMARY':
      case 'PRE-PRIMARY':
        return 'Pre-primary';
      case 'PRIMARY':
        return 'Primary';
      case 'MIDDLE':
        return 'Middle';
      case 'HIGH_SCHOOL':
      case 'HIGH SCHOOL':
        return 'High school';
      case 'HIGHER_SECONDARY':
      case 'HIGHER SECONDARY':
        return 'Higher secondary';
      default:
        return groupKey;
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 4000);
  }
}
