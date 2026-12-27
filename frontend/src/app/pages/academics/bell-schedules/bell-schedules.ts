import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-bell-schedules',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './bell-schedules.html',
})
export class BellSchedulesPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly bellSlots = [
    { period: 'Morning Assembly', start: '08:00 AM', end: '08:25 AM', duration: '25 min', type: 'ASSEMBLY' },
    { period: 'Period 1', start: '08:30 AM', end: '09:15 AM', duration: '45 min', type: 'LECTURE' },
    { period: 'Period 2', start: '09:15 AM', end: '10:00 AM', duration: '45 min', type: 'LECTURE' },
    { period: 'Period 3', start: '10:00 AM', end: '10:45 AM', duration: '45 min', type: 'LECTURE' },
    { period: 'Recess / Snack Break', start: '10:45 AM', end: '11:15 AM', duration: '30 min', type: 'BREAK' },
    { period: 'Period 4', start: '11:15 AM', end: '12:00 PM', duration: '45 min', type: 'LECTURE' },
    { period: 'Period 5', start: '12:00 PM', end: '12:45 PM', duration: '45 min', type: 'LECTURE' },
    { period: 'Period 6', start: '12:45 PM', end: '01:30 PM', duration: '45 min', type: 'LECTURE' },
    { period: 'Dispersal & Gate Bells', start: '01:30 PM', end: '01:45 PM', duration: '15 min', type: 'DISPERSAL' },
  ];
}
