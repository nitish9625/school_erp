import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services';

export interface VisitorLog {
  id: string;
  visitorName: string;
  phone: string;
  purpose: string;
  whomToMeet: string;
  vehicleNumber?: string;
  checkInTime: string;
  checkOutTime?: string;
  status: 'INSIDE' | 'CHECKED_OUT' | 'FLAGGED';
  badgeNumber: string;
}

@Component({
  selector: 'app-gate-desk',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gate-desk.html',
})
export class GateDeskPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly searchQuery = signal<string>('');
  readonly statusFilter = signal<string>('ALL');
  readonly isAddModalOpen = signal<boolean>(false);

  readonly visitors = signal<VisitorLog[]>([
    {
      id: '1',
      visitorName: 'Rajesh Malhotra',
      phone: '+91 98765 43210',
      purpose: 'Parent-Teacher Inquiry',
      whomToMeet: 'Principal Office',
      vehicleNumber: 'DL 04 AB 1234',
      checkInTime: '09:15 AM',
      status: 'INSIDE',
      badgeNumber: 'V-101',
    },
    {
      id: '2',
      visitorName: 'Sunita Sharma',
      phone: '+91 98111 22334',
      purpose: 'New Admission Inquiry',
      whomToMeet: 'Admissions Desk',
      vehicleNumber: 'HR 26 BC 5678',
      checkInTime: '09:45 AM',
      checkOutTime: '10:30 AM',
      status: 'CHECKED_OUT',
      badgeNumber: 'V-102',
    },
    {
      id: '3',
      visitorName: 'Vikas Gupta (Courier / Delivery)',
      phone: '+91 99999 88888',
      purpose: 'Office Stationeries Drop-off',
      whomToMeet: 'Accounts Dept',
      vehicleNumber: 'DL 01 AA 9999',
      checkInTime: '10:10 AM',
      status: 'INSIDE',
      badgeNumber: 'V-103',
    },
  ]);

  // Modal Form
  newVisitor = {
    visitorName: '',
    phone: '',
    purpose: '',
    whomToMeet: '',
    vehicleNumber: '',
  };

  readonly filteredVisitors = computed(() => {
    let list = this.visitors();
    const q = this.searchQuery().toLowerCase().trim();
    const stat = this.statusFilter();

    if (stat !== 'ALL') {
      list = list.filter((v) => v.status === stat);
    }

    if (q) {
      list = list.filter(
        (v) =>
          v.visitorName.toLowerCase().includes(q) ||
          v.phone.includes(q) ||
          v.purpose.toLowerCase().includes(q) ||
          v.badgeNumber.toLowerCase().includes(q)
      );
    }

    return list;
  });

  readonly insideCount = computed(() => this.visitors().filter((v) => v.status === 'INSIDE').length);
  readonly checkedOutCount = computed(() => this.visitors().filter((v) => v.status === 'CHECKED_OUT').length);
  readonly totalCount = computed(() => this.visitors().length);

  openAddModal() {
    this.newVisitor = {
      visitorName: '',
      phone: '',
      purpose: '',
      whomToMeet: '',
      vehicleNumber: '',
    };
    this.isAddModalOpen.set(true);
  }

  closeAddModal() {
    this.isAddModalOpen.set(false);
  }

  saveVisitor() {
    if (!this.newVisitor.visitorName.trim()) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const badge = `V-${100 + this.visitors().length + 1}`;

    const item: VisitorLog = {
      id: String(Date.now()),
      visitorName: this.newVisitor.visitorName.trim(),
      phone: this.newVisitor.phone.trim(),
      purpose: this.newVisitor.purpose.trim(),
      whomToMeet: this.newVisitor.whomToMeet.trim() || 'General Admin',
      vehicleNumber: this.newVisitor.vehicleNumber.trim() || undefined,
      checkInTime: timeStr,
      status: 'INSIDE',
      badgeNumber: badge,
    };

    this.visitors.update((list) => [item, ...list]);
    this.closeAddModal();
  }

  checkOut(id: string) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.visitors.update((list) =>
      list.map((v) => (v.id === id ? { ...v, status: 'CHECKED_OUT', checkOutTime: timeStr } : v))
    );
  }
}
