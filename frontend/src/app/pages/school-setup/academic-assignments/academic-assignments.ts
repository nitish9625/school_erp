import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-academic-assignments',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './academic-assignments.html',
})
export class AcademicAssignmentsPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly modules = [
    {
      title: 'Subject Mapping',
      route: '/school-setup/subject-mapping',
      icon: 'ri-checkbox-multiple-line',
      desc: 'Map subjects to classes, allocate subject teachers per section, and define weekly periods.',
    },
    {
      title: 'Curriculum Templates',
      route: '/school-setup/curriculum-templates',
      icon: 'ri-layout-masonry-line',
      desc: 'Standardized curriculum templates (CBSE, ICSE, Montessori) applied in bulk across sections.',
    },
    {
      title: 'Academic Promotion Wizard',
      route: '/school-setup/promotion-wizard',
      icon: 'ri-user-shared-line',
      desc: 'Promote curriculum definitions, teacher assignments, and grading policies to the next session.',
    },
    {
      title: 'Academic Calendar',
      route: '/school-setup/academic-calendar',
      icon: 'ri-calendar-line',
      desc: 'Term schedules, PTMs, examinations, co-curricular festivals, and school events.',
    },
  ];
}

