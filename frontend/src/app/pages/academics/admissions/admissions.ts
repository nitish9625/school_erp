import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services';

export interface AdmissionInquiry {
  id: string;
  appNumber: string;
  studentName: string;
  appliedClass: string;
  parentName: string;
  mobile: string;
  inquiryDate: string;
  status: 'NEW' | 'VERIFIED' | 'OFFERED' | 'ENROLLED' | 'REJECTED';
}

@Component({
  selector: 'app-admissions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admissions.html',
})
export class AdmissionsPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly searchQuery = signal<string>('');
  readonly statusFilter = signal<string>('ALL');

  readonly inquiries = signal<AdmissionInquiry[]>([
    {
      id: '1',
      appNumber: 'APP-2026-081',
      studentName: 'Vihaan Singhania',
      appliedClass: 'Nursery',
      parentName: 'Gaurav Singhania',
      mobile: '+91 98765 00112',
      inquiryDate: '28 Nov 2026',
      status: 'NEW',
    },
    {
      id: '2',
      appNumber: 'APP-2026-082',
      studentName: 'Kyra Nair',
      appliedClass: 'Grade 1',
      parentName: 'Sunil Nair',
      mobile: '+91 98111 44556',
      inquiryDate: '27 Nov 2026',
      status: 'VERIFIED',
    },
    {
      id: '3',
      appNumber: 'APP-2026-083',
      studentName: 'Devansh Roy',
      appliedClass: 'Grade 6',
      parentName: 'Amit Roy',
      mobile: '+91 98222 77889',
      inquiryDate: '26 Nov 2026',
      status: 'ENROLLED',
    },
  ]);

  readonly filteredInquiries = computed(() => {
    let list = this.inquiries();
    const stat = this.statusFilter();
    const q = this.searchQuery().toLowerCase().trim();

    if (stat !== 'ALL') {
      list = list.filter((i) => i.status === stat);
    }

    if (q) {
      list = list.filter(
        (i) =>
          i.studentName.toLowerCase().includes(q) ||
          i.appNumber.toLowerCase().includes(q) ||
          i.parentName.toLowerCase().includes(q) ||
          i.appliedClass.toLowerCase().includes(q)
      );
    }

    return list;
  });

  updateStatus(id: string, newStatus: 'VERIFIED' | 'ENROLLED' | 'REJECTED') {
    this.inquiries.update((list) =>
      list.map((i) => (i.id === id ? { ...i, status: newStatus } : i))
    );
  }
}
