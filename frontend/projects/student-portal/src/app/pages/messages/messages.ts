import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import { MY_STUDENT_MESSAGES_QUERY, SEND_STUDENT_MESSAGE_MUTATION } from '../../graphql/student-portal.gql';

interface MessageItem {
  id: string;
  senderName: string;
  recipientName: string;
  subject: string;
  messageBody: string;
  replyBody: string;
  repliedBy: string;
  status: string;
  createdAt: string;
}

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Ask Doubt &amp; Faculty Mentorship</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Ask academic questions directly to faculty and read mentor replies.</p>
        </div>
        <button type="button" (click)="showModal.set(true)" class="app-btn-primary">
          <i class="ri-chat-new-line"></i><span>Ask a Question</span>
        </button>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      @if (isLoading()) {
        <div class="app-card p-10 text-center text-slate-400"><i class="ri-loader-4-line animate-spin text-2xl block mb-1"></i> Loading messages...</div>
      } @else {
        <div class="space-y-4">
          @for (m of messages(); track m.id) {
            <div class="app-card p-5 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span class="text-xs font-semibold text-blue-600 dark:text-sky-400">To: {{ m.recipientName }}</span>
                  <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ m.subject }}</h3>
                </div>
                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full" [class]="m.status === 'REPLIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">
                  {{ m.status }}
                </span>
              </div>
              <p class="text-sm text-slate-600 dark:text-slate-300">{{ m.messageBody }}</p>
              @if (m.replyBody) {
                <div class="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50 text-sm">
                  <p class="text-xs font-bold text-blue-700 dark:text-sky-400 mb-1">
                    <i class="ri-reply-line mr-1"></i>Reply from {{ m.repliedBy || 'Faculty' }}
                  </p>
                  <p class="text-slate-700 dark:text-slate-200">{{ m.replyBody }}</p>
                </div>
              }
            </div>
          } @empty {
            <div class="app-card p-10 text-center text-slate-400">No questions asked yet. Click "Ask a Question" to start.</div>
          }
        </div>
      }

      @if (showModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Send Question to Faculty</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="sendMsg()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold mb-1">Recipient / Subject Faculty</label>
                <input type="text" [(ngModel)]="recipient" name="recipient" class="app-input" placeholder="e.g. Ms. Priya Patel / Faculty Mentor" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Topic / Subject *</label>
                <input type="text" [(ngModel)]="subject" name="subject" required class="app-input" placeholder="e.g. Doubt in Unit 2 Numerical" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Your Question *</label>
                <textarea [(ngModel)]="body" name="body" required rows="4" class="app-input"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="!subject.trim() || !body.trim()" class="app-btn-primary">Send Question</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class MessagesPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly isLoading = signal<boolean>(true);
  readonly messages = signal<MessageItem[]>([]);
  readonly showModal = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  recipient = 'Faculty Mentor';
  subject = '';
  body = '';

  ngOnInit(): void {
    this.loadMessages();
  }

  loadMessages(): void {
    this.isLoading.set(true);
    this.graphql.query<{ myStudentMessages: MessageItem[] }>(MY_STUDENT_MESSAGES_QUERY).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.messages.set(res.myStudentMessages || []);
      },
      error: () => this.isLoading.set(false),
    });
  }

  sendMsg(): void {
    if (!this.subject.trim() || !this.body.trim()) return;
    this.graphql
      .mutate(SEND_STUDENT_MESSAGE_MUTATION, {
        subject: this.subject.trim(),
        messageBody: this.body.trim(),
        recipientName: this.recipient.trim() || 'Faculty Mentor',
      })
      .subscribe({
        next: () => {
          this.showModal.set(false);
          this.subject = '';
          this.body = '';
          this.feedbackMsg.set('Question sent to faculty inbox.');
          this.loadMessages();
        },
      });
  }
}
