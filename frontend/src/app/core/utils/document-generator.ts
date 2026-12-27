export interface DocOrganizationInfo {
  id?: string | number;
  name?: string | null;
  code?: string | null;
  tagline?: string | null;
  affiliationBoard?: string | null;
  registrationNumber?: string | null;
  affiliationNumber?: string | null;
  principalOrDirectorName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  website?: string | null;
  currencyCode?: string | null;
}

export interface DocStudentInfo {
  id?: string | number;
  admissionNumber?: string | null;
  rollNumber?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  gradeLevel?: string | null;
  section?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  dateOfAdmission?: string | null;
  bloodGroup?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  guardianRelation?: string | null;
  address?: string | null;
  status?: string | null;
}

export interface DocExamRow {
  examName?: string | null;
  subjectCode?: string | null;
  subjectName?: string | null;
  examDate?: string | null;
  roomNumber?: string | null;
  maxMarks?: number | null;
  marksObtained?: number | null;
  grade?: string | null;
  remarks?: string | null;
  isPublished?: boolean;
}

export interface DocFeeInvoice {
  invoiceNumber?: string | null;
  title?: string | null;
  feeCategory?: string | null;
  amount?: number | null;
  paidAmount?: number | null;
  dueDate?: string | null;
  status?: string | null;
  paymentMode?: string | null;
  receiptNumber?: string | null;
  paidAt?: string | null;
}

export interface DocIssuedMeta {
  docType?: string | null;
  issueCode?: string | null;
  purpose?: string | null;
  examSeries?: string | null;
  remarks?: string | null;
  issuedBy?: string | null;
  issuedAt?: string | null;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initialsOf(st: DocStudentInfo): string {
  const full = (st.fullName || `${st.firstName || ''} ${st.lastName || ''}`).trim();
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return 'ST';
}

function studentName(st: DocStudentInfo): string {
  return (st.fullName || `${st.firstName || ''} ${st.lastName || ''}`).trim() || 'Student';
}

function formatToday(): string {
  return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function currencySymbol(org?: DocOrganizationInfo | null): string {
  const code = (org?.currencyCode || 'INR').toUpperCase();
  if (code === 'USD') return '$';
  if (code === 'EUR') return '€';
  if (code === 'GBP') return '£';
  return '₹';
}

function makeVerificationSvg(code: string): string {
  const seed = Array.from(code || 'VERIFIED').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 17);
  let cells = '';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const active =
        (r === 0 && c === 0) ||
        (r === 0 && c === 4) ||
        (r === 4 && c === 0) ||
        ((seed + r * 7 + c * 11) % 2 === 0);
      if (active) {
        cells += `<rect x="${4 + c * 7}" y="${4 + r * 7}" width="5.5" height="5.5" rx="1" fill="#1e3a8a"/>`;
      }
    }
  }
  return `<svg width="44" height="44" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" style="border:1px solid #cbd5e1;border-radius:6px;background:#fff;">${cells}</svg>`;
}

