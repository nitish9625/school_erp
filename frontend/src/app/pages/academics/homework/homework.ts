import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services';

export interface HomeworkItem {
  id: string;
  title: string;
  className: string;
  subject: string;
  dueDate: string;
  assignedBy: string;
  description: string;
  submissionsCount: number;
  totalStudents: number;
}

@Component({
  selector: 'app-homework',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './homework.html',
})
export class HomeworkPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly searchQuery = signal<string>('');
  readonly isCreateModalOpen = signal<boolean>(false);

  readonly homeworkList = signal<HomeworkItem[]>([
    {
      id: '1',
      title: 'Quadratic Equations Exercise 4.2 (Q1 - Q10)',
      className: 'Grade 10 - Science',
      subject: 'Mathematics',
      dueDate: '30 Nov 2026',
      assignedBy: 'Mr. Rajesh Sharma',
      description: 'Solve all word problems in standard notebook. Submit step-by-step discriminant calculations.',
      submissionsCount: 28,
      totalStudents: 35,
    },
    {
      id: '2',
      title: 'Lab Report: Ohm’s Law Verification & V-I Graph',
      className: 'Grade 9 - A',
      subject: 'Physics',
      dueDate: '02 Dec 2026',
      assignedBy: 'Dr. Vivek Roy',
      description: 'Draw the circuit diagram, tabulate 5 observations, and calculate the slope of V-I graph.',
      submissionsCount: 32,
      totalStudents: 40,
    },
    {
      id: '3',
      title: 'Essay: The Role of Technology in Modern Education',
      className: 'Grade 8 - B',
      subject: 'English',
      dueDate: '01 Dec 2026',
      assignedBy: 'Ms. Priya Patel',
      description: 'Write a 300-word essay with introduction, two body paragraphs, and a balanced conclusion.',
      submissionsCount: 15,
      totalStudents: 38,
    },
  ]);

  newHomework = {
    title: '',
    className: 'Grade 10 - Science',
    subject: 'Mathematics',
    dueDate: new Date().toISOString().slice(0, 10),
    description: '',
  };

  readonly filteredList = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return this.homeworkList();
    return this.homeworkList().filter(
      (h) =>
        h.title.toLowerCase().includes(q) ||
        h.subject.toLowerCase().includes(q) ||
        h.className.toLowerCase().includes(q)
    );
  });

  openCreateModal() {
    this.newHomework = {
      title: '',
      className: 'Grade 10 - Science',
      subject: 'Mathematics',
      dueDate: new Date().toISOString().slice(0, 10),
      description: '',
    };
    this.isCreateModalOpen.set(true);
  }

  closeCreateModal() {
    this.isCreateModalOpen.set(false);
  }

  saveHomework() {
    if (!this.newHomework.title.trim()) return;
    const item: HomeworkItem = {
      id: String(Date.now()),
      title: this.newHomework.title.trim(),
      className: this.newHomework.className,
      subject: this.newHomework.subject,
      dueDate: this.newHomework.dueDate,
      assignedBy: 'Class Faculty',
      description: this.newHomework.description.trim(),
      submissionsCount: 0,
      totalStudents: 35,
    };
    this.homeworkList.update((list) => [item, ...list]);
    this.closeCreateModal();
  }
}
