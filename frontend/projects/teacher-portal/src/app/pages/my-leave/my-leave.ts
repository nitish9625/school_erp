import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { PermissionService } from '../../core/services/permission.service';
import { MY_TEACHER_LEAVE_REQUESTS_QUERY, APPLY_TEACHER_LEAVE_MUTATION } from '../../graphql/teacher-portal.gql';

interface FacultyLeaveItem {
  id: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  daysCount: number;
  reason: string;
  status: string;
  rejectionReason: string;
  createdAt: string;
}

@Component({
  selector: 'app-my-leave',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Apply Faculty Leave</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Submit casual, sick, or earned leave applications directly to Principal / HR Admin.</p>
        </div>

        @if (permService.canCreate('teacher_portal.my_leave.view')) {
          <button type="button" (click)="showModal.set(true)" class="app-btn-primary">
            <i class="ri-add-line"></i><span>Apply Leave</span>
          </button>
        }
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      <div class="app-card overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading leaves...</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead>
                <tr>
                  <th>Leave Type</th>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                @for (item of leaves(); track item.id) {
                  <tr>
                    <td class="font-semibold">{{ item.leaveType }}</td>
                    <td>{{ item.fromDate }} &rarr; {{ item.toDate }}</td>
                    <td>{{ item.daysCount }}</td>
                    <td>{{ item.reason || '—' }}</td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full" [class]="statusBadge(item.status)">
                        {{ item.status }}
                      </span>
                    </td>
                    <td class="text-slate-500">
                      {{ item.rejectionReason || (item.status === 'APPROVED' ? 'Approved by Administration' : item.status === 'REJECTED' ? 'Rejected' : 'Awaiting HR / Admin') }}
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="6" class="text-center py-8 text-slate-400">No faculty leave applications yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      @if (showModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Apply Faculty Leave</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="submitLeave()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold mb-1">Leave Type</label>
                <select [(ngModel)]="leaveType" name="leaveType" class="app-input">
                  <option value="CASUAL">Casual Leave</option>
                  <option value="SICK">Sick / Medical Leave</option>
                  <option value="EARNED">Earned Leave</option>
                  <option value="COMPENSATORY">Compensatory Leave</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold mb-1">From Date *</label>
                  <input type="date" [(ngModel)]="fromDate" name="fromDate" required class="app-input" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">To Date *</label>
                  <input type="date" [(ngModel)]="toDate" name="toDate" required class="app-input" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Reason *</label>
                <textarea [(ngModel)]="reason" name="reason" required rows="3" class="app-input"></textarea>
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
export class MyLeavePage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  readonly permService = inject(PermissionService);

  readonly isLoading = signal<boolean>(true);
  readonly isSubmitting = signal<boolean>(false);
  readonly showModal = signal<boolean>(false);
  readonly leaves = signal<FacultyLeaveItem[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  leaveType = 'CASUAL';
  fromDate = '';
  toDate = '';
  reason = '';

  ngOnInit(): void {
    this.loadLeaves();
  }

  statusBadge(s: string): string {
    if (s === 'APPROVED') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    if (s === 'REJECTED') return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
  }

  loadLeaves(): void {
    this.isLoading.set(true);
    this.graphql.query<{ myTeacherLeaveRequests: FacultyLeaveItem[] }>(MY_TEACHER_LEAVE_REQUESTS_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.leaves.set(res.myTeacherLeaveRequests || []);
      },
      error: () => this.isLoading.set(false),
    });
  }

  submitLeave(): void {
    if (!this.fromDate || !this.toDate || !this.reason.trim()) return;
    const start = new Date(this.fromDate).getTime();
    const end = new Date(this.toDate).getTime();
    const daysCount = end >= start ? Math.max(1, Math.round((end - start) / 86400000) + 1) : 1;

    this.isSubmitting.set(true);
    this.graphql
      .mutate<{ applyTeacherLeave: { id: string } }>(APPLY_TEACHER_LEAVE_MUTATION, {
        leaveType: this.leaveType,
        fromDate: this.fromDate,
        toDate: this.toDate,
        daysCount,
        reason: this.reason.trim(),
      })
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          if (res.applyTeacherLeave?.id) {
            this.showModal.set(false);
            this.reason = '';
            this.feedbackMsg.set('Faculty leave application sent to Administration.');
            this.loadLeaves();
          }
        },
        error: () => this.isSubmitting.set(false),
      });
  }
}
