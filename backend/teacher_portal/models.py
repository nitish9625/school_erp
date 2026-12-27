from django.db import models


class StudyMaterial(models.Model):
    MATERIAL_TYPES = [
        ("NOTES", "Lecture Notes / PDF"),
        ("SLIDES", "Presentation Slides"),
        ("VIDEO", "Recorded Lecture / Video"),
        ("QUESTION_BANK", "Question Bank & Practice"),
        ("LAB_MANUAL", "Lab Manual / Code"),
    ]

    organization = models.ForeignKey("master.Organization", on_delete=models.CASCADE, related_name="study_materials")
    grade_level = models.CharField(max_length=50, default="Grade 10")
    section = models.CharField(max_length=20, default="A", blank=True)
    subject_name = models.CharField(max_length=120)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    material_type = models.CharField(max_length=30, choices=MATERIAL_TYPES, default="NOTES")
    resource_url = models.CharField(max_length=500, blank=True, default="")
    uploaded_by = models.CharField(max_length=120, blank=True, default="")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"[{self.subject_name}] {self.title}"


class LessonPlan(models.Model):
    STATUS_CHOICES = [
        ("PLANNED", "Planned"),
        ("IN_PROGRESS", "In Progress"),
        ("COMPLETED", "Completed"),
    ]

    organization = models.ForeignKey("master.Organization", on_delete=models.CASCADE, related_name="lesson_plans")
    grade_level = models.CharField(max_length=50, default="Grade 10")
    section = models.CharField(max_length=20, default="A", blank=True)
    subject_name = models.CharField(max_length=120)
    unit_number = models.PositiveIntegerField(default=1)
    unit_title = models.CharField(max_length=200)
    topics_summary = models.TextField(blank=True, default="")
    target_date = models.DateField(null=True, blank=True)
    completion_pct = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PLANNED")
    teacher_name = models.CharField(max_length=120, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["subject_name", "unit_number", "id"]

    def __str__(self):
        return f"{self.subject_name} Unit {self.unit_number}: {self.unit_title}"


class PortalMessage(models.Model):
    STATUS_CHOICES = [
        ("OPEN", "Awaiting Reply"),
        ("REPLIED", "Replied"),
    ]

    organization = models.ForeignKey("master.Organization", on_delete=models.CASCADE, related_name="portal_messages")
    student = models.ForeignKey("master.Student", on_delete=models.CASCADE, null=True, blank=True, related_name="portal_messages")
    teacher = models.ForeignKey("master.Teacher", on_delete=models.SET_NULL, null=True, blank=True, related_name="portal_messages")
    sender_name = models.CharField(max_length=120)
    sender_role = models.CharField(max_length=40, default="STUDENT")
    recipient_name = models.CharField(max_length=120, blank=True, default="Faculty Mentor")
    subject = models.CharField(max_length=200)
    message_body = models.TextField()
    reply_body = models.TextField(blank=True, default="")
    replied_by = models.CharField(max_length=120, blank=True, default="")
    replied_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="OPEN")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.sender_name}: {self.subject} ({self.status})"


class DocumentRequest(models.Model):
    DOC_TYPES = [
        ("ID_CARD", "Student / Scholar ID Card"),
        ("ADMIT_CARD", "Exam Admit Card / Hall Ticket"),
        ("BONAFIDE", "Bonafide / Enrollment Certificate"),
        ("STUDY_CERTIFICATE", "Study / Attendance Certificate"),
        ("CHARACTER", "Character / Conduct Certificate"),
        ("FEE_CERTIFICATE", "Fee Paid Statement Certificate"),
        ("REPORT_CARD", "Term Marksheet / Progress Report"),
        ("TRANSFER_TC", "Transfer / Course Completion Certificate"),
        ("MIGRATION", "Migration / Clearance Certificate"),
    ]
    STATUS_CHOICES = [
        ("PENDING", "Pending Review"),
        ("ISSUED", "Issued & Ready"),
        ("REJECTED", "Rejected"),
    ]

    organization = models.ForeignKey("master.Organization", on_delete=models.CASCADE, related_name="document_requests")
    student = models.ForeignKey("master.Student", on_delete=models.CASCADE, related_name="document_requests")
    doc_type = models.CharField(max_length=30, choices=DOC_TYPES, default="BONAFIDE")
    purpose = models.TextField(blank=True, default="")
    exam_series = models.CharField(max_length=150, blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PENDING")
    issue_code = models.CharField(max_length=60, blank=True, default="")
    remarks = models.TextField(blank=True, default="")
    issued_by = models.CharField(max_length=150, blank=True, default="")
    issued_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.student.admission_number} - {self.doc_type} ({self.status})"


class TeacherPayslip(models.Model):
    STATUS_CHOICES = [
        ("PAID", "Paid"),
        ("PROCESSING", "Processing"),
    ]

    organization = models.ForeignKey("master.Organization", on_delete=models.CASCADE, related_name="teacher_payslips")
    teacher = models.ForeignKey("master.Teacher", on_delete=models.CASCADE, related_name="payslips")
    payslip_number = models.CharField(max_length=60)
    month_label = models.CharField(max_length=40)
    pay_date = models.DateField()
    basic_salary = models.FloatField(default=0.0)
    hra_allowance = models.FloatField(default=0.0)
    special_allowance = models.FloatField(default=0.0)
    pf_deduction = models.FloatField(default=0.0)
    tds_deduction = models.FloatField(default=0.0)
    net_pay = models.FloatField(default=0.0)
    payment_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PAID")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-pay_date", "-id"]

    def __str__(self):
        return f"{self.teacher.employee_id} - {self.month_label}"
