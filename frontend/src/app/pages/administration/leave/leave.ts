import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService, AuthService } from '../../../core/services';
import { Teacher, LeaveRequest, LeaveRequestInput } from '../../../core/interfaces';
import {
  GET_TEACHERS_QUERY,
  GET_LEAVE_REQUESTS_QUERY,
  SAVE_LEAVE_REQUEST_MUTATION,
  UPDATE_LEAVE_STATUS_MUTATION,
} from '../../../graphql';

@Component({
  selector: 'app-leave',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leave.html',
})
export class LeavePage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);

  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly leaveRequests = signal<LeaveRequest[]>([]);
  readonly staffList = signal<Teacher[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  readonly selectedStatusFilter = signal<string>('ALL');
  readonly isModalOpen = signal<boolean>(false);

  // Leave Form Model
  formTeacherId = signal<string>('');
  formLeaveType = signal<string>('CASUAL');
  formFromDate = signal<string>(new Date().toISOString().slice(0, 10));
  formToDate = signal<string>(new Date().toISOString().slice(0, 10));
  formDays = signal<number>(1);
  formReason = signal<string>('');

  // Counters
  readonly totalCount = computed(() => this.leaveRequests().length);
  readonly pendingCount = computed(() => this.leaveRequests().filter((r) => r.status === 'PENDING').length);
  readonly approvedCount = computed(() => this.leaveRequests().filter((r) => r.status === 'APPROVED').length);
  readonly rejectedCount = computed(() => this.leaveRequests().filter((r) => r.status === 'REJECTED').length);

  readonly filteredRequests = computed(() => {
    let list = this.leaveRequests();
    const stat = this.selectedStatusFilter();
    if (stat !== 'ALL') {
      list = list.filter((r) => r.status === stat);
    }
    return list;
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadRequests();
      }
    });
  }

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;

    this.isLoading.set(true);

    this.graphql
      .query<{ leaveRequests: LeaveRequest[] }>(GET_LEAVE_REQUESTS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res: { leaveRequests: LeaveRequest[] }) => {
          this.isLoading.set(false);
          this.leaveRequests.set(res?.leaveRequests || []);
        },
        error: (err: any) => {
          this.isLoading.set(false);
          console.error('Failed to load leave requests:', err);
        },
      });

    this.graphql
      .query<{ teachers: Teacher[] }>(GET_TEACHERS_QUERY, { organizationId: orgId })
      .subscribe({
        next: (res: { teachers: Teacher[] }) => {
          const list = res?.teachers || [];
          this.staffList.set(list);
          if (list[0] && !this.formTeacherId()) {
            this.formTeacherId.set(String(list[0].id));
          }
        },
      });
  }

  openApplyModal(): void {
    this.formLeaveType.set('CASUAL');
    this.formFromDate.set(new Date().toISOString().slice(0, 10));
    this.formToDate.set(new Date().toISOString().slice(0, 10));
    this.formDays.set(1);
    this.formReason.set('');
    this.errorMessage.set('');
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  submitLeave(): void {
    const orgId = this.currentOrg()?.id ? String(this.currentOrg()?.id) : null;
    const teacherId = this.formTeacherId();
    if (!teacherId) {
      this.errorMessage.set('Please select staff member.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const input: LeaveRequestInput = {
      organizationId: orgId,
      teacherId,
      leaveType: this.formLeaveType(),
      fromDate: this.formFromDate(),
      toDate: this.formToDate(),
      daysCount: this.formDays(),
      reason: this.formReason().trim(),
    };

    this.graphql
      .mutate<{ saveLeaveRequest: LeaveRequest }>(SAVE_LEAVE_REQUEST_MUTATION, { input })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeModal();
          this.showToast('Leave application submitted successfully.');
          this.loadRequests();
        },
        error: (err: any) => {
          this.isSaving.set(false);
          console.error('Submit error:', err);
          this.errorMessage.set(err.message || 'Failed to submit leave.');
        },
      });
  }

  updateStatus(req: LeaveRequest, newStatus: 'APPROVED' | 'REJECTED'): void {
    this.graphql
      .mutate<{ updateLeaveStatus: LeaveRequest }>(UPDATE_LEAVE_STATUS_MUTATION, {
        id: req.id,
        status: newStatus,
      })
      .subscribe({
        next: () => {
          this.showToast(`Leave request ${newStatus.toLowerCase()} successfully.`);
          this.loadRequests();
        },
        error: (err: any) => {
          console.error('Update status error:', err);
          this.showToast(err.message || 'Failed to update leave status.');
        },
      });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3500);
  }
}
