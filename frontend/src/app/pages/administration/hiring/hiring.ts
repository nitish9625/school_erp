import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-hiring',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-slate-50/50 dark:bg-slate-950 p-6 space-y-6">
      <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <a routerLink="/employees" class="hover:text-blue-600 transition">Administration</a>
        <span>/</span>
        <span class="font-medium text-slate-800 dark:text-slate-200">Hiring</span>
      </div>

      <div class="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <div class="max-w-2xl space-y-4">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <i class="ri-puzzle-line"></i>
            <span>ADD-ON MODULE</span>
          </div>

          <h1 class="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Teacher & Staff Recruitment Portal
          </h1>

          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Post job openings, accept candidate applications online, track applicant screening pipeline, schedule interviews with demo class evaluations, and generate instant offer letters.
          </p>

          <div class="pt-2 flex flex-wrap gap-3">
            <button class="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition">
              Activate Hiring Add-on
            </button>
            <a routerLink="/employees" class="px-4 py-2 text-xs font-medium rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition">
              Back to Employees
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class HiringPage {}