const BASE_DOC_CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #0f172a;
    background: #f8fafc;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .a4-sheet {
    max-width: 820px;
    margin: 0 auto 24px;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    padding: 28px 32px;
    box-shadow: 0 4px 18px rgba(15, 23, 42, 0.06);
    page-break-after: always;
  }
  .a4-sheet:last-child { page-break-after: auto; }
  .letterhead {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2px solid #2563eb;
    padding-bottom: 14px;
    margin-bottom: 18px;
    gap: 16px;
  }
  .school-name { font-size: 20px; font-weight: 800; color: #1e3a8a; margin: 0 0 4px; letter-spacing: -0.02em; }
  .school-meta { font-size: 11px; color: #475569; margin: 0; line-height: 1.5; }
  .doc-pill {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    background: #eff6ff;
    color: #1d4ed8;
    border: 1px solid #bfdbfe;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .section-title {
    font-size: 13px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #2563eb;
    margin: 18px 0 10px;
  }
  .info-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px 14px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 14px;
    margin-bottom: 18px;
  }
  .info-label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 700; }
  .info-value { display: block; font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 2px; }
  table.doc-table { width: 100%; border-collapse: collapse; margin: 10px 0 18px; font-size: 12.5px; }
  table.doc-table th {
    background: #f1f5f9;
    color: #334155;
    text-align: left;
    padding: 9px 12px;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border: 1px solid #cbd5e1;
  }
  table.doc-table td {
    padding: 9px 12px;
    border: 1px solid #e2e8f0;
    color: #1e293b;
  }
  .sig-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-top: 34px;
    padding-top: 14px;
    gap: 24px;
  }
  .sig-box { text-align: center; min-width: 170px; }
  .sig-line { border-top: 1px dashed #64748b; padding-top: 6px; font-size: 11px; font-weight: 700; color: #334155; }
  @media print {
    body { background: #ffffff; padding: 0; }
    .a4-sheet { border: none; box-shadow: none; margin: 0; padding: 18px 22px; }
  }
`;

function wrapHtmlDocument(title: string, extraCss: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>${BASE_DOC_CSS}\n${extraCss}</style>
</head>
<body>${bodyHtml}</body>
</html>`;
}

function buildLetterheadHtml(org: DocOrganizationInfo | null | undefined, badgeText: string, refCode?: string): string {
  const schoolName = escapeHtml(org?.name || 'Campus Academic Institution');
  const board = escapeHtml(org?.affiliationBoard || 'Recognized Institution');
  const code = escapeHtml(org?.code || 'CAMPUS');
  const contact = [org?.address, org?.phone, org?.email].filter(Boolean).map(escapeHtml).join(' • ');
  return `
    <div class="letterhead">
      <div>
        <span class="doc-pill">${escapeHtml(badgeText)}</span>
        <h1 class="school-name" style="margin-top:8px;">${schoolName}</h1>
        <p class="school-meta">${board} &bull; Code: ${code}${org?.affiliationNumber ? ` &bull; Affiliation #: ${escapeHtml(org.affiliationNumber)}` : ''}</p>
        ${contact ? `<p class="school-meta">${contact}</p>` : ''}
      </div>
      <div style="text-align:right;display:flex;align-items:center;gap:10px;">
        <div>
          <span class="info-label">Ref / Issue Code</span>
          <strong style="font-size:12px;font-family:monospace;color:#1d4ed8;">${escapeHtml(refCode || 'VERIFIED')}</strong>
          <span class="info-label" style="margin-top:4px;">Date: ${escapeHtml(formatToday())}</span>
        </div>
        ${makeVerificationSvg(refCode || schoolName)}
      </div>
    </div>
  `;
}

/** Builds printable & downloadable Identity Cards (single or batch grid) with front & back details. */
export function buildIdCardHtml(
  org: DocOrganizationInfo | null | undefined,
  students: DocStudentInfo[],
  issuedCode?: string
): string {
  const school = escapeHtml(org?.name || 'Academic Campus');
  const board = escapeHtml(org?.affiliationBoard || 'Recognized Board');
  const orgCode = escapeHtml(org?.code || 'ERP');
  const orgPhone = escapeHtml(org?.phone || 'Campus Office');
  const orgAddr = escapeHtml(org?.address || 'Main Campus');
  const principal = escapeHtml(org?.principalOrDirectorName || 'Principal / Director');

  const cardsHtml = students
    .map((st) => {
      const adm = escapeHtml(st.admissionNumber || `ID-${st.id || '001'}`);
      const ref = issuedCode || `IDC-${adm}`;
      return `
        <div class="id-pair">
          <!-- Front -->
          <div class="id-card">
            <div class="id-banner">
              <div>
                <div class="id-kicker">OFFICIAL STUDENT IDENTITY CARD</div>
                <div class="id-school">${school}</div>
                <div class="id-sub">${board} &bull; ${orgCode}</div>
              </div>
              <div class="id-badge">2026-27</div>
            </div>
            <div class="id-body">
              <div class="id-avatar">${escapeHtml(initialsOf(st))}</div>
              <div style="min-width:0;flex:1;">
                <div class="id-name">${escapeHtml(studentName(st))}</div>
                <div class="id-class">${escapeHtml(st.gradeLevel || 'Grade')} ${st.section ? `• Sec ${escapeHtml(st.section)}` : ''}</div>
                <div class="id-adm">Adm No: <strong>${adm}</strong></div>
              </div>
              ${makeVerificationSvg(ref)}
            </div>
            <div class="id-meta">
              <div><span>Roll No</span><strong>${escapeHtml(st.rollNumber || 'N/A')}</strong></div>
              <div><span>Blood Grp</span><strong style="color:#dc2626;">${escapeHtml(st.bloodGroup || 'N/A')}</strong></div>
              <div><span>DOB</span><strong>${escapeHtml(st.dateOfBirth || 'N/A')}</strong></div>
              <div><span>Emergency</span><strong>${escapeHtml(st.guardianPhone || st.phoneNumber || 'N/A')}</strong></div>
            </div>
            <div class="id-foot">
              <span>${escapeHtml(st.guardianName ? `C/O ${st.guardianName}` : 'Verified Campus Scholar')}</span>
              <span>${escapeHtml(ref)}</span>
            </div>
          </div>

          <!-- Back -->
          <div class="id-card id-back">
            <div class="id-back-head">CAMPUS VERIFICATION &amp; INSTRUCTIONS</div>
            <div style="padding:12px 14px;font-size:10.5px;color:#334155;line-height:1.45;flex:1;">
              <div><strong>Address:</strong> ${escapeHtml(st.address || orgAddr)}</div>
              <div style="margin-top:4px;"><strong>Campus Helpline:</strong> ${orgPhone}</div>
              <div style="margin-top:6px;color:#475569;">
                1. Carrying this identity card is mandatory inside campus &amp; exam halls.<br/>
                2. Non-transferable. Report loss immediately to the Registrar Office.<br/>
                3. Valid for Academic Session 2026-27 unless revoked.
              </div>
            </div>
            <div class="id-back-sig">
              <span>Student Sign</span>
              <span>${principal}<br/><em style="font-weight:400;color:#64748b;">Issuing Authority</em></span>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  const extraCss = `
    .id-grid { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
    .id-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; page-break-inside: avoid; }
    .id-card {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
    }
    .id-banner {
      background: linear-gradient(135deg, #1d4ed8, #0284c7);
      color: #ffffff;
      padding: 10px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .id-kicker { font-size: 8.5px; letter-spacing: 0.1em; opacity: 0.9; font-weight: 700; }
    .id-school { font-size: 13px; font-weight: 800; line-height: 1.25; margin-top: 2px; }
    .id-sub { font-size: 9.5px; opacity: 0.9; }
    .id-badge { background: rgba(255,255,255,0.2); padding: 3px 8px; border-radius: 999px; font-size: 9.5px; font-weight: 700; }
    .id-body { padding: 12px 14px 10px; display: flex; align-items: center; gap: 10px; }
    .id-avatar {
      width: 48px; height: 48px; border-radius: 12px;
      background: linear-gradient(135deg, #2563eb, #38bdf8);
      color: #fff; font-weight: 800; font-size: 16px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .id-name { font-size: 14px; font-weight: 800; color: #0f172a; }
    .id-class { font-size: 11px; font-weight: 700; color: #2563eb; margin-top: 1px; }
    .id-adm { font-size: 10.5px; color: #475569; margin-top: 2px; }
    .id-meta {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 10px;
      padding: 8px 14px; border-top: 1px solid #f1f5f9; font-size: 10.5px;
    }
    .id-meta span { display: block; font-size: 9px; color: #64748b; text-transform: uppercase; }
    .id-meta strong { color: #0f172a; font-weight: 700; }
    .id-foot {
      background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 6px 14px;
      display: flex; justify-content: space-between; font-size: 9.5px; font-weight: 600; color: #475569;
    }
    .id-back-head { background: #1e293b; color: #fff; font-size: 9.5px; font-weight: 700; letter-spacing: 0.08em; padding: 9px 14px; }
    .id-back-sig {
      border-top: 1px dashed #cbd5e1; padding: 10px 14px; display: flex; justify-content: space-between;
      align-items: flex-end; font-size: 10px; font-weight: 700; color: #1e293b; background: #f8fafc;
    }
    @media print { .id-pair { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `;

  return wrapHtmlDocument(
    `ID Cards - ${org?.name || 'School ERP'}`,
    extraCss,
    `<div class="id-grid">${cardsHtml}</div>`
  );
}

/** Builds printable & downloadable Examination Hall Ticket / Admit Card(s). */
export function buildAdmitCardHtml(
  org: DocOrganizationInfo | null | undefined,
  students: DocStudentInfo[],
  exams: DocExamRow[],
  options?: { examSeries?: string; issueCode?: string }
): string {
  const series = options?.examSeries || exams[0]?.examName || 'Annual / Term Examination 2026-27';
  const principal = escapeHtml(org?.principalOrDirectorName || 'Controller of Examinations');

  const sheets = students
    .map((st) => {
      const ref = options?.issueCode || `ADM-${st.admissionNumber || st.id || '001'}`;
      const rows = exams.length
        ? exams
            .map(
              (ex, i) => `
          <tr>
            <td>${i + 1}</td>
            <td style="font-family:monospace;font-weight:700;">${escapeHtml(ex.subjectCode || 'SUB')}</td>
            <td style="font-weight:600;">${escapeHtml(ex.subjectName || 'Subject')}</td>
            <td>${escapeHtml(ex.examDate || 'As Scheduled')}</td>
            <td>${escapeHtml(ex.roomNumber || 'Main Exam Hall')}</td>
            <td style="height:28px;"></td>
          </tr>
        `
            )
            .join('')
        : `<tr><td colspan="6" style="text-align:center;color:#64748b;">Standard scheduled examination timetable applies.</td></tr>`;

      return `
        <div class="a4-sheet">
          ${buildLetterheadHtml(org, `ADMIT CARD • ${series}`, ref)}
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;">
            <div class="info-grid" style="flex:1;margin-bottom:14px;">
              <div><span class="info-label">Candidate Name</span><span class="info-value">${escapeHtml(studentName(st))}</span></div>
              <div><span class="info-label">Admission No.</span><span class="info-value">${escapeHtml(st.admissionNumber || 'N/A')}</span></div>
              <div><span class="info-label">Roll Number</span><span class="info-value">${escapeHtml(st.rollNumber || 'N/A')}</span></div>
              <div><span class="info-label">Class / Batch</span><span class="info-value">${escapeHtml(st.gradeLevel || 'N/A')} ${st.section ? `• ${escapeHtml(st.section)}` : ''}</span></div>
              <div><span class="info-label">Guardian</span><span class="info-value">${escapeHtml(st.guardianName || 'N/A')}</span></div>
              <div><span class="info-label">Eligibility</span><span class="info-value" style="color:#059669;">CLEARED &amp; ELIGIBLE</span></div>
            </div>
            <div style="width:94px;height:112px;border:1.5px solid #94a3b8;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f8fafc;flex-shrink:0;">
              <div style="width:48px;height:48px;border-radius:999px;background:#2563eb;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;">${escapeHtml(initialsOf(st))}</div>
              <span style="font-size:9px;color:#64748b;margin-top:6px;font-weight:700;">CANDIDATE PHOTO</span>
            </div>
          </div>

          <div class="section-title">Examination Datesheet &amp; Invigilator Record</div>
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:40px;">#</th>
                <th>Code</th>
                <th>Subject / Paper</th>
                <th>Exam Date</th>
                <th>Hall / Room</th>
                <th style="width:130px;">Invigilator Sign</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>

          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px;font-size:11px;color:#475569;line-height:1.55;">
            <strong style="color:#0f172a;">Candidate Instructions:</strong>
            Arrive at the examination center at least 20 minutes before reporting time with this printed Admit Card and Student ID Card. Electronic gadgets and unauthorized study aids are strictly prohibited.
          </div>

          <div class="sig-row">
            <div class="sig-box"><div class="sig-line">Candidate Signature</div></div>
            <div class="sig-box"><div class="sig-line">Class Teacher / Coordinator</div></div>
            <div class="sig-box"><div class="sig-line">${principal}</div></div>
          </div>
        </div>
      `;
    })
    .join('');

  return wrapHtmlDocument(`Admit Card - ${series}`, '', sheets);
}

/** Builds printable & downloadable Official School Certificate (Bonafide, Character, Study, TC, Migration, Fee). */
export function buildCertificateHtml(
  org: DocOrganizationInfo | null | undefined,
  student: DocStudentInfo,
  docType: string,
  meta?: DocIssuedMeta
): string {
  const dtype = (docType || 'BONAFIDE').toUpperCase();
  const titleMap: Record<string, string> = {
    BONAFIDE: 'Bonafide & Enrollment Certificate',
    CHARACTER: 'Character & Conduct Certificate',
    STUDY_CERTIFICATE: 'Study & Regular Attendance Certificate',
    FEE_CERTIFICATE: 'Official Fee Paid Statement Certificate',
    TRANSFER_TC: 'Transfer / Course Completion Certificate',
    MIGRATION: 'Migration & No-Dues Certificate',
    ADMIT_CARD: 'Examination Hall Ticket Eligibility Certificate',
  };
  const certTitle = titleMap[dtype] || `${dtype.replace(/_/g, ' ')} Certificate`;
  const school = escapeHtml(org?.name || 'Academic Institution');
  const fullName = escapeHtml(studentName(student));
  const guardian = escapeHtml(student.guardianName || 'Parent / Guardian');
  const adm = escapeHtml(student.admissionNumber || 'N/A');
  const cls = escapeHtml(`${student.gradeLevel || 'Current Batch'}${student.section ? ' - Section ' + student.section : ''}`);
  const dob = escapeHtml(student.dateOfBirth || 'As per school record');
  const ref = meta?.issueCode || `${dtype.slice(0, 3)}-${adm}`;
  const principal = escapeHtml(org?.principalOrDirectorName || 'Principal / Director');

  let bodyParagraph = `This is to certify that <strong>${fullName}</strong> (Admission No: <strong>${adm}</strong>), Ward of <strong>${guardian}</strong>, is a bonafide student of <strong>${school}</strong> enrolled in <strong>${cls}</strong> for the Academic Session <strong>2026-27</strong>.`;
  if (dtype === 'CHARACTER') {
    bodyParagraph += ` During their association with the institution, their character, discipline, and general conduct have been found <strong>Exemplary and Good</strong>.`;
  } else if (dtype === 'TRANSFER_TC') {
    bodyParagraph += ` They have completed all academic/library/fee obligations as of date and are granted this <strong>Transfer / Course Completion Certificate</strong> for pursuing further studies.`;
  } else if (dtype === 'STUDY_CERTIFICATE') {
    bodyParagraph += ` As per admission register records, their date of birth is <strong>${dob}</strong> and they have attended regular classes satisfactorily in this institution.`;
  } else if (dtype === 'FEE_CERTIFICATE') {
    bodyParagraph += ` All prescribed institutional tuition and academic fees for the stated period have been accounted in our student finance ledger.`;
  } else if (dtype === 'MIGRATION') {
    bodyParagraph += ` The institution has no objection to their migration/transfer to another recognized board or university upon completion of clearance.`;
  }

  const extraCss = `
    .cert-frame {
      border: 6px double #1d4ed8;
      border-radius: 14px;
      padding: 28px 34px;
      position: relative;
      background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
    }
    .cert-title {
      text-align: center;
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
      margin: 18px 0 6px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .cert-sub { text-align: center; font-size: 12px; color: #64748b; margin-bottom: 22px; }
    .cert-body { font-size: 15px; line-height: 1.85; color: #1e293b; text-align: justify; margin: 18px 0; }
  `;

  const html = `
    <div class="a4-sheet">
      <div class="cert-frame">
        ${buildLetterheadHtml(org, 'OFFICIAL INSTITUTIONAL CERTIFICATE', ref)}
        <h2 class="cert-title">${escapeHtml(certTitle)}</h2>
        <p class="cert-sub">To Whomsoever It May Concern &bull; Verified Digital Record</p>

        <p class="cert-body">${bodyParagraph}</p>

        <div class="info-grid">
          <div><span class="info-label">Student Name</span><span class="info-value">${fullName}</span></div>
          <div><span class="info-label">Admission / Roll #</span><span class="info-value">${adm} / ${escapeHtml(student.rollNumber || 'N/A')}</span></div>
          <div><span class="info-label">Class / Program</span><span class="info-value">${cls}</span></div>
          <div><span class="info-label">Date of Birth</span><span class="info-value">${dob}</span></div>
          <div><span class="info-label">Purpose</span><span class="info-value">${escapeHtml(meta?.purpose || 'Official Verification')}</span></div>
          <div><span class="info-label">Issued By</span><span class="info-value">${escapeHtml(meta?.issuedBy || 'Campus Office')}</span></div>
        </div>

        ${meta?.remarks ? `<p style="font-size:12px;color:#475569;"><strong>Official Remarks:</strong> ${escapeHtml(meta.remarks)}</p>` : ''}

        <div class="sig-row">
          <div class="sig-box"><div class="sig-line">Prepared / Verified By</div></div>
          <div class="sig-box"><div class="sig-line">Institution Seal</div></div>
          <div class="sig-box"><div class="sig-line">${principal}</div></div>
        </div>
      </div>
    </div>
  `;
  return wrapHtmlDocument(`${certTitle} - ${studentName(student)}`, extraCss, html);
}

/** Builds printable & downloadable Term Marksheet / Report Card. */
export function buildReportCardHtml(
  org: DocOrganizationInfo | null | undefined,
  student: DocStudentInfo,
  exams: DocExamRow[],
  meta?: { examName?: string; issueCode?: string }
): string {
  const published = exams.filter((e) => e.isPublished && e.marksObtained !== null && e.marksObtained !== undefined);
  const rowsSrc = published.length ? published : exams;
  const totalObtained = rowsSrc.reduce((s, r) => s + Number(r.marksObtained ?? 0), 0);
  const totalMax = rowsSrc.reduce((s, r) => s + Number(r.maxMarks ?? 100), 0);
  const pct = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : '0.0';
  const numPct = Number(pct);
  const overallGrade = numPct >= 90 ? 'A+' : numPct >= 80 ? 'A' : numPct >= 70 ? 'B+' : numPct >= 60 ? 'B' : numPct >= 40 ? 'C' : 'N/A';
  const series = meta?.examName || rowsSrc[0]?.examName || 'Academic Term Marksheet 2026-27';
  const ref = meta?.issueCode || `RPT-${student.admissionNumber || student.id || '001'}`;

  const tableRows = rowsSrc.length
    ? rowsSrc
        .map(
          (r, i) => `
      <tr>
        <td>${i + 1}</td>
        <td style="font-family:monospace;">${escapeHtml(r.subjectCode || 'SUB')}</td>
        <td style="font-weight:600;">${escapeHtml(r.subjectName || 'Subject')}</td>
        <td>${r.maxMarks ?? 100}</td>
        <td style="font-weight:700;color:#1d4ed8;">${r.marksObtained ?? '—'}</td>
        <td><strong>${escapeHtml(r.grade || '—')}</strong></td>
        <td>${escapeHtml(r.remarks || 'Good Progress')}</td>
      </tr>
    `
        )
        .join('')
    : `<tr><td colspan="7" style="text-align:center;color:#64748b;">No published marks available yet.</td></tr>`;

  const body = `
    <div class="a4-sheet">
      ${buildLetterheadHtml(org, `REPORT CARD • ${series}`, ref)}
      <div class="info-grid">
        <div><span class="info-label">Student Name</span><span class="info-value">${escapeHtml(studentName(student))}</span></div>
        <div><span class="info-label">Admission Number</span><span class="info-value">${escapeHtml(student.admissionNumber || 'N/A')}</span></div>
        <div><span class="info-label">Class / Batch</span><span class="info-value">${escapeHtml(student.gradeLevel || 'N/A')} ${student.section ? `• Sec ${escapeHtml(student.section)}` : ''}</span></div>
        <div><span class="info-label">Aggregate Marks</span><span class="info-value">${totalObtained} / ${totalMax}</span></div>
        <div><span class="info-label">Percentage</span><span class="info-value" style="color:#1d4ed8;">${pct}%</span></div>
        <div><span class="info-label">Overall Grade</span><span class="info-value" style="color:#059669;">${overallGrade}</span></div>
      </div>

      <div class="section-title">Scholastic Performance Breakdown</div>
      <table class="doc-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Code</th>
            <th>Subject</th>
            <th>Max Marks</th>
            <th>Marks Obtained</th>
            <th>Grade</th>
            <th>Faculty Remarks</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>

      <div class="sig-row">
        <div class="sig-box"><div class="sig-line">Class Teacher</div></div>
        <div class="sig-box"><div class="sig-line">Examination Controller</div></div>
        <div class="sig-box"><div class="sig-line">${escapeHtml(org?.principalOrDirectorName || 'Principal / Director')}</div></div>
      </div>
    </div>
  `;
  return wrapHtmlDocument(`Report Card - ${studentName(student)}`, '', body);
}

/** Builds official Fee Receipt HTML. */
export function buildFeeReceiptHtml(
  org: DocOrganizationInfo | null | undefined,
  student: DocStudentInfo,
  invoice: DocFeeInvoice
): string {
  const cur = currencySymbol(org);
  const rcpt = invoice.receiptNumber || invoice.invoiceNumber || 'RCPT-001';
  const body = `
    <div class="a4-sheet">
      ${buildLetterheadHtml(org, 'OFFICIAL FEE PAYMENT RECEIPT', rcpt)}
      <div class="info-grid">
        <div><span class="info-label">Student Name</span><span class="info-value">${escapeHtml(studentName(student))}</span></div>
        <div><span class="info-label">Admission No.</span><span class="info-value">${escapeHtml(student.admissionNumber || 'N/A')}</span></div>
        <div><span class="info-label">Class / Section</span><span class="info-value">${escapeHtml(student.gradeLevel || 'N/A')} ${student.section ? `• ${escapeHtml(student.section)}` : ''}</span></div>
        <div><span class="info-label">Receipt Number</span><span class="info-value">${escapeHtml(rcpt)}</span></div>
        <div><span class="info-label">Payment Mode</span><span class="info-value">${escapeHtml(invoice.paymentMode || 'ONLINE')}</span></div>
        <div><span class="info-label">Status</span><span class="info-value" style="color:#059669;">${escapeHtml(invoice.status || 'PAID')}</span></div>
      </div>

      <table class="doc-table">
        <thead>
          <tr>
            <th>Invoice #</th>
            <th>Fee Particulars</th>
            <th>Category</th>
            <th>Billed Amount</th>
            <th>Amount Paid</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-family:monospace;">${escapeHtml(invoice.invoiceNumber || rcpt)}</td>
            <td style="font-weight:700;">${escapeHtml(invoice.title || 'Tuition & Campus Fees')}</td>
            <td>${escapeHtml(invoice.feeCategory || 'Tuition')}</td>
            <td>${cur}${Number(invoice.amount ?? 0).toLocaleString()}</td>
            <td style="font-weight:800;color:#059669;">${cur}${Number(invoice.paidAmount ?? invoice.amount ?? 0).toLocaleString()}</td>
          </tr>
        </tbody>
      </table>

      <div class="sig-row">
        <div class="sig-box"><div class="sig-line">Payer / Parent Copy</div></div>
        <div class="sig-box"><div class="sig-line">Accounts Officer / Cashier</div></div>
      </div>
    </div>
  `;
  return wrapHtmlDocument(`Fee Receipt ${rcpt}`, '', body);
}

/** Builds printable Fee Statement across all invoices for a student. */
export function buildFeeStatementHtml(
  org: DocOrganizationInfo | null | undefined,
  student: DocStudentInfo,
  invoices: DocFeeInvoice[]
): string {
  const cur = currencySymbol(org);
  const totalBilled = invoices.reduce((s, i) => s + Number(i.amount ?? 0), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paidAmount ?? 0), 0);
  const rows = invoices
    .map(
      (i) => `
    <tr>
      <td style="font-family:monospace;">${escapeHtml(i.invoiceNumber || '—')}</td>
      <td style="font-weight:600;">${escapeHtml(i.title || 'Fee')}</td>
      <td>${escapeHtml(i.feeCategory || 'Tuition')}</td>
      <td>${cur}${Number(i.amount ?? 0).toLocaleString()}</td>
      <td>${cur}${Number(i.paidAmount ?? 0).toLocaleString()}</td>
      <td>${escapeHtml(i.dueDate || '—')}</td>
      <td><strong>${escapeHtml(i.status || 'PENDING')}</strong></td>
    </tr>
  `
    )
    .join('');

  const body = `
    <div class="a4-sheet">
      ${buildLetterheadHtml(org, 'STUDENT FEE STATEMENT & LEDGER', `FEE-${student.admissionNumber || '001'}`)}
      <div class="info-grid">
        <div><span class="info-label">Student Name</span><span class="info-value">${escapeHtml(studentName(student))}</span></div>
        <div><span class="info-label">Admission Number</span><span class="info-value">${escapeHtml(student.admissionNumber || 'N/A')}</span></div>
        <div><span class="info-label">Class / Batch</span><span class="info-value">${escapeHtml(student.gradeLevel || 'N/A')} ${student.section ? `• ${escapeHtml(student.section)}` : ''}</span></div>
        <div><span class="info-label">Total Billed</span><span class="info-value">${cur}${totalBilled.toLocaleString()}</span></div>
        <div><span class="info-label">Total Paid</span><span class="info-value" style="color:#059669;">${cur}${totalPaid.toLocaleString()}</span></div>
        <div><span class="info-label">Balance Due</span><span class="info-value" style="color:#dc2626;">${cur}${Math.max(0, totalBilled - totalPaid).toLocaleString()}</span></div>
      </div>

      <table class="doc-table">
        <thead>
          <tr>
            <th>Invoice #</th>
            <th>Title</th>
            <th>Category</th>
            <th>Billed</th>
            <th>Paid</th>
            <th>Due Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;">No fee records.</td></tr>'}</tbody>
      </table>
    </div>
  `;
  return wrapHtmlDocument(`Fee Statement - ${studentName(student)}`, '', body);
}

