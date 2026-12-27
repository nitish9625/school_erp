import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services';

export interface SyllabusChapter {
  id: string;
  unitNo: string;
  chapterTitle: string;
  subject: string;
  className: string;
  plannedPeriods: number;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  completionPercent: number;
}

@Component({
  selector: 'app-syllabus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './syllabus.html',
})
export class SyllabusPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly selectedSubject = signal<string>('ALL');

  readonly chapters = signal<SyllabusChapter[]>([
    { id: '1', unitNo: 'Unit 1', chapterTitle: 'Real Numbers & Polynomials', subject: 'Mathematics', className: 'Grade 10', plannedPeriods: 14, status: 'COMPLETED', completionPercent: 100 },
    { id: '2', unitNo: 'Unit 2', chapterTitle: 'Pair of Linear Equations in Two Variables', subject: 'Mathematics', className: 'Grade 10', plannedPeriods: 16, status: 'COMPLETED', completionPercent: 100 },
    { id: '3', unitNo: 'Unit 3', chapterTitle: 'Quadratic Equations & Arithmetic Progressions', subject: 'Mathematics', className: 'Grade 10', plannedPeriods: 18, status: 'IN_PROGRESS', completionPercent: 65 },
    { id: '4', unitNo: 'Unit 4', chapterTitle: 'Triangles & Coordinate Geometry', subject: 'Mathematics', className: 'Grade 10', plannedPeriods: 20, status: 'PENDING', completionPercent: 0 },
    { id: '5', unitNo: 'Unit 1', chapterTitle: 'Chemical Reactions and Equations', subject: 'Science', className: 'Grade 10', plannedPeriods: 12, status: 'COMPLETED', completionPercent: 100 },
    { id: '6', unitNo: 'Unit 2', chapterTitle: 'Acids, Bases and Salts', subject: 'Science', className: 'Grade 10', plannedPeriods: 15, status: 'IN_PROGRESS', completionPercent: 40 },
  ]);

  readonly filteredChapters = computed(() => {
    const sub = this.selectedSubject();
    if (sub === 'ALL') return this.chapters();
    return this.chapters().filter((c) => c.subject === sub);
  });
}
