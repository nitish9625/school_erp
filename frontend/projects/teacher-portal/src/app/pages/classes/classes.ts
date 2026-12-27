import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { GraphQLService } from '../../core/services/graphql.service';
import { TEACHER_CLASS_COHORTS_QUERY, TEACHER_CLASS_STUDENTS_QUERY } from '../../graphql/teacher-portal.gql';

interface CohortItem {
  gradeLevel: string;
  section: string;
  studentCount: number;
  subjectsSummary: string;
}

interface RosterStudent {
  id: string;
  admissionNumber: string;
  rollNumber: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  gradeLevel: string;
  section: string;
  guardianName: string;
  guardianPhone: string;
  status: string;
}

@Component({
  selector: 'app-classes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">My Classes &amp; Student Roster</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Inspect class cohorts, student roll numbers, and parent/guardian contact numbers.</p>
        </div>
        <a routerLink="/student-attendance" class="app-btn-primary">
          <i class="ri-user-follow-line"></i><span>Take Class Attendance</span>
        </a>
      </div>

      <!-- Cohort Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (c of cohorts(); track c.gradeLevel + '-' + c.section) {
          <button
            type="button"
            (click)="selectCohort(c)"
            class="app-card p-5 text-left transition-all cursor-pointer"
            [class.border-blue-600]="selectedGrade() === c.gradeLevel && selectedSection() === c.section"
            [class.ring-2]="selectedGrade() === c.gradeLevel && selectedSection() === c.section"
            [class.ring-blue-500/20]="selectedGrade() === c.gradeLevel && selectedSection() === c.section">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                {{ c.gradeLevel }} • Sec {{ c.section }}
              </span>
              <span class="text-xs font-bold text-slate-500">{{ c.studentCount }} Students</span>
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">{{ c.subjectsSummary }}</p>
          </button>
        }
      </div>

      <!-- Search + Roster Table -->
      <div class="app-card overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 class="text-sm font-bold text-slate-900 dark:text-white">
            Student Roster {{ selectedGrade() ? '(' + selectedGrade() + ' - ' + selectedSection() + ')' : '(All Classes)' }}
          </h2>
          <input
            type="text"
            [(ngModel)]="searchText"
            placeholder="Search student name, roll, admission #..."
            class="app-input sm:w-72"
          />
        </div>

        @if (isLoading()) {
          <div class="p-10 text-center text-slate-400">
            <i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading students...
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Roll #</th>
                  <th>Admission #</th>
                  <th>Student Name</th>
                  <th>Class / Sec</th>
                  <th>Guardian &amp; Contact</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                @for (s of filteredStudents(); track s.id) {
                  <tr>
                    <td class="font-bold">{{ s.rollNumber || '—' }}</td>
                    <td class="font-mono text-xs">{{ s.admissionNumber }}</td>
                    <td>
                      <p class="font-semibold text-slate-900 dark:text-white">{{ s.fullName }}</p>
                      <p class="text-xs text-slate-400">{{ s.email }}</p>
                    </td>
                    <td>{{ s.gradeLevel }} - {{ s.section }}</td>
                    <td>
                      <p class="text-xs font-semibold">{{ s.guardianName || 'Parent' }}</p>
                      <p class="text-xs text-slate-500">{{ s.guardianPhone || s.phoneNumber || '—' }}</p>
                    </td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                        {{ s.status }}
                      </span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="text-center py-8 text-slate-400">No students matched your filter.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class ClassesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly cohorts = signal<CohortItem[]>([]);
  readonly students = signal<RosterStudent[]>([]);
  readonly selectedGrade = signal<string>('');
  readonly selectedSection = signal<string>('');
  searchText = '';

  readonly filteredStudents = computed(() => {
    const q = this.searchText.toLowerCase().trim();
    const list = this.students();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        (s.rollNumber || '').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.graphql.query<{ teacherClassCohorts: CohortItem[] }>(TEACHER_CLASS_COHORTS_QUERY).subscribe({
      next: (res) => {
        const list = res.teacherClassCohorts || [];
        this.cohorts.set(list);
        if (list.length > 0) {
          this.selectCohort(list[0]);
        } else {
          this.loadStudents();
        }
      },
      error: () => this.loadStudents(),
    });
  }

  selectCohort(c: CohortItem): void {
    this.selectedGrade.set(c.gradeLevel);
    this.selectedSection.set(c.section);
    this.loadStudents(c.gradeLevel, c.section);
  }

  loadStudents(gradeLevel?: string, section?: string): void {
    this.isLoading.set(true);
    this.graphql
      .query<{ teacherClassStudents: RosterStudent[] }>(TEACHER_CLASS_STUDENTS_QUERY, {
        gradeLevel: gradeLevel || null,
        section: section || null,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.students.set(res.teacherClassStudents || []);
        },
        error: () => this.isLoading.set(false),
      });
  }
}
