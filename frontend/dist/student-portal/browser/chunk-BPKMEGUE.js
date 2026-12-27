function e(n){return String(n??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function $(n){let i=(n.fullName||`${n.firstName||""} ${n.lastName||""}`).trim().split(/\s+/).filter(Boolean);return i.length>=2?(i[0][0]+i[i.length-1][0]).toUpperCase():i.length===1?i[0].slice(0,2).toUpperCase():"ST"}function g(n){return(n.fullName||`${n.firstName||""} ${n.lastName||""}`).trim()||"Student"}function I(){return new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}function N(n){let t=(n?.currencyCode||"INR").toUpperCase();return t==="USD"?"$":t==="EUR"?"\u20AC":t==="GBP"?"\xA3":"\u20B9"}function C(n){let t=Array.from(n||"VERIFIED").reduce((a,s,o)=>a+s.charCodeAt(0)*(o+3),17),i="";for(let a=0;a<5;a++)for(let s=0;s<5;s++)(a===0&&s===0||a===0&&s===4||a===4&&s===0||(t+a*7+s*11)%2===0)&&(i+=`<rect x="${4+s*7}" y="${4+a*7}" width="5.5" height="5.5" rx="1" fill="#1e3a8a"/>`);return`<svg width="44" height="44" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" style="border:1px solid #cbd5e1;border-radius:6px;background:#fff;">${i}</svg>`}var D=`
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
`;function m(n,t,i){return`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${e(n)}</title>
  <style>${D}
${t}</style>
</head>
<body>${i}</body>
</html>`}function h(n,t,i){let a=e(n?.name||"Campus Academic Institution"),s=e(n?.affiliationBoard||"Recognized Institution"),o=e(n?.code||"CAMPUS"),f=[n?.address,n?.phone,n?.email].filter(Boolean).map(e).join(" \u2022 ");return`
    <div class="letterhead">
      <div>
        <span class="doc-pill">${e(t)}</span>
        <h1 class="school-name" style="margin-top:8px;">${a}</h1>
        <p class="school-meta">${s} &bull; Code: ${o}${n?.affiliationNumber?` &bull; Affiliation #: ${e(n.affiliationNumber)}`:""}</p>
        ${f?`<p class="school-meta">${f}</p>`:""}
      </div>
      <div style="text-align:right;display:flex;align-items:center;gap:10px;">
        <div>
          <span class="info-label">Ref / Issue Code</span>
          <strong style="font-size:12px;font-family:monospace;color:#1d4ed8;">${e(i||"VERIFIED")}</strong>
          <span class="info-label" style="margin-top:4px;">Date: ${e(I())}</span>
        </div>
        ${C(i||a)}
      </div>
    </div>
  `}function w(n,t,i){let a=e(n?.name||"Academic Campus"),s=e(n?.affiliationBoard||"Recognized Board"),o=e(n?.code||"ERP"),f=e(n?.phone||"Campus Office"),r=e(n?.address||"Main Campus"),l=e(n?.principalOrDirectorName||"Principal / Director"),p=t.map(d=>{let b=e(d.admissionNumber||`ID-${d.id||"001"}`),x=i||`IDC-${b}`;return`
        <div class="id-pair">
          <div class="id-card">
            <div class="id-banner">
              <div>
                <div class="id-kicker">OFFICIAL STUDENT IDENTITY CARD</div>
                <div class="id-school">${a}</div>
                <div class="id-sub">${s} &bull; ${o}</div>
              </div>
              <div class="id-badge">2026-27</div>
            </div>
            <div class="id-body">
              <div class="id-avatar">${e($(d))}</div>
              <div style="min-width:0;flex:1;">
                <div class="id-name">${e(g(d))}</div>
                <div class="id-class">${e(d.gradeLevel||"Grade")} ${d.section?`\u2022 Sec ${e(d.section)}`:""}</div>
                <div class="id-adm">Adm No: <strong>${b}</strong></div>
              </div>
              ${C(x)}
            </div>
            <div class="id-meta">
              <div><span>Roll No</span><strong>${e(d.rollNumber||"N/A")}</strong></div>
              <div><span>Blood Grp</span><strong style="color:#dc2626;">${e(d.bloodGroup||"N/A")}</strong></div>
              <div><span>DOB</span><strong>${e(d.dateOfBirth||"N/A")}</strong></div>
              <div><span>Emergency</span><strong>${e(d.guardianPhone||d.phoneNumber||"N/A")}</strong></div>
            </div>
            <div class="id-foot">
              <span>${e(d.guardianName?`C/O ${d.guardianName}`:"Verified Campus Scholar")}</span>
              <span>${e(x)}</span>
            </div>
          </div>

          <div class="id-card id-back">
            <div class="id-back-head">CAMPUS VERIFICATION &amp; INSTRUCTIONS</div>
            <div style="padding:12px 14px;font-size:10.5px;color:#334155;line-height:1.45;flex:1;">
              <div><strong>Address:</strong> ${e(d.address||r)}</div>
              <div style="margin-top:4px;"><strong>Campus Helpline:</strong> ${f}</div>
              <div style="margin-top:6px;color:#475569;">
                1. Carrying this identity card is mandatory inside campus &amp; exam halls.<br/>
                2. Non-transferable. Report loss immediately to the Registrar Office.<br/>
                3. Valid for Academic Session 2026-27 unless revoked.
              </div>
            </div>
            <div class="id-back-sig">
              <span>Student Sign</span>
              <span>${l}<br/><em style="font-weight:400;color:#64748b;">Issuing Authority</em></span>
            </div>
          </div>
        </div>
      `}).join("");return m(`ID Cards - ${n?.name||"School ERP"}`,`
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
  `,`<div class="id-grid">${p}</div>`)}function T(n,t,i,a){let s=a?.examSeries||i[0]?.examName||"Annual / Term Examination 2026-27",o=e(n?.principalOrDirectorName||"Controller of Examinations"),f=t.map(r=>{let l=a?.issueCode||`ADM-${r.admissionNumber||r.id||"001"}`,p=i.length?i.map((u,d)=>`
          <tr>
            <td>${d+1}</td>
            <td style="font-family:monospace;font-weight:700;">${e(u.subjectCode||"SUB")}</td>
            <td style="font-weight:600;">${e(u.subjectName||"Subject")}</td>
            <td>${e(u.examDate||"As Scheduled")}</td>
            <td>${e(u.roomNumber||"Main Exam Hall")}</td>
            <td style="height:28px;"></td>
          </tr>
        `).join(""):'<tr><td colspan="6" style="text-align:center;color:#64748b;">Standard scheduled examination timetable applies.</td></tr>';return`
        <div class="a4-sheet">
          ${h(n,`ADMIT CARD \u2022 ${s}`,l)}
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;">
            <div class="info-grid" style="flex:1;margin-bottom:14px;">
              <div><span class="info-label">Candidate Name</span><span class="info-value">${e(g(r))}</span></div>
              <div><span class="info-label">Admission No.</span><span class="info-value">${e(r.admissionNumber||"N/A")}</span></div>
              <div><span class="info-label">Roll Number</span><span class="info-value">${e(r.rollNumber||"N/A")}</span></div>
              <div><span class="info-label">Class / Batch</span><span class="info-value">${e(r.gradeLevel||"N/A")} ${r.section?`\u2022 ${e(r.section)}`:""}</span></div>
              <div><span class="info-label">Guardian</span><span class="info-value">${e(r.guardianName||"N/A")}</span></div>
              <div><span class="info-label">Eligibility</span><span class="info-value" style="color:#059669;">CLEARED &amp; ELIGIBLE</span></div>
            </div>
            <div style="width:94px;height:112px;border:1.5px solid #94a3b8;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f8fafc;flex-shrink:0;">
              <div style="width:48px;height:48px;border-radius:999px;background:#2563eb;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;">${e($(r))}</div>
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
            <tbody>${p}</tbody>
          </table>

          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px;font-size:11px;color:#475569;line-height:1.55;">
            <strong style="color:#0f172a;">Candidate Instructions:</strong>
            Arrive at the examination center at least 20 minutes before reporting time with this printed Admit Card and Student ID Card. Electronic gadgets and unauthorized study aids are strictly prohibited.
          </div>

          <div class="sig-row">
            <div class="sig-box"><div class="sig-line">Candidate Signature</div></div>
            <div class="sig-box"><div class="sig-line">Class Teacher / Coordinator</div></div>
            <div class="sig-box"><div class="sig-line">${o}</div></div>
          </div>
        </div>
      `}).join("");return m(`Admit Card - ${s}`,"",f)}function S(n,t,i,a){let s=(i||"BONAFIDE").toUpperCase(),f={BONAFIDE:"Bonafide & Enrollment Certificate",CHARACTER:"Character & Conduct Certificate",STUDY_CERTIFICATE:"Study & Regular Attendance Certificate",FEE_CERTIFICATE:"Official Fee Paid Statement Certificate",TRANSFER_TC:"Transfer / Course Completion Certificate",MIGRATION:"Migration & No-Dues Certificate",ADMIT_CARD:"Examination Hall Ticket Eligibility Certificate"}[s]||`${s.replace(/_/g," ")} Certificate`,r=e(n?.name||"Academic Institution"),l=e(g(t)),p=e(t.guardianName||"Parent / Guardian"),u=e(t.admissionNumber||"N/A"),d=e(`${t.gradeLevel||"Current Batch"}${t.section?" - Section "+t.section:""}`),b=e(t.dateOfBirth||"As per school record"),x=a?.issueCode||`${s.slice(0,3)}-${u}`,y=e(n?.principalOrDirectorName||"Principal / Director"),c=`This is to certify that <strong>${l}</strong> (Admission No: <strong>${u}</strong>), Ward of <strong>${p}</strong>, is a bonafide student of <strong>${r}</strong> enrolled in <strong>${d}</strong> for the Academic Session <strong>2026-27</strong>.`;s==="CHARACTER"?c+=" During their association with the institution, their character, discipline, and general conduct have been found <strong>Exemplary and Good</strong>.":s==="TRANSFER_TC"?c+=" They have completed all academic/library/fee obligations as of date and are granted this <strong>Transfer / Course Completion Certificate</strong> for pursuing further studies.":s==="STUDY_CERTIFICATE"?c+=` As per admission register records, their date of birth is <strong>${b}</strong> and they have attended regular classes satisfactorily in this institution.`:s==="FEE_CERTIFICATE"?c+=" All prescribed institutional tuition and academic fees for the stated period have been accounted in our student finance ledger.":s==="MIGRATION"&&(c+=" The institution has no objection to their migration/transfer to another recognized board or university upon completion of clearance.");let v=`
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
  `,A=`
    <div class="a4-sheet">
      <div class="cert-frame">
        ${h(n,"OFFICIAL INSTITUTIONAL CERTIFICATE",x)}
        <h2 class="cert-title">${e(f)}</h2>
        <p class="cert-sub">To Whomsoever It May Concern &bull; Verified Digital Record</p>

        <p class="cert-body">${c}</p>

        <div class="info-grid">
          <div><span class="info-label">Student Name</span><span class="info-value">${l}</span></div>
          <div><span class="info-label">Admission / Roll #</span><span class="info-value">${u} / ${e(t.rollNumber||"N/A")}</span></div>
          <div><span class="info-label">Class / Program</span><span class="info-value">${d}</span></div>
          <div><span class="info-label">Date of Birth</span><span class="info-value">${b}</span></div>
          <div><span class="info-label">Purpose</span><span class="info-value">${e(a?.purpose||"Official Verification")}</span></div>
          <div><span class="info-label">Issued By</span><span class="info-value">${e(a?.issuedBy||"Campus Office")}</span></div>
        </div>

        ${a?.remarks?`<p style="font-size:12px;color:#475569;"><strong>Official Remarks:</strong> ${e(a.remarks)}</p>`:""}

        <div class="sig-row">
          <div class="sig-box"><div class="sig-line">Prepared / Verified By</div></div>
          <div class="sig-box"><div class="sig-line">Institution Seal</div></div>
          <div class="sig-box"><div class="sig-line">${y}</div></div>
        </div>
      </div>
    </div>
  `;return m(`${f} - ${g(t)}`,v,A)}function E(n,t,i,a){let s=i.filter(c=>c.isPublished&&c.marksObtained!==null&&c.marksObtained!==void 0),o=s.length?s:i,f=o.reduce((c,v)=>c+Number(v.marksObtained??0),0),r=o.reduce((c,v)=>c+Number(v.maxMarks??100),0),l=r>0?(f/r*100).toFixed(1):"0.0",p=Number(l),u=p>=90?"A+":p>=80?"A":p>=70?"B+":p>=60?"B":p>=40?"C":"N/A",d=a?.examName||o[0]?.examName||"Academic Term Marksheet 2026-27",b=a?.issueCode||`RPT-${t.admissionNumber||t.id||"001"}`,x=o.length?o.map((c,v)=>`
      <tr>
        <td>${v+1}</td>
        <td style="font-family:monospace;">${e(c.subjectCode||"SUB")}</td>
        <td style="font-weight:600;">${e(c.subjectName||"Subject")}</td>
        <td>${c.maxMarks??100}</td>
        <td style="font-weight:700;color:#1d4ed8;">${c.marksObtained??"\u2014"}</td>
        <td><strong>${e(c.grade||"\u2014")}</strong></td>
        <td>${e(c.remarks||"Good Progress")}</td>
      </tr>
    `).join(""):'<tr><td colspan="7" style="text-align:center;color:#64748b;">No published marks available yet.</td></tr>',y=`
    <div class="a4-sheet">
      ${h(n,`REPORT CARD \u2022 ${d}`,b)}
      <div class="info-grid">
        <div><span class="info-label">Student Name</span><span class="info-value">${e(g(t))}</span></div>
        <div><span class="info-label">Admission Number</span><span class="info-value">${e(t.admissionNumber||"N/A")}</span></div>
        <div><span class="info-label">Class / Batch</span><span class="info-value">${e(t.gradeLevel||"N/A")} ${t.section?`\u2022 Sec ${e(t.section)}`:""}</span></div>
        <div><span class="info-label">Aggregate Marks</span><span class="info-value">${f} / ${r}</span></div>
        <div><span class="info-label">Percentage</span><span class="info-value" style="color:#1d4ed8;">${l}%</span></div>
        <div><span class="info-label">Overall Grade</span><span class="info-value" style="color:#059669;">${u}</span></div>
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
        <tbody>${x}</tbody>
      </table>

      <div class="sig-row">
        <div class="sig-box"><div class="sig-line">Class Teacher</div></div>
        <div class="sig-box"><div class="sig-line">Examination Controller</div></div>
        <div class="sig-box"><div class="sig-line">${e(n?.principalOrDirectorName||"Principal / Director")}</div></div>
      </div>
    </div>
  `;return m(`Report Card - ${g(t)}`,"",y)}function R(n,t,i){let a=N(n),s=i.receiptNumber||i.invoiceNumber||"RCPT-001",o=`
    <div class="a4-sheet">
      ${h(n,"OFFICIAL FEE PAYMENT RECEIPT",s)}
      <div class="info-grid">
        <div><span class="info-label">Student Name</span><span class="info-value">${e(g(t))}</span></div>
        <div><span class="info-label">Admission No.</span><span class="info-value">${e(t.admissionNumber||"N/A")}</span></div>
        <div><span class="info-label">Class / Section</span><span class="info-value">${e(t.gradeLevel||"N/A")} ${t.section?`\u2022 ${e(t.section)}`:""}</span></div>
        <div><span class="info-label">Receipt Number</span><span class="info-value">${e(s)}</span></div>
        <div><span class="info-label">Payment Mode</span><span class="info-value">${e(i.paymentMode||"ONLINE")}</span></div>
        <div><span class="info-label">Status</span><span class="info-value" style="color:#059669;">${e(i.status||"PAID")}</span></div>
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
            <td style="font-family:monospace;">${e(i.invoiceNumber||s)}</td>
            <td style="font-weight:700;">${e(i.title||"Tuition & Campus Fees")}</td>
            <td>${e(i.feeCategory||"Tuition")}</td>
            <td>${a}${Number(i.amount??0).toLocaleString()}</td>
            <td style="font-weight:800;color:#059669;">${a}${Number(i.paidAmount??i.amount??0).toLocaleString()}</td>
          </tr>
        </tbody>
      </table>

      <div class="sig-row">
        <div class="sig-box"><div class="sig-line">Payer / Parent Copy</div></div>
        <div class="sig-box"><div class="sig-line">Accounts Officer / Cashier</div></div>
      </div>
    </div>
  `;return m(`Fee Receipt ${s}`,"",o)}function k(n,t,i){let a=N(n),s=i.reduce((l,p)=>l+Number(p.amount??0),0),o=i.reduce((l,p)=>l+Number(p.paidAmount??0),0),f=i.map(l=>`
    <tr>
      <td style="font-family:monospace;">${e(l.invoiceNumber||"\u2014")}</td>
      <td style="font-weight:600;">${e(l.title||"Fee")}</td>
      <td>${e(l.feeCategory||"Tuition")}</td>
      <td>${a}${Number(l.amount??0).toLocaleString()}</td>
      <td>${a}${Number(l.paidAmount??0).toLocaleString()}</td>
      <td>${e(l.dueDate||"\u2014")}</td>
      <td><strong>${e(l.status||"PENDING")}</strong></td>
    </tr>
  `).join(""),r=`
    <div class="a4-sheet">
      ${h(n,"STUDENT FEE STATEMENT & LEDGER",`FEE-${t.admissionNumber||"001"}`)}
      <div class="info-grid">
        <div><span class="info-label">Student Name</span><span class="info-value">${e(g(t))}</span></div>
        <div><span class="info-label">Admission Number</span><span class="info-value">${e(t.admissionNumber||"N/A")}</span></div>
        <div><span class="info-label">Class / Batch</span><span class="info-value">${e(t.gradeLevel||"N/A")} ${t.section?`\u2022 ${e(t.section)}`:""}</span></div>
        <div><span class="info-label">Total Billed</span><span class="info-value">${a}${s.toLocaleString()}</span></div>
        <div><span class="info-label">Total Paid</span><span class="info-value" style="color:#059669;">${a}${o.toLocaleString()}</span></div>
        <div><span class="info-label">Balance Due</span><span class="info-value" style="color:#dc2626;">${a}${Math.max(0,s-o).toLocaleString()}</span></div>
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
        <tbody>${f||'<tr><td colspan="7" style="text-align:center;">No fee records.</td></tr>'}</tbody>
      </table>
    </div>
  `;return m(`Fee Statement - ${g(t)}`,"",r)}function O(n,t,i){let a=i.filter(r=>r.status==="PRESENT"||r.status==="HALF_DAY").length,s=i.length?(a/i.length*100).toFixed(1):"100.0",o=i.map(r=>`
    <tr>
      <td>${e(r.date)}</td>
      <td>${e(r.className)}</td>
      <td><strong>${e(r.status)}</strong></td>
      <td>${e(r.remarks||"\u2014")}</td>
    </tr>
  `).join(""),f=`
    <div class="a4-sheet">
      ${h(n,"STUDENT ATTENDANCE REPORT",`ATT-${t.admissionNumber||"001"}`)}
      <div class="info-grid">
        <div><span class="info-label">Student</span><span class="info-value">${e(g(t))}</span></div>
        <div><span class="info-label">Attendance Rate</span><span class="info-value" style="color:#1d4ed8;">${s}%</span></div>
        <div><span class="info-label">Days Present / Total</span><span class="info-value">${a} / ${i.length}</span></div>
      </div>
      <table class="doc-table">
        <thead><tr><th>Date</th><th>Class &amp; Section</th><th>Status</th><th>Remarks</th></tr></thead>
        <tbody>${o||'<tr><td colspan="4" style="text-align:center;">No attendance entries recorded yet.</td></tr>'}</tbody>
      </table>
    </div>
  `;return m(`Attendance Report - ${g(t)}`,"",f)}function z(n,t,i){let a=i.map(o=>`
    <tr>
      <td style="font-weight:700;">${e(o.dayOfWeek)}</td>
      <td>${o.isBreak?"Break / Recess":`Period ${o.periodNumber}`}</td>
      <td>${e(o.startTime)} \u2013 ${e(o.endTime)}</td>
      <td style="font-weight:600;">${e(o.subjectName)} ${o.subjectCode?`(${e(o.subjectCode)})`:""}</td>
      <td>${e(o.teacherName||"\u2014")}</td>
      <td>${e(o.roomNumber||"\u2014")}</td>
    </tr>
  `).join(""),s=`
    <div class="a4-sheet">
      ${h(n,t.toUpperCase(),"SCH-TT-2026")}
      <table class="doc-table">
        <thead>
          <tr><th>Day</th><th>Slot</th><th>Timing</th><th>Subject</th><th>Faculty</th><th>Room</th></tr>
        </thead>
        <tbody>${a||'<tr><td colspan="6" style="text-align:center;">No timetable slots configured.</td></tr>'}</tbody>
      </table>
    </div>
  `;return m(t,"",s)}function P(n,t){if(typeof window>"u"||typeof document>"u")return;let i=t.endsWith(".html")?t:`${t}.html`,a=new Blob([n],{type:"text/html;charset=utf-8"}),s=URL.createObjectURL(a),o=document.createElement("a");o.href=s,o.download=i,document.body.appendChild(o),o.click(),document.body.removeChild(o),setTimeout(()=>URL.revokeObjectURL(s),1e3)}function j(n,t,i){if(typeof window>"u"||typeof document>"u")return;let a=p=>`"${String(p??"").replace(/"/g,'""')}"`,s=[n.map(a).join(","),...t.map(p=>p.map(a).join(","))],o=new Blob(["\uFEFF"+s.join(`\r
`)],{type:"text/csv;charset=utf-8;"}),f=i.endsWith(".csv")?i:`${i}.csv`,r=URL.createObjectURL(o),l=document.createElement("a");l.href=r,l.download=f,document.body.appendChild(l),l.click(),document.body.removeChild(l),setTimeout(()=>URL.revokeObjectURL(r),1e3)}function B(n){if(typeof window>"u"||typeof document>"u")return;let t=document.createElement("iframe");t.style.position="fixed",t.style.right="0",t.style.bottom="0",t.style.width="0",t.style.height="0",t.style.border="0",document.body.appendChild(t);let i=t.contentWindow?.document;i?(i.open(),i.write(n),i.close(),setTimeout(()=>{try{t.contentWindow?.focus(),t.contentWindow?.print()}finally{setTimeout(()=>t.remove(),1500)}},200)):t.remove()}export{w as a,T as b,S as c,E as d,R as e,k as f,O as g,z as h,P as i,j,B as k};
