from django.db import models


class StudentTimetableSlot(models.Model):
    DAY_CHOICES = [
        ("MON", "Monday"),
        ("TUE", "Tuesday"),
        ("WED", "Wednesday"),
        ("THU", "Thursday"),
        ("FRI", "Friday"),
        ("SAT", "Saturday"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="student_timetable_slots",
    )
    grade_level = models.CharField(max_length=100, default="Grade 10")
    section = models.CharField(max_length=50, default="A")
    day_of_week = models.CharField(max_length=10, choices=DAY_CHOICES, default="MON")
    period_number = models.PositiveIntegerField(default=1)
    start_time = models.CharField(max_length=20, default="08:00 AM")
    end_time = models.CharField(max_length=20, default="08:45 AM")
    subject_name = models.CharField(max_length=120)
    subject_code = models.CharField(max_length=30, blank=True, default="")
    teacher_name = models.CharField(max_length=150, blank=True, default="")
    room_number = models.CharField(max_length=40, blank=True, default="")
    is_break = models.BooleanField(default=False)

    class Meta:
        ordering = ["period_number", "id"]
        verbose_name = "Student Timetable Slot"
        verbose_name_plural = "Student Timetable Slots"

    def __str__(self):
        return f"{self.grade_level}-{self.section} {self.day_of_week} P{self.period_number}: {self.subject_name}"


class HomeworkAssignment(models.Model):
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("CLOSED", "Closed"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="student_homeworks",
    )
    grade_level = models.CharField(max_length=100, default="Grade 10")
    section = models.CharField(max_length=50, default="A")
    subject_name = models.CharField(max_length=120)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    teacher_name = models.CharField(max_length=150, blank=True, default="Faculty")
    assigned_date = models.DateField(auto_now_add=True)
    due_date = models.DateField()
    max_marks = models.PositiveIntegerField(default=20)
    attachment_url = models.URLField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="ACTIVE")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["due_date", "-id"]
        verbose_name = "Homework Assignment"
        verbose_name_plural = "Homework Assignments"

    def __str__(self):
        return f"{self.subject_name}: {self.title}"


class HomeworkSubmission(models.Model):
    STATUS_CHOICES = [
        ("SUBMITTED", "Submitted"),
        ("GRADED", "Graded"),
    ]

    assignment = models.ForeignKey(
        HomeworkAssignment,
        on_delete=models.CASCADE,
        related_name="submissions",
    )
    student = models.ForeignKey(
        "master.Student",
        on_delete=models.CASCADE,
        related_name="homework_submissions",
    )
    submitted_text = models.TextField(blank=True, default="")
    attachment_url = models.CharField(max_length=500, blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="SUBMITTED")
    marks_obtained = models.FloatField(null=True, blank=True)
    teacher_feedback = models.TextField(blank=True, default="")
    submitted_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [("assignment", "student")]
        ordering = ["-submitted_at"]
        verbose_name = "Homework Submission"
        verbose_name_plural = "Homework Submissions"

    def __str__(self):
        return f"{self.student.full_name} -> {self.assignment.title}"


class StudentLeaveRequest(models.Model):
    TYPE_CHOICES = [
        ("SICK", "Sick / Medical Leave"),
        ("CASUAL", "Casual Leave"),
        ("FAMILY", "Family Function"),
        ("COMPETITION", "Sports / Olympiad Leave"),
    ]
    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
        ("CANCELLED", "Cancelled"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="student_leave_requests",
    )
    student = models.ForeignKey(
        "master.Student",
        on_delete=models.CASCADE,
        related_name="leave_requests",
    )
    leave_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default="SICK")
    from_date = models.DateField()
    to_date = models.DateField()
    days_count = models.FloatField(default=1.0)
    reason = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PENDING")
    reviewer_remarks = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-from_date", "-created_at"]
        verbose_name = "Student Leave Request"
        verbose_name_plural = "Student Leave Requests"

    def __str__(self):
        return f"{self.student.full_name} ({self.leave_type}: {self.status})"


