import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-payroll',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-slate-50/50 dark:bg-slate-950 p-6 space-y-6">
      <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <a routerLink="/employees" class="hover:text-blue-600 transition">Administration</a>
        <span>/</span>
        <span class="font-medium text-slate-800 dark:text-slate-200">Payroll</span>
      </div>

      <!-- Hero Banner -->
      <div class="rounded-2xl border border-blue-200/90 dark:border-blue-900/60 bg-gradient-to-br from-blue-50/60 via-white to-sky-50/50 dark:from-slate-900 dark:to-slate-950 p-8 shadow-sm">
        <div class="max-w-2xl space-y-4">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
            <i class="ri-vip-diamond-line"></i>
            <span>PRO / ENTERPRISE UPGRADE</span>
          </div>

          <h1 class="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Automated School Payroll & Disbursal
          </h1>

          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Generate monthly salary slips, calculate biometric attendance deductions, auto-compute EPF, ESIC, Professional Tax, TDS, and trigger direct bank salary transfers with one-click NEFT batch files.
          </p>

          <div class="pt-2 flex flex-wrap gap-3">
            <button class="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition">
              Upgrade to Payroll Pro
            </button>
            <a routerLink="/employees" class="px-4 py-2 text-xs font-medium rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition">
              Back to Employees
            </a>
          </div>
        </div>
      </div>

      <!-- Feature Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <i class="ri-file-list-3-line text-blue-600 text-2xl"></i>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Salary Slip Generation</h3>
          <p class="text-xs text-slate-500">PDF salary slips emailed directly to staff or downloadable through the employee portal.</p>
        </div>

        <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <i class="ri-shield-check-line text-blue-600 text-2xl"></i>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Statutory Compliance</h3>
          <p class="text-xs text-slate-500">Automated PF (12%), ESI (0.75%), PT slab calculation, and Form 16 annual generation.</p>
        </div>

        <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <i class="ri-bank-card-line text-blue-600 text-2xl"></i>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Bank Integration</h3>
          <p class="text-xs text-slate-500">One-click salary disbursement with HDFC, ICICI, SBI, and Axis corporate banking batch upload.</p>
        </div>
      </div>
    </div>
  `,
})
export class PayrollPage {}
