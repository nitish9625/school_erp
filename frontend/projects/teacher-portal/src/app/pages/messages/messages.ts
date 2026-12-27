import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { TEACHER_MESSAGES_QUERY, REPLY_PORTAL_MESSAGE_MUTATION } from '../../graphql/teacher-portal.gql';

interface InboxMessage {
  id: string;
  senderName: string;
  subject: string;
  messageBody: string;
  replyBody: string;
  repliedBy: string;
  status: string;
  createdAt: string;
  student: { fullName: string; gradeLevel: string; section: string } | null;
}

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Student Doubts &amp; Faculty Inbox</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Answer student questions and academic clarifications directly in their Student Portal.</p>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading inbox...</div>
      } @else {
        <div class="space-y-4">
          @for (m of messages(); track m.id) {
            <div class="app-card p-5 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span class="text-xs font-bold text-blue-600 dark:text-sky-400">
                    {{ m.student?.fullName || m.senderName }} ({{ m.student?.gradeLevel }} {{ m.student?.section }})
                  </span>
                  <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ m.subject }}</h3>
                </div>
                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full" [class]="m.status === 'REPLIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">
                  {{ m.status }}
                </span>
              </div>
              <p class="text-sm text-slate-600 dark:text-slate-300">{{ m.messageBody }}</p>

              @if (m.replyBody) {
                <div class="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 text-xs">
                  <strong class="text-blue-700 dark:text-sky-400">Your Reply ({{ m.repliedBy }}):</strong>
                  <p class="mt-0.5 text-slate-700 dark:text-slate-200">{{ m.replyBody }}</p>
                </div>
              }

              <div class="flex items-center gap-2 pt-2">
                <input type="text" [(ngModel)]="m.replyBody" placeholder="Write reply to student..." class="app-input text-xs flex-1" />
                <button type="button" (click)="sendReply(m)" class="app-btn-primary text-xs py-1.5 px-3">
                  <i class="ri-send-plane-line"></i> Send Reply
                </button>
              </div>
            </div>
          } @empty {
            <div class="app-card p-10 text-center text-slate-400">No student doubts waiting in inbox.</div>
          }
        </div>
      }
    </div>
  `,
})
export class MessagesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly messages = signal<InboxMessage[]>([]);
  readonly feedbackMsg = signal<string | null>(null);

  ngOnInit(): void {
    this.loadInbox();
  }

  loadInbox(): void {
    this.isLoading.set(true);
    this.graphql.query<{ teacherMessages: InboxMessage[] }>(TEACHER_MESSAGES_QUERY).subscribe({
      next: (res) => { this.isLoading.set(false); this.messages.set((res.teacherMessages || []).map((m) => ({ ...m }))); },
      error: () => this.isLoading.set(false),
    });
  }

  sendReply(m: InboxMessage): void {
    if (!m.replyBody?.trim()) return;
    this.graphql
      .mutate<{ replyPortalMessage: { status: string; repliedBy: string } }>(REPLY_PORTAL_MESSAGE_MUTATION, {
        messageId: m.id,
        replyBody: m.replyBody.trim(),
      })
      .subscribe({
        next: (res) => {
          m.status = res.replyPortalMessage.status;
          m.repliedBy = res.replyPortalMessage.repliedBy;
          this.feedbackMsg.set('Reply sent to student portal.');
        },
      });
  }
}
