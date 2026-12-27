import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services';

export interface FeeCollectionRow {
  id: string;
  receiptNo: string;
  studentName: string;
  admissionNo: string;
  className: string;
  feeHead: string;
  amount: number;
  paymentMode: 'CASH' | 'UPI' | 'NET_BANKING' | 'CHEQUE';
  date: string;
  status: 'PAID' | 'PARTIAL' | 'PENDING';
}

@Component({
  selector: 'app-finance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './finance.html',
})
export class FinancePage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly searchQuery = signal<string>('');
  readonly selectedMode = signal<string>('ALL');
  readonly isCollectModalOpen = signal<boolean>(false);

  readonly collections = signal<FeeCollectionRow[]>([
    {
      id: '1',
      receiptNo: 'REC-2026-1001',
      studentName: 'Aarav Sharma',
      admissionNo: 'ADM-2026-042',
      className: 'Grade 5 - A',
      feeHead: 'Quarter 3 Tuition Fee',
      amount: 14500,
      paymentMode: 'UPI',
      date: '2026-11-28',
      status: 'PAID',
    },
    {
      id: '2',
      receiptNo: 'REC-2026-1002',
      studentName: 'Ananya Verma',
      admissionNo: 'ADM-2026-108',
      className: 'Grade 8 - B',
      feeHead: 'Term 2 Transport + Lab',
      amount: 8200,
      paymentMode: 'NET_BANKING',
      date: '2026-11-28',
      status: 'PAID',
    },
    {
      id: '3',
      receiptNo: 'REC-2026-1003',
      studentName: 'Rohan Mehra',
      admissionNo: 'ADM-2025-089',
      className: 'Grade 10 - Science',
      feeHead: 'Board Exam Registration Fee',
      amount: 3500,
      paymentMode: 'CASH',
      date: '2026-11-27',
      status: 'PAID',
    },
    {
      id: '4',
      receiptNo: 'REC-2026-1004',
      studentName: 'Isha Patel',
      admissionNo: 'ADM-2026-215',
      className: 'Grade 2 - C',
      feeHead: 'Quarter 3 Tuition Fee',
      amount: 6000,
      paymentMode: 'CASH',
      date: '2026-11-27',
      status: 'PARTIAL',
    },
  ]);

  readonly totalCollected = computed(() =>
    this.collections().reduce((sum, r) => sum + r.amount, 0)
  );

  readonly filteredCollections = computed(() => {
    let list = this.collections();
    const q = this.searchQuery().toLowerCase().trim();
    const mode = this.selectedMode();

    if (mode !== 'ALL') {
      list = list.filter((r) => r.paymentMode === mode);
    }

    if (q) {
      list = list.filter(
        (r) =>
          r.studentName.toLowerCase().includes(q) ||
          r.admissionNo.toLowerCase().includes(q) ||
          r.receiptNo.toLowerCase().includes(q) ||
          r.className.toLowerCase().includes(q)
      );
    }

    return list;
  });

  newReceipt = {
    studentName: '',
    admissionNo: '',
    className: 'Grade 5 - A',
    feeHead: 'Tuition Fee Installment',
    amount: 12000,
    paymentMode: 'UPI' as const,
  };

  openCollectModal() {
    this.newReceipt = {
      studentName: '',
      admissionNo: '',
      className: 'Grade 5 - A',
      feeHead: 'Tuition Fee Installment',
      amount: 12000,
      paymentMode: 'UPI',
    };
    this.isCollectModalOpen.set(true);
  }

  closeCollectModal() {
    this.isCollectModalOpen.set(false);
  }

  saveReceipt() {
    if (!this.newReceipt.studentName.trim()) return;
    const item: FeeCollectionRow = {
      id: String(Date.now()),
      receiptNo: `REC-2026-${1000 + this.collections().length + 1}`,
      studentName: this.newReceipt.studentName.trim(),
      admissionNo: this.newReceipt.admissionNo.trim() || `ADM-2026-000`,
      className: this.newReceipt.className,
      feeHead: this.newReceipt.feeHead,
      amount: this.newReceipt.amount || 0,
      paymentMode: this.newReceipt.paymentMode,
      date: new Date().toISOString().slice(0, 10),
      status: 'PAID',
    };
    this.collections.update((list) => [item, ...list]);
    this.closeCollectModal();
  }
}
