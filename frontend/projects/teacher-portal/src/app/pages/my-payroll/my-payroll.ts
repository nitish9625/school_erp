import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GraphQLService } from '../../core/services/graphql.service';
import { AuthService } from '../../core/services/auth.service';
import { MY_TEACHER_PAYSLIPS_QUERY } from '../../graphql/teacher-portal.gql';

interface PayslipItem {
  id: string;
  payslipNumber: string;
  monthLabel: string;
  payDate: string;
  basicSalary: number;
  hraAllowance: number;
  specialAllowance: number;
  pfDeduction: number;
  tdsDeduction: number;
  netPay: number;
  paymentStatus: string;
}

@Component({
  selector: 'app-my-payroll',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">My Payroll &amp; Salary Slips</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Monthly salary statements, allowances, statutory deductions, and printable payslips.</p>
      </div>

      @if (isLoading()) {
        <div class="app-card p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading payslips...</div>
      } @else {
        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Payslip #</th>
                  <th>Pay Period</th>
                  <th>Gross Earnings</th>
                  <th>Deductions (PF + TDS)</th>
                  <th>Net Pay</th>
                  <th>Status</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (p of payslips(); track p.id) {
                  <tr>
                    <td class="font-mono text-xs font-bold">{{ p.payslipNumber }}</td>
                    <td>
                      <p class="font-semibold">{{ p.monthLabel }}</p>
                      <p class="text-xs text-slate-400">Credited {{ p.payDate | date:'mediumDate' }}</p>
                    </td>
                    <td>{{ currency() }}{{ (p.basicSalary + p.hraAllowance + p.specialAllowance) | number:'1.0-0' }}</td>
                    <td class="text-rose-600">-{{ currency() }}{{ (p.pfDeduction + p.tdsDeduction) | number:'1.0-0' }}</td>
                    <td class="font-bold text-emerald-600">{{ currency() }}{{ p.netPay | number:'1.0-0' }}</td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                        {{ p.paymentStatus }}
                      </span>
                    </td>
                    <td class="text-right">
                      <button type="button" (click)="selectedSlip.set(p)" class="app-btn-secondary text-xs py-1 px-3">
                        <i class="ri-file-text-line"></i> View Slip
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="7" class="text-center py-8 text-slate-400">No payslips generated yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      @if (selectedSlip()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <div>
                <span class="text-xs font-bold text-blue-600 uppercase">Official Salary Slip</span>
                <h3 class="text-lg font-bold">{{ selectedSlip()!.monthLabel }}</h3>
                <p class="text-xs text-slate-400 font-mono">{{ selectedSlip()!.payslipNumber }}</p>
              </div>
              <button type="button" (click)="selectedSlip.set(null)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between"><span>Basic Salary</span><span>{{ currency() }}{{ selectedSlip()!.basicSalary | number:'1.0-0' }}</span></div>
              <div class="flex justify-between"><span>HRA Allowance</span><span>{{ currency() }}{{ selectedSlip()!.hraAllowance | number:'1.0-0' }}</span></div>
              <div class="flex justify-between"><span>Special Allowance</span><span>{{ currency() }}{{ selectedSlip()!.specialAllowance | number:'1.0-0' }}</span></div>
              <div class="flex justify-between text-rose-600"><span>Provident Fund (PF)</span><span>-{{ currency() }}{{ selectedSlip()!.pfDeduction | number:'1.0-0' }}</span></div>
              <div class="flex justify-between text-rose-600"><span>TDS Deduction</span><span>-{{ currency() }}{{ selectedSlip()!.tdsDeduction | number:'1.0-0' }}</span></div>
              <div class="flex justify-between font-bold text-base pt-2 border-t border-slate-200 dark:border-slate-700 text-emerald-600">
                <span>Net Take-Home Pay</span><span>{{ currency() }}{{ selectedSlip()!.netPay | number:'1.0-0' }}</span>
              </div>
            </div>
            <div class="flex justify-end gap-2 mt-6">
              <button type="button" (click)="selectedSlip.set(null)" class="app-btn-secondary">Close</button>
              <button type="button" (click)="printSlip()" class="app-btn-primary"><i class="ri-printer-line"></i> Print Payslip</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class MyPayrollPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal<boolean>(true);
  readonly payslips = signal<PayslipItem[]>([]);
  readonly selectedSlip = signal<PayslipItem | null>(null);

  ngOnInit(): void {
    this.graphql.query<{ myTeacherPayslips: PayslipItem[] }>(MY_TEACHER_PAYSLIPS_QUERY).subscribe({
      next: (res) => { this.isLoading.set(false); this.payslips.set(res.myTeacherPayslips || []); },
      error: () => this.isLoading.set(false),
    });
  }

  currency(): string {
    const code = this.authService.currentOrganization()?.currencyCode || 'INR';
    return code === 'USD' ? '$' : code === 'EUR' ? '€' : '₹';
  }

  printSlip(): void {
    if (typeof window !== 'undefined') window.print();
  }
}
