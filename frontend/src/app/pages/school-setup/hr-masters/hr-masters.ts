import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-hr-masters',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './hr-masters.html',
})
export class HRMastersPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly modules = [
    {
      title: 'Faculty & Teaching Staff',
      route: '/teachers',
      icon: 'ri-user-star-line',
      desc: 'Employee directory, teaching specializations, employee IDs, and qualifications.',
    },
    {
      title: 'School Shifts & Timings',
      route: '/school-setup/shifts',
      icon: 'ri-arrow-left-right-line',
      desc: 'Morning, evening, and custom institutional operating shifts with late grace periods.',
    },
    {
      title: 'Working Days & Saturday Rules',
      route: '/school-setup/working-days',
      icon: 'ri-calendar-check-line',
      desc: 'Weekly working schedules, alternate Saturday rules, and half-day configurations.',
    },
    {
      title: 'Annual Holiday Calendar',
      route: '/school-setup/holidays',
      icon: 'ri-star-line',
      desc: 'National holidays, gazetted breaks, optional leaves, and vacation periods.',
    },
  ];
}

