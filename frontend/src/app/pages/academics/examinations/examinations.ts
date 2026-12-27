import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services';

export interface ExamTerm {
  id: string;
  name: string;
  session: string;
  startDate: string;
  endDate: string;
  classesCount: number;
  status: 'SCHEDULED' | 'ONGOING' | 'EVALUATION' | 'PUBLISHED';
  weightagePercent: number;
}

@Component({
  selector: 'app-examinations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './examinations.html',
})
export class ExaminationsPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly searchQuery = signal<string>('');
  readonly isCreateModalOpen = signal<boolean>(false);

  readonly examTerms = signal<ExamTerm[]>([
    {
      id: '1',
      name: 'Term 1 Mid-Term Assessment',
      session: '2026-27',
      startDate: '2026-09-15',
      endDate: '2026-09-26',
      classesCount: 12,
      status: 'PUBLISHED',
      weightagePercent: 20,
    },
    {
      id: '2',
      name: 'Term 1 Final Examination',
      session: '2026-27',
      startDate: '2026-11-18',
      endDate: '2026-11-30',
      classesCount: 14,
      status: 'EVALUATION',
      weightagePercent: 30,
    },
    {
      id: '3',
      name: 'Term 2 Periodic Test (PT-2)',
      session: '2026-27',
      startDate: '2027-01-10',
      endDate: '2027-01-20',
      classesCount: 14,
      status: 'SCHEDULED',
      weightagePercent: 20,
    },
    {
      id: '4',
      name: 'Annual Board Prep Exam (Pre-Board)',
      session: '2026-27',
      startDate: '2027-02-15',
      endDate: '2027-02-28',
      classesCount: 4,
      status: 'SCHEDULED',
      weightagePercent: 30,
    },
  ]);

  readonly activeTab = signal<'TERMS' | 'GRADE_SCALE' | 'SCHEDULES'>('TERMS');

  readonly gradeScales = [
    { grade: 'A1', minMarks: 91, maxMarks: 100, point: 10, remark: 'Outstanding' },
    { grade: 'A2', minMarks: 81, maxMarks: 90, point: 9, remark: 'Excellent' },
    { grade: 'B1', minMarks: 71, maxMarks: 80, point: 8, remark: 'Very Good' },
    { grade: 'B2', minMarks: 61, maxMarks: 70, point: 7, remark: 'Good' },
    { grade: 'C1', minMarks: 51, maxMarks: 60, point: 6, remark: 'Above Average' },
    { grade: 'C2', minMarks: 41, maxMarks: 50, point: 5, remark: 'Average' },
    { grade: 'D', minMarks: 33, maxMarks: 40, point: 4, remark: 'Marginal Pass' },
    { grade: 'E', minMarks: 0, maxMarks: 32, point: 0, remark: 'Needs Improvement' },
  ];

  newTerm = {
    name: '',
    startDate: '',
    endDate: '',
    weightagePercent: 20,
  };

  openCreateModal() {
    this.newTerm = {
      name: '',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
      weightagePercent: 25,
    };
    this.isCreateModalOpen.set(true);
  }

  closeCreateModal() {
    this.isCreateModalOpen.set(false);
  }

  saveTerm() {
    if (!this.newTerm.name.trim()) return;
    const item: ExamTerm = {
      id: String(Date.now()),
      name: this.newTerm.name.trim(),
      session: '2026-27',
      startDate: this.newTerm.startDate,
      endDate: this.newTerm.endDate,
      classesCount: 14,
      status: 'SCHEDULED',
      weightagePercent: this.newTerm.weightagePercent || 20,
    };
    this.examTerms.update((list) => [item, ...list]);
    this.closeCreateModal();
  }
}
