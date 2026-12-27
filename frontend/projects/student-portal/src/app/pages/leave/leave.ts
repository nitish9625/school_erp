import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import { STUDENT_LEAVE_REQUESTS_QUERY, APPLY_STUDENT_LEAVE_MUTATION } from '../../graphql/student-portal.gql';
import { downloadCsvFile } from '../../core/utils/document-generator';

interface LeaveRequestItem {
  id: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  daysCount: number;
  reason: string;
  status: string;
  reviewerRemarks: string;
  createdAt: string;
}

@Component({
  selector: 'app-leave',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Leave Applications</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Submit sick, casual, or event leave requests and track approval status.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button type="button" (click)="exportLeavesCsv()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download CSV</span>
          </button>
          @if (permService.canCreate('student_portal.leave.view')) {
            <button type="button" (click)="showModal.set(true)" class="app-btn-primary">
              <i class="ri-add-line"></i>
              <span>Apply Leave</span>
            </button>
          }
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-10 text-center text-slate-400">
          <i class="ri-loader-4-line animate-spin text-3xl block mb-2"></i>
          Loading leave requests...
        </div>
      } @else {
        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Leave Type</th>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Reviewer Remarks</th>
                </tr>
              </thead>
              <tbody>
                @for (item of leaves(); track item.id) {
                  <tr>
                    <td class="font-semibold">{{ item.leaveType }}</td>
                    <td>{{ item.fromDate }} &rarr; {{ item.toDate }}</td>
                    <td>{{ item.daysCount }}</td>
                    <td class="max-w-xs truncate">{{ item.reason || '—' }}</td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full" [class]="statusBadge(item.status)">
                        {{ item.status }}
                      </span>
                    </td>
                    <td class="text-slate-500 dark:text-slate-400">{{ item.reviewerRemarks || 'Awaiting review' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="text-center py-8 text-slate-400">No leave requests applied yet.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- Apply Leave Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Apply for Student Leave</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="submitLeave()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Leave Type</label>
                <select [(ngModel)]="leaveType" name="leaveType" class="app-input">
                  <option value="SICK">Medical / Sick Leave</option>
                  <option value="CASUAL">Casual Leave</option>
                  <option value="FAMILY_EVENT">Family Event</option>
                  <option value="SPORTS_EVENT">Sports / Competition</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">From Date *</label>
                  <input type="date" [(ngModel)]="fromDate" name="fromDate" required class="app-input" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">To Date *</label>
                  <input type="date" [(ngModel)]="toDate" name="toDate" required class="app-input" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Reason *</label>
                <textarea [(ngModel)]="reason" name="reason" required rows="3" placeholder="Explain reason for absence..." class="app-input"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="isSubmitting() || !fromDate || !toDate || !reason.trim()" class="app-btn-primary">
                  {{ isSubmitting() ? 'Submitting...' : 'Submit Application' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class LeavePage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly isSubmitting = signal<boolean>(false);
  readonly showModal = signal<boolean>(false);
  readonly leaves = signal<LeaveRequestItem[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  leaveType = 'SICK';
  fromDate = '';
  toDate = '';
  reason = '';

  ngOnInit(): void {
    this.loadLeaves();
  }

  statusBadge(status: string): string {
    if (status === 'APPROVED') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    if (status === 'REJECTED') return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
  }

  loadLeaves(): void {
    this.isLoading.set(true);
    this.graphql.query<{ studentLeaveRequests: LeaveRequestItem[] }>(STUDENT_LEAVE_REQUESTS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.leaves.set(res.studentLeaveRequests || []);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  submitLeave(): void {
    if (!this.fromDate || !this.toDate || !this.reason.trim()) return;
    const start = new Date(this.fromDate).getTime();
    const end = new Date(this.toDate).getTime();
    const daysCount = end >= start ? Math.max(1, Math.round((end - start) / 86400000) + 1) : 1;

    this.isSubmitting.set(true);
    this.graphql
      .mutate<{ applyStudentLeave: LeaveRequestItem | null }>(APPLY_STUDENT_LEAVE_MUTATION, {
        leaveType: this.leaveType,
        fromDate: this.fromDate,
        toDate: this.toDate,
        daysCount,
        reason: this.reason.trim(),
      })
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          if (res.applyStudentLeave?.id) {
            this.showModal.set(false);
            this.reason = '';
            this.feedbackMsg.set('Leave application submitted successfully.');
            this.loadLeaves();
          }
        },
        error: () => {
          this.isSubmitting.set(false);
        },
      });
  }

  exportLeavesCsv(): void {
    downloadCsvFile(
      ['Leave Type', 'From', 'To', 'Days', 'Reason', 'Status', 'Remarks'],
      this.leaves().map((l) => [l.leaveType, l.fromDate, l.toDate, l.daysCount, l.reason, l.status, l.reviewerRemarks]),
      'Student-Leave-History.csv'
    );
  }
}
