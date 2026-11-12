import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-master-data',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './master-data.html',
})
export class MasterDataPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly modules = [
    {
      title: 'Academic Sessions',
      route: '/school-setup/academic-sessions',
      icon: 'ri-calendar-event-line',
      desc: 'Define academic years (e.g. 2026-27), term dates, and active working session.',
      color: 'blue',
    },
    {
      title: 'Campuses & Branches',
      route: '/school-setup/campuses',
      icon: 'ri-building-line',
      desc: 'Configure main campus, branches, geographical addresses, and contact profiles.',
      color: 'indigo',
    },
    {
      title: 'Classes & Grade Levels',
      route: '/school-setup/classes',
      icon: 'ri-stack-line',
      desc: 'Create school classes (Nursery to Grade 12) and configure age requirements.',
      color: 'sky',
    },
    {
      title: 'Class Sections',
      route: '/school-setup/sections',
      icon: 'ri-layout-grid-line',
      desc: 'Divide grade cohorts into student sections with designated room capacities.',
      color: 'teal',
    },
    {
      title: 'Academic Streams',
      route: '/school-setup/streams',
      icon: 'ri-git-branch-line',
      desc: 'Senior secondary specialized tracks: Science, Commerce, Arts, and Vocational.',
      color: 'emerald',
    },
    {
      title: 'Number Series & Roll Generator',
      route: '/school-setup/number-series',
      icon: 'ri-hashtag',
      desc: 'Automated prefix and running sequence rules for student IDs and admission forms.',
      color: 'amber',
    },
    {
      title: 'Rooms & Physical Facilities',
      route: '/school-setup/rooms',
      icon: 'ri-door-line',
      desc: 'Classrooms, science laboratories, auditoriums, staff rooms, and sports facilities.',
      color: 'purple',
    },
    {
      title: 'Houses & Color System',
      route: '/school-setup/houses',
      icon: 'ri-home-4-line',
      desc: 'Pastoral house system for co-curricular competitions, points, and student mentoring.',
      color: 'rose',
    },
    {
      title: 'Subject Categories',
      route: '/school-setup/subject-categories',
      icon: 'ri-folders-line',
      desc: 'Curriculum classifications: Core, Elective, Co-curricular, and Language.',
      color: 'blue',
    },
    {
      title: 'Subjects Master',
      route: '/school-setup/subjects',
      icon: 'ri-book-open-line',
      desc: 'Curriculum course master catalogue used across timetable, homework, and exams.',
      color: 'indigo',
    },
  ];
}