/** Builds Attendance Summary Report HTML. */
export function buildAttendanceReportHtml(
  org: DocOrganizationInfo | null | undefined,
  student: DocStudentInfo,
  rows: Array<{ date: string; className: string; status: string; remarks: string }>
): string {
  const present = rows.filter((r) => r.status === 'PRESENT' || r.status === 'HALF_DAY').length;
  const pct = rows.length ? ((present / rows.length) * 100).toFixed(1) : '100.0';
  const trs = rows
    .map(
      (r) => `
    <tr>
      <td>${escapeHtml(r.date)}</td>
      <td>${escapeHtml(r.className)}</td>
      <td><strong>${escapeHtml(r.status)}</strong></td>
      <td>${escapeHtml(r.remarks || '—')}</td>
    </tr>
  `
    )
    .join('');

  const body = `
    <div class="a4-sheet">
      ${buildLetterheadHtml(org, 'STUDENT ATTENDANCE REPORT', `ATT-${student.admissionNumber || '001'}`)}
      <div class="info-grid">
        <div><span class="info-label">Student</span><span class="info-value">${escapeHtml(studentName(student))}</span></div>
        <div><span class="info-label">Attendance Rate</span><span class="info-value" style="color:#1d4ed8;">${pct}%</span></div>
        <div><span class="info-label">Days Present / Total</span><span class="info-value">${present} / ${rows.length}</span></div>
      </div>
      <table class="doc-table">
        <thead><tr><th>Date</th><th>Class &amp; Section</th><th>Status</th><th>Remarks</th></tr></thead>
        <tbody>${trs || '<tr><td colspan="4" style="text-align:center;">No attendance entries recorded yet.</td></tr>'}</tbody>
      </table>
    </div>
  `;
  return wrapHtmlDocument(`Attendance Report - ${studentName(student)}`, '', body);
}

