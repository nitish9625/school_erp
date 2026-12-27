import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-timetable',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './timetable.html',
})
export class TimetablePage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly selectedClass = signal<string>('Grade 5 - Section A');

  readonly periods = ['Period 1 (08:30)', 'Period 2 (09:15)', 'Period 3 (10:00)', 'Recess (10:45)', 'Period 4 (11:15)', 'Period 5 (12:00)', 'Period 6 (12:45)'];

  readonly weeklySchedule = [
    { day: 'Monday', slots: ['Mathematics (Mr. Sharma)', 'English (Ms. Patel)', 'Science (Dr. Roy)', 'Break', 'Social Studies (Mr. Verma)', 'Hindi (Ms. Mishra)', 'Physical Ed (Coach)'] },
    { day: 'Tuesday', slots: ['Science (Dr. Roy)', 'Mathematics (Mr. Sharma)', 'Computer Science (Ms. Das)', 'Break', 'English (Ms. Patel)', 'Art & Craft (Ms. Rao)', 'Library Reading'] },
    { day: 'Wednesday', slots: ['Social Studies (Mr. Verma)', 'Science (Dr. Roy)', 'Mathematics (Mr. Sharma)', 'Break', 'Hindi (Ms. Mishra)', 'English (Ms. Patel)', 'Music & Dance'] },
    { day: 'Thursday', slots: ['English (Ms. Patel)', 'Computer Science (Ms. Das)', 'Science (Dr. Roy)', 'Break', 'Mathematics (Mr. Sharma)', 'Social Studies (Mr. Verma)', 'Yoga / Sports'] },
    { day: 'Friday', slots: ['Mathematics (Mr. Sharma)', 'English (Ms. Patel)', 'Science Lab (Dr. Roy)', 'Break', 'Hindi (Ms. Mishra)', 'General Knowledge', 'Club Activity'] },
  ];
}
