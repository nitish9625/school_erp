import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService, GraphQLService } from '../../core/services';
import { Student } from '../../core/interfaces';
import {
  GET_ALL_DOCUMENT_REQUESTS_QUERY,
  GET_STUDENT_EXAMS_FOR_ADMIN_QUERY,
  GET_STUDENT_FEES_FOR_ADMIN_QUERY,
  GET_STUDENTS_QUERY,
} from '../../graphql/query';
import {
  BULK_ISSUE_STUDENT_DOCUMENTS_MUTATION,
  ISSUE_STUDENT_DOCUMENT_MUTATION,
  UPDATE_DOCUMENT_REQUEST_STATUS_MUTATION,
} from '../../graphql/mutation';
import {
  DocExamRow,
  DocFeeInvoice,
  DocOrganizationInfo,
  DocStudentInfo,
  buildAdmitCardHtml,
  buildCertificateHtml,
  buildFeeReceiptHtml,
  buildFeeStatementHtml,
  buildIdCardHtml,
  buildReportCardHtml,
  downloadCsvFile,
  downloadHtmlDocument,
  printDocumentHtml,
} from '../../core/utils/document-generator';

type StudioTab = 'id-cards' | 'admit-cards' | 'certificates' | 'report-cards' | 'requests';

interface DocumentRequestRow {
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
  student: Student | null;
}

