import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services';

export interface ReportItem {
  id: string;
  title: string;
  category: 'ACADEMIC' | 'ATTENDANCE' | 'FINANCE' | 'STAFF' | 'STUDENT';
  description: string;
  format: 'PDF' | 'EXCEL' | 'CSV';
  lastGenerated: string;
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.html',
})
export class ReportsPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly selectedCategory = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly toastMessage = signal<string>('');

  readonly reports: ReportItem[] = [
    {
      id: 'rep-1',
      title: 'Class-wise Consolidated Marks Sheet',
      category: 'ACADEMIC',
      description: 'Term performance, subject-wise marks, ranks, and percentage aggregate for all sections.',
      format: 'PDF',
      lastGenerated: 'Yesterday, 04:30 PM',
    },
    {
      id: 'rep-2',
      title: 'Monthly Student Attendance Defaulters List',
      category: 'ATTENDANCE',
      description: 'Students falling below the 75% statutory attendance threshold for examination eligibility.',
      format: 'EXCEL',
      lastGenerated: '28 Nov 2026',
    },
    {
      id: 'rep-3',
      title: 'Fee Collection & Outstanding Dues Ledger',
      category: 'FINANCE',
      description: 'Comprehensive tuition fee dues, installments collected, concessions, and bank reconciliations.',
      format: 'EXCEL',
      lastGenerated: 'Today, 11:00 AM',
    },
    {
      id: 'rep-4',
      title: 'Faculty Monthly Punch & Late Arrival Report',
      category: 'STAFF',
      description: 'Staff working hours, late minutes, leaves taken, and payroll deduction summaries.',
      format: 'CSV',
      lastGenerated: '25 Nov 2026',
    },
    {
      id: 'rep-5',
      title: 'Annual Student Cohort Demographic Census',
      category: 'STUDENT',
      description: 'Category, gender distribution, blood groups, and transport route allocation statistics.',
      format: 'PDF',
      lastGenerated: '20 Nov 2026',
    },
  ];

  readonly filteredReports = computed(() => {
    let list = this.reports;
    const cat = this.selectedCategory();
    const q = this.searchQuery().toLowerCase().trim();

    if (cat !== 'ALL') {
      list = list.filter((r) => r.category === cat);
    }

    if (q) {
      list = list.filter((r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q));
    }

    return list;
  });

  generateReport(report: ReportItem) {
    this.toastMessage.set(`Exporting "${report.title}" as ${report.format}...`);
    setTimeout(() => {
      this.toastMessage.set(`"${report.title}" exported successfully.`);
      setTimeout(() => this.toastMessage.set(''), 3000);
    }, 1200);
  }
}