/** Builds Weekly Timetable or Bell Schedule Print Sheet HTML. */
export function buildTimetableHtml(
  org: DocOrganizationInfo | null | undefined,
  title: string,
  slots: Array<{
    dayOfWeek: string;
    periodNumber: number;
    startTime: string;
    endTime: string;
    subjectName: string;
    subjectCode?: string;
    teacherName?: string;
    roomNumber?: string;
    isBreak?: boolean;
  }>
): string {
  const trs = slots
    .map(
      (s) => `
    <tr>
      <td style="font-weight:700;">${escapeHtml(s.dayOfWeek)}</td>
      <td>${s.isBreak ? 'Break / Recess' : `Period ${s.periodNumber}`}</td>
      <td>${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)}</td>
      <td style="font-weight:600;">${escapeHtml(s.subjectName)} ${s.subjectCode ? `(${escapeHtml(s.subjectCode)})` : ''}</td>
      <td>${escapeHtml(s.teacherName || '—')}</td>
      <td>${escapeHtml(s.roomNumber || '—')}</td>
    </tr>
  `
    )
    .join('');

  const body = `
    <div class="a4-sheet">
      ${buildLetterheadHtml(org, title.toUpperCase(), 'SCH-TT-2026')}
      <table class="doc-table">
        <thead>
          <tr><th>Day</th><th>Slot</th><th>Timing</th><th>Subject</th><th>Faculty</th><th>Room</th></tr>
        </thead>
        <tbody>${trs || '<tr><td colspan="6" style="text-align:center;">No timetable slots configured.</td></tr>'}</tbody>
      </table>
    </div>
  `;
  return wrapHtmlDocument(title, '', body);
}

/** Downloads an HTML formatted official document directly to disk. */
export function downloadHtmlDocument(html: string, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const safeName = filename.endsWith('.html') ? filename : `${filename}.html`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Downloads a clean RFC-4180 CSV spreadsheet directly to disk. */
export function downloadCsvFile(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
  filename: string
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const escapeCsv = (cell: unknown) => `"${String(cell ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))];
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const safeName = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Prints or saves as PDF using a hidden isolated iframe (zero app sidebar/chrome bleed). */
export function printDocumentHtml(html: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => iframe.remove(), 1500);
      }
    }, 200);
  } else {
    iframe.remove();
  }
}
