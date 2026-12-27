import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services';

export interface NoticeItem {
  id: string;
  title: string;
  content: string;
  targetAudience: 'ALL' | 'PARENTS' | 'STAFF' | 'STUDENTS';
  date: string;
  isPinned: boolean;
  author: string;
}

@Component({
  selector: 'app-communication',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './communication.html',
})
export class CommunicationPage {
  private readonly authService = inject(AuthService);
  readonly currentOrg = computed(() => this.authService.currentOrganization());

  readonly isComposeModalOpen = signal<boolean>(false);
  readonly filterAudience = signal<string>('ALL');

  readonly notices = signal<NoticeItem[]>([
    {
      id: '1',
      title: 'Annual Winter Sports Meet 2026 – Schedule & Heats',
      content: 'The Annual Sports Meet will be held on December 12th and 13th at the main campus athletics stadium. All participating house members must assemble in designated uniforms by 08:30 AM.',
      targetAudience: 'ALL',
      date: '28 Nov 2026',
      isPinned: true,
      author: 'Principal Office',
    },
    {
      id: '2',
      title: 'Parent-Teacher Meeting (PTM) for Term 1 Evaluations',
      content: 'Parents of Grades 1 through 10 are invited for one-on-one progress discussions this Saturday, December 5th, from 09:00 AM to 01:00 PM.',
      targetAudience: 'PARENTS',
      date: '27 Nov 2026',
      isPinned: true,
      author: 'Academic Coordinator',
    },
    {
      id: '3',
      title: 'Staff Faculty Meeting Regarding CBSE Affiliation Inspection',
      content: 'All HODs and teaching faculty members are requested to attend a brief strategy meeting today at 03:00 PM in the Audio-Visual Hall.',
      targetAudience: 'STAFF',
      date: '26 Nov 2026',
      isPinned: false,
      author: 'Vice Principal',
    },
  ]);

  newNotice = {
    title: '',
    content: '',
    targetAudience: 'ALL' as const,
    isPinned: false,
  };

  readonly filteredNotices = computed(() => {
    const aud = this.filterAudience();
    if (aud === 'ALL') return this.notices();
    return this.notices().filter((n) => n.targetAudience === aud || n.targetAudience === 'ALL');
  });

  openComposeModal() {
    this.newNotice = {
      title: '',
      content: '',
      targetAudience: 'ALL',
      isPinned: false,
    };
    this.isComposeModalOpen.set(true);
  }

  closeComposeModal() {
    this.isComposeModalOpen.set(false);
  }

  saveNotice() {
    if (!this.newNotice.title.trim()) return;
    const item: NoticeItem = {
      id: String(Date.now()),
      title: this.newNotice.title.trim(),
      content: this.newNotice.content.trim(),
      targetAudience: this.newNotice.targetAudience,
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      isPinned: this.newNotice.isPinned,
      author: 'Administration',
    };
    this.notices.update((list) => [item, ...list]);
    this.closeComposeModal();
  }
}
