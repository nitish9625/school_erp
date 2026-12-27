import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import {
  TEACHER_STUDENT_LEAVES_QUERY,
  REVIEW_STUDENT_LEAVE_MUTATION,
  TEACHER_DOCUMENT_REQUESTS_QUERY,
  REVIEW_DOCUMENT_REQUEST_MUTATION,
} from '../../graphql/teacher-portal.gql';

interface StudentLeaveItem {
  id: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  daysCount: number;
  reason: string;
  status: string;
  reviewerRemarks: string;
  student: { id: string; fullName: string; admissionNumber: string; rollNumber: string; gradeLevel: string; section: string } | null;
}

interface DocReqItem {
  id: string;
  docType: string;
  purpose: string;
  status: string;
  issueCode: string;
  remarks: string;
  student: { fullName: string; admissionNumber: string; gradeLevel: string; section: string } | null;
}

@Component({
  selector: 'app-student-leaves',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Student Leaves &amp; Certificate Requests</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Approve student leave applications and issue requested certificates.</p>
        </div>

        <div class="app-tab-container">
          <button type="button" (click)="sectionTab.set('leaves')" [class]="sectionTab() === 'leaves' ? 'app-tab-btn active' : 'app-tab-btn'">
            Leave Applications
          </button>
          <button type="button" (click)="sectionTab.set('docs')" [class]="sectionTab() === 'docs' ? 'app-tab-btn active' : 'app-tab-btn'">
            Certificate Requests ({{ docRequests().length }})
          </button>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (sectionTab() === 'leaves') {
        <div class="flex gap-2">
          @for (tab of ['ALL', 'PENDING', 'APPROVED', 'REJECTED']; track tab) {
            <button
              type="button"
              (click)="filterStatus.set(tab)"
              class="px-3 py-1.5 rounded-xl text-xs font-bold border"
              [class]="filterStatus() === tab ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'">
              {{ tab }}
            </button>
          }
        </div>

        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead><tr><th>Student</th><th>Leave Type &amp; Dates</th><th>Reason</th><th>Status</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                @for (item of filteredItems(); track item.id) {
                  <tr>
                    <td>
                      <p class="font-semibold">{{ item.student?.fullName || 'Student' }}</p>
                      <p class="text-xs text-slate-400">{{ item.student?.gradeLevel }} {{ item.student?.section }}</p>
                    </td>
                    <td>
                      <p class="font-semibold text-xs">{{ item.leaveType }} ({{ item.daysCount }}d)</p>
                      <p class="text-xs text-slate-500">{{ item.fromDate }} &rarr; {{ item.toDate }}</p>
                    </td>
                    <td class="max-w-xs text-xs">{{ item.reason }}</td>
                    <td><span class="text-xs font-bold px-2.5 py-0.5 rounded-full" [class]="statusBadge(item.status)">{{ item.status }}</span></td>
                    <td class="text-right space-x-2">
                      @if (item.status === 'PENDING') {
                        <button type="button" (click)="reviewLeave(item, 'APPROVED')" class="app-btn-primary text-xs py-1 px-2.5">Approve</button>
                        <button type="button" (click)="reviewLeave(item, 'REJECTED')" class="app-btn-secondary text-xs py-1 px-2.5 text-rose-600">Reject</button>
                      } @else {
                        <span class="text-xs text-slate-400">{{ item.reviewerRemarks || 'Reviewed' }}</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="text-center py-8 text-slate-400">No leave requests in this view.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <div class="app-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="app-table">
              <thead><tr><th>Student</th><th>Certificate Type</th><th>Purpose</th><th>Status / Code</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                @for (d of docRequests(); track d.id) {
                  <tr>
                    <td>
                      <p class="font-semibold">{{ d.student?.fullName }}</p>
                      <p class="text-xs text-slate-400">{{ d.student?.admissionNumber }}</p>
                    </td>
                    <td class="font-semibold text-xs">{{ d.docType.replace('_', ' ') }}</td>
                    <td class="text-xs">{{ d.purpose }}</td>
                    <td>
                      <span class="text-xs font-bold px-2.5 py-0.5 rounded-full" [class]="d.status === 'ISSUED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">
                        {{ d.status }} {{ d.issueCode ? '• ' + d.issueCode : '' }}
                      </span>
                    </td>
                    <td class="text-right space-x-2">
                      @if (d.status === 'PENDING') {
                        <button type="button" (click)="reviewDoc(d, 'ISSUED')" class="app-btn-primary text-xs py-1 px-2.5">Issue Certificate</button>
                        <button type="button" (click)="reviewDoc(d, 'REJECTED')" class="app-btn-secondary text-xs py-1 px-2.5 text-rose-600">Reject</button>
                      } @else {
                        <span class="text-xs text-slate-400">{{ d.remarks }}</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="text-center py-8 text-slate-400">No student certificate requests yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class StudentLeavesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly sectionTab = signal<'leaves' | 'docs'>('leaves');
  readonly filterStatus = signal<string>('ALL');
  readonly items = signal<StudentLeaveItem[]>([]);
  readonly docRequests = signal<DocReqItem[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  readonly filteredItems = computed(() => {
    const f = this.filterStatus();
    return f === 'ALL' ? this.items() : this.items().filter((i) => i.status === f);
  });

  ngOnInit(): void {
    this.loadRequests();
  }

  statusBadge(s: string): string {
    if (s === 'APPROVED') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    if (s === 'REJECTED') return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
  }

  loadRequests(): void {
    this.graphql.query<{ teacherStudentLeaveRequests: StudentLeaveItem[] }>(TEACHER_STUDENT_LEAVES_QUERY).subscribe({
      next: (res) => this.items.set(res.teacherStudentLeaveRequests || []),
    });
    this.graphql.query<{ teacherDocumentRequests: DocReqItem[] }>(TEACHER_DOCUMENT_REQUESTS_QUERY).subscribe({
      next: (res) => this.docRequests.set(res.teacherDocumentRequests || []),
    });
  }

  reviewLeave(item: StudentLeaveItem, status: 'APPROVED' | 'REJECTED'): void {
    this.graphql
      .mutate(REVIEW_STUDENT_LEAVE_MUTATION, { leaveId: item.id, status, reviewerRemarks: `${status} via Teacher Portal` })
      .subscribe({
        next: () => { this.feedbackMsg.set(`Student leave marked ${status}.`); this.loadRequests(); },
      });
  }

  reviewDoc(d: DocReqItem, status: 'ISSUED' | 'REJECTED'): void {
    this.graphql
      .mutate(REVIEW_DOCUMENT_REQUEST_MUTATION, { requestId: d.id, status, remarks: `${status} via Faculty Portal` })
      .subscribe({
        next: () => { this.feedbackMsg.set(`Document request marked ${status}.`); this.loadRequests(); },
      });
  }
}
