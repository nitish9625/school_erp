import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GraphQLService } from '../../core/services/graphql.service';
import {
  MY_STUDENT_PROFILE_QUERY,
  STUDENT_EXAMS_QUERY,
  MY_DOCUMENT_REQUESTS_QUERY,
  REQUEST_STUDENT_DOCUMENT_MUTATION,
} from '../../graphql/student-portal.gql';
import {
  DocExamRow,
  buildAdmitCardHtml,
  buildCertificateHtml,
  buildIdCardHtml,
  buildReportCardHtml,
  downloadHtmlDocument,
  printDocumentHtml,
} from '../../core/utils/document-generator';

interface DocRequest {
  id: string;
  docType: string;
  purpose: string;
  examSeries: string;
  status: string;
  issueCode: string;
  remarks: string;
  issuedBy: string;
  issuedAt: string;
  createdAt: string;
}

interface ExamRow extends DocExamRow {
  id: string;
  examName: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  roomNumber: string;
}

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">ID Card, Admit Card &amp; Documents</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Download your official Student ID Card, Exam Admit Card (Hall Ticket), Report Card, and issued school certificates.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" (click)="downloadIdCard()" class="app-btn-secondary">
            <i class="ri-id-card-line"></i><span>Download ID Card</span>
          </button>
          <button type="button" (click)="downloadAdmitCard()" class="app-btn-secondary">
            <i class="ri-download-line"></i><span>Download Admit Card</span>
          </button>
          <button type="button" (click)="printAdmitCard()" class="app-btn-secondary">
            <i class="ri-printer-line"></i><span>Print Hall Ticket</span>
          </button>
          <button type="button" (click)="showModal.set(true)" class="app-btn-primary">
            <i class="ri-add-line"></i><span>Request Document</span>
          </button>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span><i class="ri-checkbox-circle-line mr-2"></i>{{ feedbackMsg() }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="font-bold">&times;</button>
        </div>
      }

      <!-- Instant Download Cards Strip -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="app-card p-5 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between">
            <div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">Digital Identity</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-white mt-0.5">Student ID Card</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">CR80 front &amp; back card with verification QR &amp; emergency details.</p>
            </div>
            <i class="ri-id-card-line text-2xl text-blue-600 dark:text-sky-400"></i>
          </div>
          <div class="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" (click)="downloadIdCard()" class="app-btn-primary text-xs py-1.5 px-3 flex-1 justify-center">
              <i class="ri-download-line"></i> Download
            </button>
            <button type="button" (click)="printIdCard()" class="app-btn-secondary text-xs py-1.5 px-3">
              <i class="ri-printer-line"></i> Print
            </button>
          </div>
        </div>

        <div class="app-card p-5 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between">
            <div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Examination Hall Ticket</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-white mt-0.5">Exam Admit Card</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Includes exam timetable, hall numbers &amp; invigilator sign block.</p>
            </div>
            <i class="ri-article-line text-2xl text-emerald-600 dark:text-emerald-400"></i>
          </div>
          <div class="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" (click)="downloadAdmitCard()" class="app-btn-primary text-xs py-1.5 px-3 flex-1 justify-center">
              <i class="ri-download-line"></i> Download
            </button>
            <button type="button" (click)="printAdmitCard()" class="app-btn-secondary text-xs py-1.5 px-3">
              <i class="ri-printer-line"></i> Print
            </button>
          </div>
        </div>

        <div class="app-card p-5 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between">
            <div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">Academic Record</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-white mt-0.5">Report Card / Marksheet</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Published term scores, overall percentage, and official grades.</p>
            </div>
            <i class="ri-award-line text-2xl text-blue-600 dark:text-sky-400"></i>
          </div>
          <div class="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" (click)="downloadReportCard()" class="app-btn-primary text-xs py-1.5 px-3 flex-1 justify-center">
              <i class="ri-download-line"></i> Download
            </button>
            <button type="button" (click)="printReportCard()" class="app-btn-secondary text-xs py-1.5 px-3">
              <i class="ri-printer-line"></i> Print
            </button>
          </div>
        </div>
      </div>

      <!-- Live Exam Admit Card (Hall Ticket) Preview -->
      <div class="app-card p-6 border-2 border-blue-200/80 dark:border-blue-800/60">
        <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
          <div>
            <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">Examination Hall Ticket / Admit Card</span>
            <h2 class="text-lg font-bold text-slate-900 dark:text-white">
              {{ profile()?.organization?.name || 'Campus Examination Cell' }}
            </h2>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              ELIGIBLE &bull; VERIFIED
            </span>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs mb-5 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl">
          <div><span class="text-slate-400 block">Candidate Name</span><strong class="text-sm">{{ profile()?.fullName || 'Student' }}</strong></div>
          <div><span class="text-slate-400 block">Admission / Enroll #</span><strong class="text-sm">{{ profile()?.admissionNumber }}</strong></div>
          <div><span class="text-slate-400 block">Roll Number</span><strong class="text-sm">{{ profile()?.rollNumber || 'N/A' }}</strong></div>
          <div><span class="text-slate-400 block">Class / Batch</span><strong class="text-sm">{{ profile()?.gradeLevel }} &bull; {{ profile()?.section }}</strong></div>
        </div>

        <div class="overflow-x-auto">
          <table class="app-table">
            <thead>
              <tr>
                <th>Exam Series</th>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Date</th>
                <th>Exam Hall / Room</th>
              </tr>
            </thead>
            <tbody>
              @for (ex of exams(); track ex.id) {
                <tr>
                  <td class="font-semibold">{{ ex.examName }}</td>
                  <td class="font-mono text-xs">{{ ex.subjectCode }}</td>
                  <td>{{ ex.subjectName }}</td>
                  <td>{{ ex.examDate | date:'mediumDate' }}</td>
                  <td>{{ ex.roomNumber || 'Exam Hall' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="text-center py-6 text-slate-400">No upcoming exam datesheet entries on hall ticket.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Issued Certificates & Document Requests -->
      <div class="app-card overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 class="text-sm font-bold text-slate-900 dark:text-white">Issued Certificates, Cards &amp; Requests</h2>
            <p class="text-xs text-slate-400">All school-issued ID cards, admit cards, and official certificates appear here for instant download.</p>
          </div>
          <span class="text-xs text-slate-400">{{ requests().length }} documents</span>
        </div>
        <div class="overflow-x-auto">
          <table class="app-table">
            <thead>
              <tr>
                <th>Document Type</th>
                <th>Purpose / Series</th>
                <th>Issue Code</th>
                <th>Status</th>
                <th>Remarks</th>
                <th class="text-right">Download / Print</th>
              </tr>
            </thead>
            <tbody>
              @for (req of requests(); track req.id) {
                <tr>
                  <td class="font-semibold">{{ req.docType.replace('_', ' ') }}</td>
                  <td class="text-xs">{{ req.examSeries || req.purpose || '—' }}</td>
                  <td class="font-mono text-xs font-bold text-blue-600 dark:text-sky-400">{{ req.issueCode || 'Pending' }}</td>
                  <td>
                    <span
                      class="text-xs font-bold px-2.5 py-0.5 rounded-full"
                      [class]="req.status === 'ISSUED'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : req.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'">
                      {{ req.status }}
                    </span>
                  </td>
                  <td class="text-xs text-slate-500 dark:text-slate-400">{{ req.remarks || 'In queue' }}</td>
                  <td class="text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" (click)="downloadDocument(req)" class="app-btn-primary text-xs py-1 px-2.5">
                      <i class="ri-download-line"></i> Download
                    </button>
                    <button type="button" (click)="printDocument(req)" class="app-btn-secondary text-xs py-1 px-2.5">
                      <i class="ri-printer-line"></i> Print
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="text-center py-6 text-slate-400">No certificate requests submitted yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showModal()) {
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">Request Official Document</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 text-xl">&times;</button>
            </div>
            <form (ngSubmit)="submitRequest()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold mb-1">Document / Card Type</label>
                <select [(ngModel)]="docType" name="docType" class="app-input">
                  <option value="BONAFIDE">Bonafide / Enrollment Certificate</option>
                  <option value="STUDY_CERTIFICATE">Study &amp; Attendance Certificate</option>
                  <option value="CHARACTER">Character / Conduct Certificate</option>
                  <option value="ADMIT_CARD">Exam Admit Card / Duplicate Hall Ticket</option>
                  <option value="ID_CARD">Duplicate / Renewal Student ID Card</option>
                  <option value="FEE_CERTIFICATE">Fee Paid Statement Certificate</option>
                  <option value="TRANSFER_TC">Transfer / Course Completion Certificate (TC)</option>
                  <option value="MIGRATION">Migration &amp; Clearance Certificate</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Purpose *</label>
                <textarea [(ngModel)]="purpose" name="purpose" required rows="3" placeholder="e.g. Scholarship / Passport / Bank Loan / Verification..." class="app-input"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="showModal.set(false)" class="app-btn-secondary">Cancel</button>
                <button type="submit" [disabled]="!purpose.trim()" class="app-btn-primary">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class DocumentsPage implements OnInit {
  private readonly graphql = inject(GraphQLService);

  readonly profile = signal<any | null>(null);
  readonly exams = signal<ExamRow[]>([]);
  readonly requests = signal<DocRequest[]>([]);
  readonly showModal = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  docType = 'BONAFIDE';
  purpose = '';

  ngOnInit(): void {
    this.graphql.query<{ myStudentProfile: any }>(MY_STUDENT_PROFILE_QUERY).subscribe({
      next: (res) => this.profile.set(res.myStudentProfile),
    });
    this.graphql.query<{ studentExamResults: ExamRow[] }>(STUDENT_EXAMS_QUERY).subscribe({
      next: (res) => this.exams.set(res.studentExamResults || []),
    });
    this.loadRequests();
  }

  loadRequests(): void {
    this.graphql.query<{ myDocumentRequests: DocRequest[] }>(MY_DOCUMENT_REQUESTS_QUERY).subscribe({
      next: (res) => this.requests.set(res.myDocumentRequests || []),
    });
  }

  submitRequest(): void {
    if (!this.purpose.trim()) return;
    this.graphql
      .mutate(REQUEST_STUDENT_DOCUMENT_MUTATION, { docType: this.docType, purpose: this.purpose.trim(), examSeries: '' })
      .subscribe({
        next: () => {
          this.showModal.set(false);
          this.purpose = '';
          this.feedbackMsg.set('Document request submitted to campus office.');
          this.loadRequests();
        },
      });
  }

  private getOrgAndStudent() {
    const p = this.profile() || { fullName: 'Student', admissionNumber: 'STU' };
    return { org: p.organization || null, student: p };
  }

  downloadIdCard(): void {
    const { org, student } = this.getOrgAndStudent();
    downloadHtmlDocument(buildIdCardHtml(org, [student]), `Student-ID-Card-${student.admissionNumber || 'STU'}.html`);
    this.feedbackMsg.set('Downloaded Student ID Card.');
  }

  printIdCard(): void {
    const { org, student } = this.getOrgAndStudent();
    printDocumentHtml(buildIdCardHtml(org, [student]));
  }

  downloadAdmitCard(): void {
    const { org, student } = this.getOrgAndStudent();
    downloadHtmlDocument(
      buildAdmitCardHtml(org, [student], this.exams()),
      `Admit-Card-${student.admissionNumber || 'STU'}.html`
    );
    this.feedbackMsg.set('Downloaded Exam Admit Card.');
  }

  printAdmitCard(): void {
    const { org, student } = this.getOrgAndStudent();
    printDocumentHtml(buildAdmitCardHtml(org, [student], this.exams()));
  }

  downloadReportCard(): void {
    const { org, student } = this.getOrgAndStudent();
    downloadHtmlDocument(
      buildReportCardHtml(org, student, this.exams()),
      `Report-Card-${student.admissionNumber || 'STU'}.html`
    );
    this.feedbackMsg.set('Downloaded Official Report Card.');
  }

  printReportCard(): void {
    const { org, student } = this.getOrgAndStudent();
    printDocumentHtml(buildReportCardHtml(org, student, this.exams()));
  }

  private buildRowHtml(req: DocRequest): string {
    const { org, student } = this.getOrgAndStudent();
    if (req.docType === 'ID_CARD') {
      return buildIdCardHtml(org, [student], req.issueCode);
    }
    if (req.docType === 'ADMIT_CARD') {
      return buildAdmitCardHtml(org, [student], this.exams(), {
        examSeries: req.examSeries || undefined,
        issueCode: req.issueCode,
      });
    }
    if (req.docType === 'REPORT_CARD') {
      return buildReportCardHtml(org, student, this.exams(), {
        examName: req.examSeries || undefined,
        issueCode: req.issueCode,
      });
    }
    return buildCertificateHtml(org, student, req.docType, {
      issueCode: req.issueCode,
      purpose: req.purpose,
      remarks: req.remarks,
      issuedBy: req.issuedBy || 'Campus Office',
      issuedAt: req.issuedAt,
    });
  }

  downloadDocument(req: DocRequest): void {
    const adm = this.profile()?.admissionNumber || req.id;
    downloadHtmlDocument(this.buildRowHtml(req), `${req.docType}-${adm}.html`);
    this.feedbackMsg.set(`Downloaded ${req.docType.replace('_', ' ')}.`);
  }

  printDocument(req: DocRequest): void {
    printDocumentHtml(this.buildRowHtml(req));
  }
}