class ExamResult(models.Model):
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="student_exam_results",
    )
    student = models.ForeignKey(
        "master.Student",
        on_delete=models.CASCADE,
        related_name="exam_results",
    )
    exam_name = models.CharField(max_length=120, default="Term 1 Examination 2026-27")
    subject_code = models.CharField(max_length=30, default="SUB")
    subject_name = models.CharField(max_length=120)
    exam_date = models.DateField(null=True, blank=True)
    max_marks = models.FloatField(default=100.0)
    marks_obtained = models.FloatField(null=True, blank=True, help_text="Leave blank for upcoming scheduled exam")
    grade = models.CharField(max_length=10, blank=True, default="")
    remarks = models.CharField(max_length=255, blank=True, default="")
    room_number = models.CharField(max_length=40, blank=True, default="")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["exam_date", "subject_name"]
        verbose_name = "Student Exam Result"
        verbose_name_plural = "Student Exam Results"

    def __str__(self):
        return f"{self.student.full_name} - {self.exam_name} - {self.subject_name}"


class StudentFeeInvoice(models.Model):
    STATUS_CHOICES = [
        ("PAID", "Paid"),
        ("PENDING", "Pending"),
        ("OVERDUE", "Overdue"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="student_fee_invoices",
    )
    student = models.ForeignKey(
        "master.Student",
        on_delete=models.CASCADE,
        related_name="fee_invoices",
    )
    invoice_number = models.CharField(max_length=50)
    title = models.CharField(max_length=180)
    fee_category = models.CharField(max_length=60, default="Tuition")
    amount = models.FloatField(default=0.0)
    paid_amount = models.FloatField(default=0.0)
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PENDING")
    payment_mode = models.CharField(max_length=40, blank=True, default="")
    receipt_number = models.CharField(max_length=50, blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["status", "due_date", "-id"]
        verbose_name = "Student Fee Invoice"
        verbose_name_plural = "Student Fee Invoices"

    def __str__(self):
        return f"{self.invoice_number} - {self.student.full_name} ({self.status})"


class CampusNotice(models.Model):
    CATEGORY_CHOICES = [
        ("ACADEMIC", "Academic"),
        ("EXAM", "Examinations"),
        ("EVENT", "Event & Activity"),
        ("HOLIDAY", "Holiday"),
        ("GENERAL", "General"),
    ]
    AUDIENCE_CHOICES = [
        ("ALL", "All Campus"),
        ("STUDENT", "Students & Parents"),
        ("STAFF", "Faculty & Staff"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="campus_notices",
    )
    title = models.CharField(max_length=200)
    content = models.TextField()
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default="GENERAL")
    target_audience = models.CharField(max_length=20, choices=AUDIENCE_CHOICES, default="STUDENT")
    published_by = models.CharField(max_length=150, default="Principal's Office")
    is_pinned = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    published_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_pinned", "-published_at"]
        verbose_name = "Campus Notice"
        verbose_name_plural = "Campus Notices"

    def __str__(self):
        return f"[{self.category}] {self.title}"


class StudentServiceProfile(models.Model):
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="student_service_profiles",
    )
    student = models.OneToOneField(
        "master.Student",
        on_delete=models.CASCADE,
        related_name="service_profile",
    )
    # Transport
    transport_route = models.CharField(max_length=150, blank=True, default="Route R-04 (South City - Main Campus)")
    bus_number = models.CharField(max_length=40, blank=True, default="DL-1PC-4092")
    driver_name = models.CharField(max_length=120, blank=True, default="Rajesh Kumar")
    driver_phone = models.CharField(max_length=30, blank=True, default="+91 98104 22310")
    pickup_stop = models.CharField(max_length=150, blank=True, default="Sector 14 Gate #2")
    pickup_time = models.CharField(max_length=30, blank=True, default="07:20 AM")
    # Hostel
    is_hosteler = models.BooleanField(default=False)
    hostel_name = models.CharField(max_length=120, blank=True, default="Day Scholar (No Hostel Assigned)")
    hostel_room_number = models.CharField(max_length=40, blank=True, default="—")
    warden_name = models.CharField(max_length=120, blank=True, default="—")
    # Library
    library_card_number = models.CharField(max_length=50, blank=True, default="LIB-2026-0142")
    issued_books_json = models.JSONField(default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Student Service Profile"
        verbose_name_plural = "Student Service Profiles"

    def __str__(self):
        return f"Services: {self.student.full_name}"
