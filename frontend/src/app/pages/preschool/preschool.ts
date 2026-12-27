import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services';

@Component({
  selector: 'app-preschool',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './preschool.html',
})
export class PreschoolPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly activities = [
    { time: '09:00 AM', activity: 'Morning Circle & Rhyme Time', cohort: 'Toddler (Playgroup)', teacher: 'Ms. Pooja R.' },
    { time: '10:30 AM', activity: 'Sensory Sand & Water Play', cohort: 'Nursery A', teacher: 'Ms. Meena S.' },
    { time: '11:45 AM', activity: 'Fruit Snack & Table Etiquette', cohort: 'All Preschool', teacher: 'Care Staff' },
    { time: '12:30 PM', activity: 'Quiet Time & Guided Nap', cohort: 'Infant & Toddler', teacher: 'Daycare Wardens' },
    { time: '02:00 PM', activity: 'Fine Motor Skills: Clay Sculpting', cohort: 'Kindergarten 1', teacher: 'Ms. Anjali D.' },
  ];
}