@Component({
  selector: 'app-template-designers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './template-designers.html',
})
export class TemplateDesignersPage implements OnInit {
  private readonly graphql = inject(GraphQLService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly currentOrg = computed<DocOrganizationInfo | null>(() => this.authService.currentOrganization());

  readonly activeTab = signal<StudioTab>('id-cards');
  readonly students = signal<Student[]>([]);
  readonly requests = signal<DocumentRequestRow[]>([]);
  readonly selectedExams = signal<DocExamRow[]>([]);
  readonly selectedInvoices = signal<DocFeeInvoice[]>([]);

  readonly isLoading = signal<boolean>(false);
  readonly isIssuing = signal<boolean>(false);
  readonly feedbackMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly searchQuery = signal<string>('');
  readonly selectedClass = signal<string>('');
  readonly selectedStudentId = signal<string>('');
  readonly batchSelectedIds = signal<string[]>([]);

  examSeries = 'Term 1 Examination 2026-27';
  certificateType = 'BONAFIDE';
  certificatePurpose = 'Official Institutional Verification';
  certificateRemarks = '';

  readonly requestStatusFilter = signal<string>('ALL');
  readonly requestTypeFilter = signal<string>('ALL');

  readonly documentTypes = [
    { value: 'BONAFIDE', label: 'Bonafide / Enrollment Certificate', desc: 'Verifies current active enrollment for banking, scholarships & travel.' },
    { value: 'STUDY_CERTIFICATE', label: 'Study & Attendance Certificate', desc: 'Certifies class attendance, admission date, and recorded DOB.' },
    { value: 'CHARACTER', label: 'Character & Conduct Certificate', desc: 'Certifies exemplary discipline & conduct at campus.' },
    { value: 'FEE_CERTIFICATE', label: 'Fee Statement Certificate', desc: 'Confirms tuition/academic fees accounted for the current session.' },
    { value: 'TRANSFER_TC', label: 'Transfer / Leaving Certificate (TC)', desc: 'Full school leaving & course completion clearance document.' },
    { value: 'MIGRATION', label: 'Migration & No-Dues Certificate', desc: 'Board/university migration & zero-dues confirmation.' },
  ];

  readonly distinctClasses = computed(() => {
    const s = new Set<string>();
    this.students().forEach((st) => {
      if (st.gradeLevel) s.add(st.gradeLevel);
    });
    return Array.from(s).sort();
  });

  readonly filteredStudents = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const cls = this.selectedClass().trim();
    return this.students().filter((st) => {
      if (cls && st.gradeLevel !== cls) return false;
      if (!q) return true;
      return (
        st.fullName.toLowerCase().includes(q) ||
        st.admissionNumber.toLowerCase().includes(q) ||
        (st.rollNumber || '').toLowerCase().includes(q) ||
        (st.gradeLevel || '').toLowerCase().includes(q)
      );
    });
  });

  readonly activeStudent = computed<Student | null>(() => {
    const id = this.selectedStudentId();
    const list = this.filteredStudents();
    return this.students().find((s) => String(s.id) === String(id)) || list[0] || this.students()[0] || null;
  });

  readonly filteredRequests = computed(() => {
    const stFilter = this.requestStatusFilter();
    const typeFilter = this.requestTypeFilter();
    return this.requests().filter((r) => {
      if (stFilter !== 'ALL' && r.status !== stFilter) return false;
      if (typeFilter !== 'ALL' && r.docType !== typeFilter) return false;
      return true;
    });
  });

  readonly pendingRequestCount = computed(
    () => this.requests().filter((r) => r.status === 'PENDING').length
  );

  readonly issuedCount = computed(
    () => this.requests().filter((r) => r.status === 'ISSUED').length
  );

  readonly reportSummary = computed(() => {
    const published = this.selectedExams().filter((e) => e.isPublished && e.marksObtained !== null);
    const list = published.length ? published : this.selectedExams();
    const obtained = list.reduce((a, b) => a + Number(b.marksObtained ?? 0), 0);
    const max = list.reduce((a, b) => a + Number(b.maxMarks ?? 0), 0);
    const pct = max > 0 ? (obtained / max) * 100 : 0;
    const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : pct > 0 ? 'C' : '—';
    return { obtained, max, pct, grade, rows: list };
  });

  ngOnInit(): void {
    const studioTab = this.route.snapshot.data['studioTab'] as StudioTab | undefined;
    if (studioTab) {
      this.activeTab.set(studioTab);
    }

    this.route.queryParams.subscribe((params) => {
      if (params['tab']) {
        this.activeTab.set(params['tab'] as StudioTab);
      }
      if (params['studentId']) {
        this.selectStudent(String(params['studentId']));
      }
    });

    this.loadStudents();
    this.loadAllRequests();
  }

  setTab(tab: StudioTab): void {
    this.activeTab.set(tab);
  }

  loadStudents(): void {
    const orgId = this.currentOrg()?.id;
    this.isLoading.set(true);
    this.graphql.query<{ students: Student[] }>(GET_STUDENTS_QUERY, { organizationId: orgId || null }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const list = res?.students || [];
        this.students.set(list);
        if (!this.selectedStudentId() && list.length > 0) {
          this.selectStudent(String(list[0].id));
        } else if (this.selectedStudentId()) {
          this.loadStudentAcademicDetails(this.selectedStudentId());
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.message || 'Could not load students.');
      },
    });
  }

  loadAllRequests(): void {
    const orgId = this.currentOrg()?.id;
    this.graphql
      .query<{ allDocumentRequests: DocumentRequestRow[] }>(GET_ALL_DOCUMENT_REQUESTS_QUERY, {
        organizationId: orgId || null,
      })
      .subscribe({
        next: (res) => this.requests.set(res?.allDocumentRequests || []),
        error: () => {},
      });
  }

  selectStudent(id: string): void {
    this.selectedStudentId.set(id);
    this.loadStudentAcademicDetails(id);
  }

  loadStudentAcademicDetails(studentId: string): void {
    if (!studentId) return;
    this.graphql
      .query<{ studentExamResults: DocExamRow[] }>(GET_STUDENT_EXAMS_FOR_ADMIN_QUERY, { studentId })
      .subscribe({
        next: (res) => {
          const rows = res?.studentExamResults || [];
          this.selectedExams.set(rows);
          if (rows.length > 0 && rows[0].examName) {
            this.examSeries = rows[0].examName;
          }
        },
        error: () => this.selectedExams.set([]),
      });

    this.graphql
      .query<{ studentFeeInvoices: DocFeeInvoice[] }>(GET_STUDENT_FEES_FOR_ADMIN_QUERY, { studentId })
      .subscribe({
        next: (res) => this.selectedInvoices.set(res?.studentFeeInvoices || []),
        error: () => this.selectedInvoices.set([]),
      });
  }

  toggleBatchSelect(studentId: string): void {
    const id = String(studentId);
    const cur = this.batchSelectedIds();
    this.batchSelectedIds.set(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  }

  selectAllFiltered(): void {
    const ids = this.filteredStudents().map((s) => String(s.id));
    const cur = this.batchSelectedIds();
    const allSelected = ids.length > 0 && ids.every((id) => cur.includes(id));
    this.batchSelectedIds.set(allSelected ? [] : ids);
  }

  private resolveTargetStudents(): DocStudentInfo[] {
    const selectedIds = this.batchSelectedIds();
    if (selectedIds.length > 0) {
      return this.students().filter((s) => selectedIds.includes(String(s.id)));
    }
    const st = this.activeStudent();
    return st ? [st] : [];
  }

  printIdCards(): void {
    const targets = this.resolveTargetStudents();
    if (!targets.length) return;
    printDocumentHtml(buildIdCardHtml(this.currentOrg(), targets));
  }

  downloadIdCards(): void {
    const targets = this.resolveTargetStudents();
    if (!targets.length) return;
    const label = targets.length === 1 ? targets[0].admissionNumber || targets[0].id : `Batch-${targets.length}`;
    downloadHtmlDocument(buildIdCardHtml(this.currentOrg(), targets), `ID-Cards-${label}.html`);
    this.notify(`Downloaded ID Card sheet for ${targets.length} student(s).`);
  }

  printAdmitCards(): void {
    const targets = this.resolveTargetStudents();
    if (!targets.length) return;
    printDocumentHtml(
      buildAdmitCardHtml(this.currentOrg(), targets, this.selectedExams(), { examSeries: this.examSeries })
    );
  }

  downloadAdmitCards(): void {
    const targets = this.resolveTargetStudents();
    if (!targets.length) return;
    const label = targets.length === 1 ? targets[0].admissionNumber || targets[0].id : `Batch-${targets.length}`;
    downloadHtmlDocument(
      buildAdmitCardHtml(this.currentOrg(), targets, this.selectedExams(), { examSeries: this.examSeries }),
      `Admit-Card-${label}.html`
    );
    this.notify(`Downloaded Admit Card for ${targets.length} student(s).`);
  }

  printCertificate(): void {
    const st = this.activeStudent();
    if (!st) return;
    printDocumentHtml(
      buildCertificateHtml(this.currentOrg(), st, this.certificateType, {
        purpose: this.certificatePurpose,
        remarks: this.certificateRemarks,
        issuedBy: 'Campus Administration',
      })
    );
  }

  downloadCertificate(): void {
    const st = this.activeStudent();
    if (!st) return;
    downloadHtmlDocument(
      buildCertificateHtml(this.currentOrg(), st, this.certificateType, {
        purpose: this.certificatePurpose,
        remarks: this.certificateRemarks,
        issuedBy: 'Campus Administration',
      }),
      `${this.certificateType}-${st.admissionNumber || st.id}.html`
    );
    this.notify(`Downloaded ${this.certificateType.replace('_', ' ')} for ${st.fullName}.`);
  }

  printReportCard(): void {
    const st = this.activeStudent();
    if (!st) return;
    printDocumentHtml(buildReportCardHtml(this.currentOrg(), st, this.selectedExams(), { examName: this.examSeries }));
  }

  downloadReportCard(): void {
    const st = this.activeStudent();
    if (!st) return;
    downloadHtmlDocument(
      buildReportCardHtml(this.currentOrg(), st, this.selectedExams(), { examName: this.examSeries }),
      `Report-Card-${st.admissionNumber || st.id}.html`
    );
    this.notify(`Downloaded Report Card for ${st.fullName}.`);
  }

  printFeeStatement(): void {
    const st = this.activeStudent();
    if (!st) return;
    printDocumentHtml(buildFeeStatementHtml(this.currentOrg(), st, this.selectedInvoices()));
  }

  downloadFeeStatement(): void {
    const st = this.activeStudent();
    if (!st) return;
    downloadHtmlDocument(
      buildFeeStatementHtml(this.currentOrg(), st, this.selectedInvoices()),
      `Fee-Statement-${st.admissionNumber || st.id}.html`
    );
    this.notify(`Downloaded Fee Statement for ${st.fullName}.`);
  }

  printSingleFeeReceipt(inv: DocFeeInvoice): void {
    const st = this.activeStudent();
    if (!st) return;
    printDocumentHtml(buildFeeReceiptHtml(this.currentOrg(), st, inv));
  }

  downloadSingleFeeReceipt(inv: DocFeeInvoice): void {
    const st = this.activeStudent();
    if (!st) return;
    const rcpt = inv.receiptNumber || inv.invoiceNumber || 'Receipt';
    downloadHtmlDocument(buildFeeReceiptHtml(this.currentOrg(), st, inv), `Fee-Receipt-${rcpt}.html`);
  }

  exportStudentsRosterCsv(): void {
    const rows = this.filteredStudents().map((s) => [
      s.admissionNumber,
      s.rollNumber,
      s.fullName,
      s.gradeLevel,
      s.section,
      s.bloodGroup,
      s.guardianName,
      s.guardianPhone,
      s.status,
    ]);
    downloadCsvFile(
      ['Admission No', 'Roll No', 'Student Name', 'Class', 'Section', 'Blood Group', 'Guardian', 'Emergency Phone', 'Status'],
      rows,
      'Student-ID-Documents-Roster.csv'
    );
  }

  issueSingleToPortal(docType: string): void {
    const st = this.activeStudent();
    if (!st) return;
    this.isIssuing.set(true);
    this.graphql
      .mutate<{ issueStudentDocument: DocumentRequestRow }>(ISSUE_STUDENT_DOCUMENT_MUTATION, {
        studentId: st.id,
        docType,
        purpose:
          docType === 'ADMIT_CARD'
            ? `Admit Card for ${this.examSeries}`
            : docType === 'ID_CARD'
            ? 'Official Academic Session 2026-27 ID Card'
            : this.certificatePurpose,
        examSeries: docType === 'ADMIT_CARD' || docType === 'REPORT_CARD' ? this.examSeries : '',
        remarks: this.certificateRemarks || 'Issued from School Document Studio & pushed to Student Portal',
      })
      .subscribe({
        next: (res) => {
          this.isIssuing.set(false);
          const code = res?.issueStudentDocument?.issueCode || '';
          this.notify(`${docType.replace('_', ' ')} (${code}) issued for ${st.fullName} — now downloadable in Student Portal.`);
          this.loadAllRequests();
        },
        error: (err) => {
          this.isIssuing.set(false);
          this.errorMsg.set(err?.message || 'Failed to issue document.');
        },
      });
  }

  issueBatchToPortal(docType: string): void {
    const orgId = this.currentOrg()?.id;
    const grade = this.selectedClass() || null;
    this.isIssuing.set(true);
    this.graphql
      .mutate<{ bulkIssueStudentDocuments: DocumentRequestRow[] }>(BULK_ISSUE_STUDENT_DOCUMENTS_MUTATION, {
        docType,
        organizationId: orgId || null,
        gradeLevel: grade,
        purpose:
          docType === 'ADMIT_CARD'
            ? `Batch Admit Card: ${this.examSeries}`
            : `Batch ${docType.replace('_', ' ')} (${grade || 'All Classes'})`,
        examSeries: docType === 'ADMIT_CARD' ? this.examSeries : '',
      })
      .subscribe({
        next: (res) => {
          this.isIssuing.set(false);
          const count = res?.bulkIssueStudentDocuments?.length || 0;
          this.notify(`Batch issued ${count} ${docType.replace('_', ' ')}(s) for ${grade || 'all active classes'} to Student Portal.`);
          this.loadAllRequests();
        },
        error: (err) => {
          this.isIssuing.set(false);
          this.errorMsg.set(err?.message || 'Failed to run batch generation.');
        },
      });
  }

  updateRequestStatus(req: DocumentRequestRow, status: 'ISSUED' | 'REJECTED'): void {
    this.graphql
      .mutate(UPDATE_DOCUMENT_REQUEST_STATUS_MUTATION, {
        requestId: req.id,
        status,
        remarks: status === 'ISSUED' ? 'Verified and issued by Administration Office' : 'Returned for clarification',
      })
      .subscribe({
        next: () => {
          this.notify(`Request #${req.id} (${req.docType}) marked ${status}.`);
          this.loadAllRequests();
        },
        error: (err) => this.errorMsg.set(err?.message || 'Could not update request status.'),
      });
  }

  private buildRequestHtml(req: DocumentRequestRow): string {
    const st = req.student || ({ fullName: 'Student' } as Student);
    if (req.docType === 'ID_CARD') {
      return buildIdCardHtml(this.currentOrg(), [st], req.issueCode);
    }
    if (req.docType === 'ADMIT_CARD') {
      return buildAdmitCardHtml(this.currentOrg(), [st], this.selectedExams(), {
        examSeries: req.examSeries || this.examSeries,
        issueCode: req.issueCode,
      });
    }
    if (req.docType === 'REPORT_CARD') {
      return buildReportCardHtml(this.currentOrg(), st, this.selectedExams(), {
        examName: req.examSeries || this.examSeries,
        issueCode: req.issueCode,
      });
    }
    return buildCertificateHtml(this.currentOrg(), st, req.docType, {
      issueCode: req.issueCode,
      purpose: req.purpose,
      remarks: req.remarks,
      issuedBy: req.issuedBy || 'Campus Office',
      issuedAt: req.issuedAt,
    });
  }

  printRequestDoc(req: DocumentRequestRow): void {
    printDocumentHtml(this.buildRequestHtml(req));
  }

  downloadRequestDoc(req: DocumentRequestRow): void {
    const adm = req.student?.admissionNumber || req.id;
    downloadHtmlDocument(this.buildRequestHtml(req), `${req.docType}-${adm}.html`);
  }

  private notify(msg: string): void {
    this.feedbackMsg.set(msg);
    setTimeout(() => this.feedbackMsg.set(''), 4500);
  }
}
