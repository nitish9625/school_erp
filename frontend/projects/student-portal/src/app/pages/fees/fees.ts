import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import { AuthService } from '../../core/services/auth.service';
import { MY_STUDENT_PROFILE_QUERY, STUDENT_FEE_INVOICES_QUERY, PAY_FEE_INVOICE_MUTATION } from '../../graphql/student-portal.gql';
import {
  buildFeeReceiptHtml,
  buildFeeStatementHtml,
  downloadCsvFile,
  downloadHtmlDocument,
  printDocumentHtml,
} from '../../core/utils/document-generator';

interface FeeInvoice {
  id: string;
  invoiceNumber: string;
  title: string;
  feeCategory: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: string;
  paymentMode: string;
  receiptNumber: string;
  paidAt: string;
}

@Component({
  selector: 'app-fees',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Fees &amp; Receipts</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Review term fee invoices, pay outstanding dues online, and download official receipts.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" (click)="downloadFeeStatement()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download Statement</span>
          </button>
          <button type="button" (click)="printFeeStatement()" class="app-btn-secondary">
            <i class="ri-printer-line"></i><span>Print Ledger</span>
          </button>
          <button type="button" (click)="exportFeesCsv()" class="app-btn-secondary">
            <i class="ri-file-excel-line"></i><span>CSV</span>
          </button>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      <!-- Fee KPI Summary -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Total Billed</p>
          <h3 class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ currency() }}{{ totals().billed | number:'1.0-0' }}</h3>
        </div>
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Total Paid</p>
          <h3 class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{{ currency() }}{{ totals().paid | number:'1.0-0' }}</h3>
        </div>
        <div class="app-stat-card">
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Balance Due</p>
          <h3 class="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">{{ currency() }}{{ totals().due | number:'1.0-0' }}</h3>
        </div>
      </div>

      <!-- Invoices Table -->
      <div class="app-card overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-slate-400">
            <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i> Loading fee invoices...
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Fee Title &amp; Category</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (inv of invoices(); track inv.id) {
                  <tr>
                    <td class="font-mono font-semibold">{{ inv.invoiceNumber }}</td>
                    <td>
                      <p class="font-semibold text-slate-800 dark:text-slate-100">{{ inv.title }}</p>
                      <p class="text-xs text-slate-400">{{ inv.feeCategory }}</p>
                    </td>
                    <td class="font-bold">{{ currency() }}{{ inv.amount | number:'1.0-0' }}</td>
                    <td>{{ inv.dueDate | date:'mediumDate' }}</td>
                    <td>
                      <span
                        class="text-xs font-bold px-2.5 py-0.5 rounded-full"
                        [class]="inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'">
                        {{ inv.status }}
                      </span>
                    </td>
                    <td class="text-right">
                      @if (inv.status === 'PAID') {
                        <button type="button" (click)="receiptInvoice.set(inv)" class="app-btn-secondary text-xs py-1.5 px-3">
                          <i class="ri-file-text-line"></i> View Receipt
                        </button>
                      } @else if (permService.canEdit('student_portal.fees.view')) {
                        <button type="button" (click)="payInvoice.set(inv)" class="app-btn-primary text-xs py-1.5 px-3">
                          <i class="ri-secure-payment-line"></i> Pay Now
                        </button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="text-center py-8 text-slate-400">No fee invoices found for this account.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Simulated Payment Modal -->
      @if (payInvoice()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Online Fee Payment</h3>
              <button type="button" (click)="payInvoice.set(null)" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 mb-4 text-sm space-y-1">
              <p class="font-bold text-slate-800 dark:text-white">{{ payInvoice()!.title }}</p>
              <p class="text-xs text-slate-500">Invoice: {{ payInvoice()!.invoiceNumber }}</p>
              <p class="text-lg font-bold text-blue-600 dark:text-sky-400 pt-1">
                Payable: {{ currency() }}{{ (payInvoice()!.amount - payInvoice()!.paidAmount) | number:'1.0-0' }}
              </p>
            </div>
            <div class="space-y-3 mb-5">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Payment Mode</label>
              <select [(ngModel)]="paymentMode" name="paymentMode" class="app-input">
                <option value="UPI">UPI (PhonePe / GPay / BHIM)</option>
                <option value="CARD">Debit / Credit Card</option>
                <option value="NET_BANKING">Net Banking</option>
              </select>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="payInvoice.set(null)" class="app-btn-secondary">Cancel</button>
              <button type="button" [disabled]="isPaying()" (click)="confirmPayment()" class="app-btn-primary">
                {{ isPaying() ? 'Processing...' : 'Confirm & Pay' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Official Fee Receipt Modal -->
      @if (receiptInvoice()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Official Receipt</span>
                <h3 class="text-lg font-bold text-slate-900 dark:text-white">{{ receiptInvoice()!.receiptNumber || receiptInvoice()!.invoiceNumber }}</h3>
              </div>
              <button type="button" (click)="receiptInvoice.set(null)" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
            </div>
            <div class="space-y-2.5 text-sm">
              <div class="flex justify-between"><span class="text-slate-500">Description</span><span class="font-semibold">{{ receiptInvoice()!.title }}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Category</span><span>{{ receiptInvoice()!.feeCategory }}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Amount Paid</span><span class="font-bold text-emerald-600">{{ currency() }}{{ receiptInvoice()!.paidAmount | number:'1.0-0' }}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Payment Mode</span><span>{{ receiptInvoice()!.paymentMode || 'ONLINE' }}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Paid Date</span><span>{{ receiptInvoice()!.paidAt | date:'medium' }}</span></div>
            </div>
            <div class="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button type="button" (click)="receiptInvoice.set(null)" class="app-btn-secondary">Close</button>
              <button type="button" (click)="downloadReceipt()" class="app-btn-secondary">
                <i class="ri-download-line"></i> Download Receipt
              </button>
              <button type="button" (click)="printReceipt()" class="app-btn-primary">
                <i class="ri-printer-line"></i> Print / PDF
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class FeesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly isPaying = signal<boolean>(false);
  readonly invoices = signal<FeeInvoice[]>([]);
  readonly studentProfile = signal<any | null>(null);
  readonly payInvoice = signal<FeeInvoice | null>(null);
  readonly receiptInvoice = signal<FeeInvoice | null>(null);
  readonly feedbackMsg = signal<string | null>(null);

  paymentMode = 'UPI';

  readonly totals = computed(() => {
    const list = this.invoices();
    const billed = list.reduce((a, i) => a + (i.amount || 0), 0);
    const paid = list.reduce((a, i) => a + (i.paidAmount || 0), 0);
    return { billed, paid, due: Math.max(0, billed - paid) };
  });

  ngOnInit(): void {
    this.graphql.query<{ myStudentProfile: any }>(MY_STUDENT_PROFILE_QUERY).subscribe({
      next: (res) => this.studentProfile.set(res.myStudentProfile),
    });
    this.loadInvoices();
  }

  currency(): string {
    const code = this.authService.currentOrganization()?.currencyCode || 'INR';
    return code === 'USD' ? '$' : code === 'EUR' ? '€' : '₹';
  }

  loadInvoices(): void {
    this.isLoading.set(true);
    this.graphql.query<{ studentFeeInvoices: FeeInvoice[] }>(STUDENT_FEE_INVOICES_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.invoices.set(res.studentFeeInvoices || []);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  confirmPayment(): void {
    const target = this.payInvoice();
    if (!target) return;
    this.isPaying.set(true);
    this.graphql
      .mutate<{ payStudentFeeInvoice: FeeInvoice | null }>(
        PAY_FEE_INVOICE_MUTATION,
        { invoiceId: target.id, paymentMode: this.paymentMode }
      )
      .subscribe({
        next: (res) => {
          this.isPaying.set(false);
          if (res.payStudentFeeInvoice?.id) {
            const updated: FeeInvoice = { ...target, ...res.payStudentFeeInvoice };
            this.payInvoice.set(null);
            this.feedbackMsg.set(`Payment recorded (${updated.receiptNumber || updated.invoiceNumber}).`);
            this.receiptInvoice.set(updated);
            this.loadInvoices();
          }
        },
        error: () => {
          this.isPaying.set(false);
        },
      });
  }

  private getOrgAndStudent() {
    const p = this.studentProfile() || { fullName: 'Student', admissionNumber: 'STU' };
    return {
      org: p.organization || this.authService.currentOrganization() || null,
      student: p,
    };
  }

  downloadFeeStatement(): void {
    const { org, student } = this.getOrgAndStudent();
    downloadHtmlDocument(
      buildFeeStatementHtml(org, student, this.invoices()),
      `Fee-Statement-${student.admissionNumber || 'STU'}.html`
    );
    this.feedbackMsg.set('Downloaded Fee Statement.');
  }

  printFeeStatement(): void {
    const { org, student } = this.getOrgAndStudent();
    printDocumentHtml(buildFeeStatementHtml(org, student, this.invoices()));
  }

  exportFeesCsv(): void {
    downloadCsvFile(
      ['Invoice #', 'Title', 'Category', 'Amount', 'Paid', 'Due Date', 'Status', 'Receipt #'],
      this.invoices().map((i) => [
        i.invoiceNumber,
        i.title,
        i.feeCategory,
        i.amount,
        i.paidAmount,
        i.dueDate,
        i.status,
        i.receiptNumber,
      ]),
      'Fee-Ledger.csv'
    );
  }

  downloadReceipt(): void {
    const inv = this.receiptInvoice();
    if (!inv) return;
    const { org, student } = this.getOrgAndStudent();
    const rcpt = inv.receiptNumber || inv.invoiceNumber || 'Receipt';
    downloadHtmlDocument(buildFeeReceiptHtml(org, student, inv), `Fee-Receipt-${rcpt}.html`);
  }

  printReceipt(): void {
    const inv = this.receiptInvoice();
    if (!inv) return;
    const { org, student } = this.getOrgAndStudent();
    printDocumentHtml(buildFeeReceiptHtml(org, student, inv));
  }
}
