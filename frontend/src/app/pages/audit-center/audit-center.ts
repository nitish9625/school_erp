import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services';

export interface AuditRecord {
  id: string;
  actor: string;
  action: string;
  resource: string;
  timestamp: string;
  ipAddress: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
}

@Component({
  selector: 'app-audit-center',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './audit-center.html',
})
export class AuditCenterPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly searchQuery = signal<string>('');

  readonly auditLogs = signal<AuditRecord[]>([
    {
      id: '1',
      actor: 'Dr. Nitish Sharma (Admin)',
      action: 'Staff Attendance Marked',
      resource: 'StaffAttendance (12 records)',
      timestamp: 'Today, 08:35 AM',
      ipAddress: '192.168.1.42',
      status: 'SUCCESS',
    },
    {
      id: '2',
      actor: 'Admin User',
      action: 'Created Employee Record',
      resource: 'Teacher (TCH-1004)',
      timestamp: 'Today, 09:12 AM',
      ipAddress: '192.168.1.10',
      status: 'SUCCESS',
    },
    {
      id: '3',
      actor: 'Fee Clerk (Sunil M.)',
      action: 'Collected Tuition Fee',
      resource: 'FeeReceipt (REC-2026-1001)',
      timestamp: 'Today, 10:45 AM',
      ipAddress: '192.168.1.15',
      status: 'SUCCESS',
    },
    {
      id: '4',
      actor: 'Security Gate (Desk 1)',
      action: 'Logged Visitor Check-In',
      resource: 'Visitor (V-103)',
      timestamp: 'Today, 11:15 AM',
      ipAddress: '192.168.1.99',
      status: 'SUCCESS',
    },
  ]);

  readonly filteredLogs = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return this.auditLogs();
    return this.auditLogs().filter(
      (l) =>
        l.actor.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.resource.toLowerCase().includes(q)
    );
  });
}
