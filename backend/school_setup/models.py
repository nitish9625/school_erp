import uuid
from django.db import models


class AcademicSession(models.Model):
    """
    Master record for Academic Sessions / Academic Years (e.g. 2026-27).
    Defines operating periods, active status, and the current active year.
    """
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("UPCOMING", "Upcoming"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="academic_sessions",
        help_text="Tenant institution",
    )
    name = models.CharField(
        max_length=100,
        help_text="Session name (e.g. '2026-27', '2025-26')",
    )
    code = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        help_text="Short identifier (e.g. 'AY-2026-27')",
    )
    start_date = models.DateField(
        blank=True,
        null=True,
        help_text="Start date of academic period",
    )
    end_date = models.DateField(
        blank=True,
        null=True,
        help_text="End date of academic period",
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ACTIVE",
    )
    is_current = models.BooleanField(
        default=False,
        help_text="Designates the current active session in the ERP",
    )
    is_archived = models.BooleanField(
        default=False,
        help_text="Whether this session has been archived",
    )
    description = models.TextField(
        blank=True,
        null=True,
        help_text="Optional remarks or notes",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-start_date", "-id"]
        unique_together = [("organization", "name")]
        verbose_name = "Academic Session"
        verbose_name_plural = "Academic Sessions"

    def __str__(self):
        org_name = self.organization.name if self.organization else "Global"
        current_badge = " [Current]" if self.is_current else ""
        return f"{self.name} ({self.status}){current_badge} - {org_name}"

    def save(self, *args, **kwargs):
        if self.is_current and self.organization_id:
            AcademicSession.objects.filter(
                organization_id=self.organization_id,
                is_current=True,
            ).exclude(pk=self.pk).update(is_current=False)
        super().save(*args, **kwargs)



class Campus(models.Model):
    """School Campuses & Branch locations."""
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="campuses",
    )
    name = models.CharField(max_length=150, help_text="e.g. Main Campus, North Campus")
    code = models.CharField(max_length=50, help_text="e.g. MAIN, CAMPUS-01")
    description = models.TextField(blank=True, null=True, help_text="Campus description or notes")
    display_order = models.PositiveIntegerField(default=1, help_text="Display sorting order")
    is_main = models.BooleanField(default=False)
    address = models.TextField(blank=True, null=True)
    phone = models.CharField(max_length=30, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False, help_text="Whether this campus has been archived")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "-is_main", "name"]
        unique_together = [("organization", "code")]
        verbose_name = "Campus"
        verbose_name_plural = "Campuses"

    def __str__(self):
        return f"{self.name} ({self.code})"


class ClassLevel(models.Model):
    """Academic Class / Grade levels (e.g. Grade 1, Grade 10)."""
    CLASS_GROUP_CHOICES = [
        ("PRE_PRIMARY", "Pre-primary"),
        ("PRIMARY", "Primary"),
        ("MIDDLE", "Middle"),
        ("HIGH_SCHOOL", "High school"),
        ("HIGHER_SECONDARY", "Higher secondary"),
    ]
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="class_levels",
    )
    name = models.CharField(max_length=100, help_text="e.g. Class 1, Grade 5, Kindergarten")
    short_name = models.CharField(max_length=50, blank=True, null=True, help_text="Short identifier (e.g. '1', '10')")
    code = models.CharField(max_length=30, blank=True, null=True)
    class_group = models.CharField(
        max_length=50,
        choices=CLASS_GROUP_CHOICES,
        blank=True,
        null=True,
        help_text="Pre-primary, Primary, Middle, High school, Higher secondary",
    )
    display_order = models.PositiveIntegerField(default=1)
    order_index = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="ACTIVE")
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "order_index", "name"]
        unique_together = [("organization", "name")]
        verbose_name = "Class / Grade"
        verbose_name_plural = "Classes / Grades"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.short_name:
            self.short_name = self.code or self.name.replace("Class", "").replace("Grade", "").strip() or self.name
        if not self.code:
            self.code = self.short_name
        if not self.class_group:
            self.class_group = self.auto_pick_group(self.name)
        if self.display_order and not self.order_index:
            self.order_index = self.display_order
        elif self.order_index and not self.display_order:
            self.display_order = self.order_index
        if self.status == "ARCHIVED":
            self.is_archived = True
            self.is_active = False
        elif self.status == "INACTIVE":
            self.is_active = False
            self.is_archived = False
        else:
            self.is_active = True
            self.is_archived = False
        super().save(*args, **kwargs)



class Section(models.Model):
    """Class Sections / Divisions (e.g. Section A, Section B, Sec - A)."""
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="sections",
    )
    class_level = models.ForeignKey(
        ClassLevel,
        on_delete=models.CASCADE,
        related_name="sections",
        null=True,
        blank=True,
    )
    name = models.CharField(max_length=50, help_text="e.g. Sec - A, Sec - B, Rose")
    display_order = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="ACTIVE")
    capacity = models.PositiveIntegerField(default=40)
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        unique_together = [("organization", "name")]
        verbose_name = "Section"
        verbose_name_plural = "Sections"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if self.status == "ARCHIVED":
            self.is_archived = True
            self.is_active = False
        elif self.status == "INACTIVE":
            self.is_active = False
            self.is_archived = False
        else:
            self.is_active = True
            self.is_archived = False
        super().save(*args, **kwargs)



class Shift(models.Model):
    """Academic Shift / Timing (e.g. Morning, Evening, General, Shift - 1)."""

    SHIFT_TYPE_CHOICES = [
        ("Morning", "Morning"),
        ("Evening", "Evening"),
        ("Custom", "Custom"),
    ]
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="shifts",
    )
    name = models.CharField(max_length=50, help_text="e.g. Shift - 1, Morning, Evening, General")
    code = models.CharField(max_length=30, blank=True, null=True)
    shift_type = models.CharField(
        max_length=20,
        choices=SHIFT_TYPE_CHOICES,
        default="Morning",
        blank=True,
        null=True,
        help_text="Shift type (Morning, Evening, Custom)",
    )
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True)
    late_threshold = models.TimeField(
        null=True,
        blank=True,
        help_text="Time after which arrival is marked as late",
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="ACTIVE")
    display_order = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        unique_together = [("organization", "name")]
        verbose_name = "Shift"
        verbose_name_plural = "Shifts"

    def __str__(self):
        return self.name

    @property
    def start_time_str(self) -> str:
        if not self.start_time:
            return ""
        return self.start_time.strftime("%I:%M %p")

    @property
    def end_time_str(self) -> str:
        if not self.end_time:
            return ""
        return self.end_time.strftime("%I:%M %p")

    @property
    def late_threshold_str(self) -> str:
        if not self.late_threshold:
            return ""
        return self.late_threshold.strftime("%I:%M %p")

    @property
    def hours_display(self) -> str:
        if self.start_time and self.end_time:
            return f"{self.start_time.strftime('%I:%M %p')} - {self.end_time.strftime('%I:%M %p')}"
        return "—"

    def save(self, *args, **kwargs):
        if self.status == "ARCHIVED":
            self.is_archived = True
            self.is_active = False
        elif self.status == "INACTIVE":
            self.is_active = False
            self.is_archived = False
        else:
            self.is_active = True
            self.is_archived = False
        super().save(*args, **kwargs)



class ClassSectionMapping(models.Model):
    """Mapping of Class to Section per organization, campus, academic session, and shift."""
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="class_section_mappings",
    )
    campus = models.ForeignKey(
        Campus,
        on_delete=models.CASCADE,
        related_name="class_section_mappings",
        null=True,
        blank=True,
    )
    academic_session = models.ForeignKey(
        AcademicSession,
        on_delete=models.CASCADE,
        related_name="class_section_mappings",
        null=True,
        blank=True,
    )
    shift = models.ForeignKey(
        Shift,
        on_delete=models.CASCADE,
        related_name="class_section_mappings",
        null=True,
        blank=True,
    )
    class_level = models.ForeignKey(
        ClassLevel,
        on_delete=models.CASCADE,
        related_name="class_section_mappings",
    )
    section = models.ForeignKey(
        Section,
        on_delete=models.CASCADE,
        related_name="class_section_mappings",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["class_level__display_order", "section__display_order"]
        unique_together = [("organization", "campus", "academic_session", "shift", "class_level", "section")]
        verbose_name = "Class-Section Mapping"
        verbose_name_plural = "Class-Section Mappings"

    def __str__(self):
        return f"{self.class_level.name} - {self.section.name}"


class NumberSeries(models.Model):
    """
    Universal Number Series for automatic identifier generation (admissions,
    student IDs, employee codes, receipts, invoices, transport passes, etc.).
    Strictly isolated per tenant organization.
    """
    RESET_RULE_CHOICES = [
        ("NEVER", "Never"),
        ("EVERY_SESSION", "Every Session"),
        ("EVERY_YEAR", "Every Year"),
        ("EVERY_MONTH", "Every Month"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="number_series",
        help_text="Tenant organization",
    )
    name = models.CharField(max_length=100, help_text="e.g. Transport, Library, Admission")
    code = models.CharField(max_length=100, help_text="e.g. transport.pass, library.book, student.admission")
    prefix = models.CharField(max_length=30, blank=True, default="", help_text="e.g. TRN, LIB-, ADM")
    suffix = models.CharField(max_length=30, blank=True, default="", help_text="e.g. /26")
    padding_digits = models.PositiveIntegerField(default=5, help_text="Number of digits e.g. 5 gives 00001")
    reset_rule = models.CharField(max_length=30, choices=RESET_RULE_CHOICES, default="NEVER")
    campus_code_preview = models.CharField(max_length=30, blank=True, default="MAIN")
    session_preview = models.CharField(max_length=30, blank=True, default="2026-27")
    include_campus = models.BooleanField(default=False)
    include_session = models.BooleanField(default=False)
    include_financial_year = models.BooleanField(default=False)
    current_sequence = models.PositiveIntegerField(default=0, help_text="Last allocated sequence number")
    is_archived = models.BooleanField(default=False)
    display_order = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        unique_together = [("organization", "code")]
        verbose_name = "Number Series"
        verbose_name_plural = "Number Series"

    def __str__(self):
        return f"{self.name} ({self.code})"

    def generate_preview(self) -> str:
        """Dynamically computes the preview number based on configured rules."""
        parts = []
        if self.prefix:
            parts.append(self.prefix)
        if self.include_campus and self.campus_code_preview:
            parts.append(self.campus_code_preview)
        if self.include_session and self.session_preview:
            parts.append(self.session_preview)
        if self.include_financial_year:
            parts.append("2026")

        seq_num = self.current_sequence + 1
        seq_str = str(seq_num).zfill(self.padding_digits or 5)
        parts.append(seq_str)

        res = "-".join(parts)
        if self.suffix:
            res = f"{res}{self.suffix}"
        return res


class WorkingDaysConfig(models.Model):
    """
    Working days configuration per academic session and organization,
    including Saturday rules, weekly schedule toggles, and half-day timings.
    """
    SATURDAY_RULE_CHOICES = [
        ("HALF_DAY", "Half Day"),
        ("FULL_DAY", "Full Day"),
        ("OFF", "Off"),
        ("ALTERNATE_OFF", "Alternate Saturdays Off"),
        ("CUSTOM", "Custom"),
    ]
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="working_day_configs",
        help_text="Tenant institution",
    )
    academic_session = models.ForeignKey(
        AcademicSession,
        on_delete=models.CASCADE,
        related_name="working_day_configs",
        help_text="Academic session this schedule applies to",
    )
    saturday_rule = models.CharField(
        max_length=30,
        choices=SATURDAY_RULE_CHOICES,
        default="HALF_DAY",
        help_text="Rule governing Saturdays (Half Day, Full Day, Off)",
    )

    monday_working = models.BooleanField(default=True)
    monday_half_day = models.BooleanField(default=False)
    monday_half_day_time = models.CharField(max_length=20, blank=True, null=True)

    tuesday_working = models.BooleanField(default=True)
    tuesday_half_day = models.BooleanField(default=False)
    tuesday_half_day_time = models.CharField(max_length=20, blank=True, null=True)

    wednesday_working = models.BooleanField(default=True)
    wednesday_half_day = models.BooleanField(default=False)
    wednesday_half_day_time = models.CharField(max_length=20, blank=True, null=True)

    thursday_working = models.BooleanField(default=True)
    thursday_half_day = models.BooleanField(default=False)
    thursday_half_day_time = models.CharField(max_length=20, blank=True, null=True)

    friday_working = models.BooleanField(default=True)
    friday_half_day = models.BooleanField(default=False)
    friday_half_day_time = models.CharField(max_length=20, blank=True, null=True)

    saturday_working = models.BooleanField(default=True)
    saturday_half_day = models.BooleanField(default=True)
    saturday_half_day_time = models.CharField(max_length=20, default="12:30 PM", blank=True, null=True)

    sunday_working = models.BooleanField(default=False)
    sunday_half_day = models.BooleanField(default=False)
    sunday_half_day_time = models.CharField(max_length=20, blank=True, null=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ACTIVE",
    )
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-academic_session__start_date", "-id"]
        unique_together = [("organization", "academic_session")]
        verbose_name = "Working Days Configuration"
        verbose_name_plural = "Working Days Configurations"

    def __str__(self):
        return f"{self.academic_session.name} ({self.get_saturday_rule_display()}) - {self.organization.name}"

    @property
    def working_days_summary(self) -> str:
        days = []
        for label, is_work, is_half in [
            ("Mon", self.monday_working, self.monday_half_day),
            ("Tue", self.tuesday_working, self.tuesday_half_day),
            ("Wed", self.wednesday_working, self.wednesday_half_day),
            ("Thu", self.thursday_working, self.thursday_half_day),
            ("Fri", self.friday_working, self.friday_half_day),
            ("Sat", self.saturday_working, self.saturday_half_day),
            ("Sun", self.sunday_working, self.sunday_half_day),
        ]:
            if is_work:
                if is_half:
                    days.append(f"{label} (Half)")
                else:
                    days.append(label)
        return ", ".join(days) if days else "No working days configured"

    @property
    def total_working_days_count(self) -> float:
        count = 0.0
        for is_work, is_half in [
            (self.monday_working, self.monday_half_day),
            (self.tuesday_working, self.tuesday_half_day),
            (self.wednesday_working, self.wednesday_half_day),
            (self.thursday_working, self.thursday_half_day),
            (self.friday_working, self.friday_half_day),
            (self.saturday_working, self.saturday_half_day),
            (self.sunday_working, self.sunday_half_day),
        ]:
            if is_work:
                count += 0.5 if is_half else 1.0
        return count


class Holiday(models.Model):
    """
    Holiday calendar event for schools, campuses, and academic sessions.
    Supports national, state, and school holidays with recurring and optional flags.
    """
    SCOPE_CHOICES = [
        ("SCHOOL", "School"),
        ("NATIONAL", "National"),
        ("STATE", "State"),
        ("REGIONAL", "Regional"),
        ("CAMPUS", "Campus"),
    ]
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="holidays",
        help_text="Tenant institution",
    )
    academic_session = models.ForeignKey(
        AcademicSession,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="holidays",
        help_text="Academic session this holiday belongs to (optional)",
    )
    campus = models.ForeignKey(
        Campus,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="holidays",
        help_text="Campus this holiday applies to (optional)",
    )
    name = models.CharField(
        max_length=150,
        help_text="Holiday name (e.g. 'Republic Day', 'Annual Sports Day')",
    )
    date = models.DateField(
        help_text="Date of holiday",
    )
    scope = models.CharField(
        max_length=20,
        choices=SCOPE_CHOICES,
        default="SCHOOL",
        help_text="Holiday scope: School, National, State, Regional, Campus",
    )
    is_recurring = models.BooleanField(
        default=False,
        help_text="Whether this holiday recurs annually",
    )
    is_optional = models.BooleanField(
        default=False,
        help_text="Whether this is a restricted / optional holiday",
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ACTIVE",
    )
    is_archived = models.BooleanField(
        default=False,
        help_text="Soft-delete / archived state",
    )
    description = models.TextField(
        blank=True,
        null=True,
        help_text="Optional remarks or notes about the holiday",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date", "name"]
        verbose_name = "Holiday"
        verbose_name_plural = "Holidays"
        unique_together = [("organization", "name", "date")]

    def __str__(self):
        date_str = self.date.strftime("%d/%m/%Y") if self.date else ""
        return f"{self.name} ({date_str}) - {self.organization.name}"

    @property
    def day_of_week(self) -> str:
        return self.date.strftime("%A") if self.date else ""


class CalendarEvent(models.Model):
    """
    Academic Calendar Event model for planning and managing school events,
    activities, exams, PTMs, meetings, holidays, and important dates.
    """
    EVENT_TYPE_CHOICES = [
        ("EVENT", "Event"),
        ("HOLIDAY", "Holiday"),
        ("ACTIVITY", "Activity"),
        ("EXAM", "Exam"),
        ("PTM", "PTM"),
        ("MEETING", "Meeting"),
        ("SPORTS", "Sports"),
        ("CULTURAL", "Cultural"),
        ("WORKSHOP", "Workshop"),
        ("OTHER", "Other"),
    ]

    AUDIENCE_CHOICES = [
        ("ALL_SCHOOL", "All school"),
        ("SPECIFIC_CLASSES", "Specific classes"),
        ("STAFF_ONLY", "Staff only"),
        ("PARENTS_ONLY", "Parents only"),
        ("STUDENTS_ONLY", "Students only"),
    ]

    STATUS_CHOICES = [
        ("DRAFT", "Draft"),
        ("PUBLISHED", "Published"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="calendar_events",
        help_text="Tenant institution",
    )
    academic_session = models.ForeignKey(
        AcademicSession,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="calendar_events",
        help_text="Academic session this event belongs to",
    )
    campus = models.ForeignKey(
        Campus,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="calendar_events",
        help_text="Campus this event applies to (optional)",
    )
    title = models.CharField(
        max_length=200,
        help_text="Event title or name",
    )
    description = models.TextField(
        blank=True,
        null=True,
        help_text="Detailed description of the event",
    )
    event_type = models.CharField(
        max_length=50,
        choices=EVENT_TYPE_CHOICES,
        default="EVENT",
        help_text="Type of event: Event, Holiday, Activity, Exam, PTM, Meeting, etc.",
    )
    start_date = models.DateField(
        help_text="Start date of the event",
    )
    end_date = models.DateField(
        help_text="End date of the event",
    )
    is_all_day = models.BooleanField(
        default=True,
        help_text="Leave times empty (all-day)",
    )
    start_time = models.TimeField(
        blank=True,
        null=True,
        help_text="Start time if not all-day",
    )
    end_time = models.TimeField(
        blank=True,
        null=True,
        help_text="End time if not all-day",
    )
    audience = models.CharField(
        max_length=50,
        choices=AUDIENCE_CHOICES,
        default="ALL_SCHOOL",
        help_text="Target audience: All school, Specific classes, Staff only, etc.",
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="DRAFT",
        help_text="Status: Draft or Published",
    )
    class_level = models.ForeignKey(
        ClassLevel,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="calendar_events",
        help_text="Target class if audience is specific classes",
    )
    section = models.ForeignKey(
        Section,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="calendar_events",
        help_text="Target section if audience is specific classes",
    )
    location = models.CharField(
        max_length=200,
        blank=True,
        null=True,
        help_text="Event venue or location (e.g. Auditorium, Ground, Room 101)",
    )
    is_archived = models.BooleanField(
        default=False,
        help_text="Soft-delete / archived state",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["start_date", "start_time", "title"]
        verbose_name = "Academic Calendar Event"
        verbose_name_plural = "Academic Calendar Events"

    def __str__(self):
        start_str = self.start_date.strftime("%d/%m/%Y") if self.start_date else ""
        return f"{self.title} ({self.get_event_type_display()}, {start_str})"

    @property
    def formatted_start_date(self) -> str:
        return self.start_date.strftime("%d/%m/%Y") if self.start_date else ""

    @property
    def formatted_end_date(self) -> str:
        return self.end_date.strftime("%d/%m/%Y") if self.end_date else ""

    @property
    def start_time_str(self) -> str:
        return self.start_time.strftime("%I:%M %p") if self.start_time else ""

    @property
    def end_time_str(self) -> str:
        return self.end_time.strftime("%I:%M %p") if self.end_time else ""

    @property
    def day_of_week(self) -> str:
        return self.start_date.strftime("%A") if self.start_date else ""


class Room(models.Model):
    """Institutional Room Master."""

    ROOM_TYPE_CHOICES = [
        ("Classroom", "Classroom"),
        ("Laboratory", "Laboratory"),
        ("Auditorium", "Auditorium"),
        ("Library", "Library"),
        ("Staff Room", "Staff Room"),
        ("Sports Facility", "Sports Facility"),
        ("Conference Hall", "Conference Hall"),
        ("Other", "Other"),
    ]
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="rooms",
    )
    campus = models.ForeignKey(
        Campus,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="rooms",
    )
    number = models.CharField(max_length=50, help_text="Room number/identifier (e.g. 101, LAB-A)")
    name = models.CharField(max_length=120, help_text="Descriptive room name (e.g. Physics Lab)")
    room_type = models.CharField(
        max_length=50,
        choices=ROOM_TYPE_CHOICES,
        default="Classroom",
        help_text="Classroom, Laboratory, Auditorium, etc.",
    )
    capacity = models.PositiveIntegerField(default=40, help_text="Seating or student capacity")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="ACTIVE")
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["number", "name"]
        unique_together = [("organization", "number")]
        verbose_name = "Room"
        verbose_name_plural = "Rooms"

    def __str__(self):
        return f"{self.number} - {self.name}"

    def save(self, *args, **kwargs):
        if self.status == "ARCHIVED":
            self.is_archived = True
            self.is_active = False
        elif self.status == "INACTIVE":
            self.is_active = False
            self.is_archived = False
        else:
            self.is_active = True
            self.is_archived = False
        super().save(*args, **kwargs)



class House(models.Model):
    """Institutional House System for student grouping & competitions."""

    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="houses",
    )
    name = models.CharField(max_length=100, help_text="House name (e.g. Blue Sky House)")
    color = models.CharField(max_length=20, default="#2563eb", help_text="Hex color code (e.g. #2563eb)")
    mentor = models.CharField(max_length=150, blank=True, null=True, help_text="Assigned faculty mentor")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="ACTIVE")
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("organization", "name")]
        verbose_name = "House"
        verbose_name_plural = "Houses"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if self.status == "ARCHIVED":
            self.is_archived = True
            self.is_active = False
        elif self.status == "INACTIVE":
            self.is_active = False
            self.is_archived = False
        else:
            self.is_active = True
            self.is_archived = False
        super().save(*args, **kwargs)



class SubjectCategory(models.Model):
    """Category classification for academic subjects (Core, Elective, Co-curricular, Language)."""

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="subject_categories",
    )
    name = models.CharField(max_length=100, help_text="e.g. Core, Elective, Co-curricular, Language")
    code = models.CharField(max_length=50, help_text="e.g. core, elective, co_curricular, language")
    description = models.TextField(blank=True, null=True)
    display_order = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        unique_together = [("organization", "code")]
        verbose_name = "Subject Category"
        verbose_name_plural = "Subject Categories"

    def __str__(self):
        return self.name


class Subject(models.Model):
    """Curriculum Subject Master (Code, Name, Short Name, Category, Status, Description)."""

    CATEGORY_CHOICES = [
        ("Core", "Core"),
        ("Elective", "Elective"),
        ("Co-curricular", "Co-curricular"),
        ("Language", "Language"),
    ]
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("INACTIVE", "Inactive"),
        ("ARCHIVED", "Archived"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="subjects",
    )
    code = models.CharField(max_length=30, help_text="Subject Code (e.g. Eng, MATH, SCI)")
    name = models.CharField(max_length=120, help_text="Full Subject Name (e.g. Mathematics)")
    short_name = models.CharField(max_length=50, blank=True, null=True, help_text="Short Name (e.g. Math)")
    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES,
        default="Core",
        help_text="Core, Elective, Co-curricular, Language",
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="ACTIVE")
    description = models.TextField(blank=True, null=True, help_text="Optional curriculum description")
    display_order = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "code", "name"]
        unique_together = [("organization", "code")]
        verbose_name = "Subject"
        verbose_name_plural = "Subjects"

    def __str__(self):
        return f"{self.code} - {self.name}"

    def save(self, *args, **kwargs):
        if self.status == "ARCHIVED":
            self.is_archived = True
            self.is_active = False
        elif self.status == "INACTIVE":
            self.is_active = False
            self.is_archived = False
        else:
            self.is_active = True
            self.is_archived = False
        super().save(*args, **kwargs)
class SubjectMapping(models.Model):
    """
    Maps curriculum subjects to academic session, campus, shift, class, section, and assigned teacher.
    """
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="subject_mappings",
    )
    academic_session = models.ForeignKey(
        "school_setup.AcademicSession",
        on_delete=models.CASCADE,
        related_name="subject_mappings",
    )
    campus = models.ForeignKey(
        "school_setup.Campus",
        on_delete=models.CASCADE,
        related_name="subject_mappings",
    )
    shift = models.ForeignKey(
        "school_setup.Shift",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="subject_mappings",
    )
    class_level = models.ForeignKey(
        "school_setup.ClassLevel",
        on_delete=models.CASCADE,
        related_name="subject_mappings",
    )
    section = models.ForeignKey(
        "school_setup.Section",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="subject_mappings",
        help_text="Leave empty for class-wide catalogue",
    )
    subject = models.ForeignKey(
        "school_setup.Subject",
        on_delete=models.CASCADE,
        related_name="mappings",
    )
    teacher = models.ForeignKey(
        "master.Teacher",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_subject_mappings",
    )
    weekly_periods = models.PositiveIntegerField(default=4)
    category = models.CharField(max_length=50, default="Core")
    include_in_exam = models.BooleanField(default=True)
    assessment_type = models.CharField(max_length=50, default="Theory")
    is_extra = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["class_level__display_order", "subject__display_order", "created_at"]
        verbose_name = "Subject Mapping"
        verbose_name_plural = "Subject Mappings"

    def __str__(self):
        sec = f" - {self.section.name}" if self.section else " (Class-wide)"
        return f"{self.class_level.name}{sec}: {self.subject.name}"


class CurriculumTemplate(models.Model):
    """
    Curriculum structure blueprint (e.g. CBSE Nursery, ICSE Primary) with predefined subject allocations.
    """
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="curriculum_templates",
    )
    code = models.CharField(max_length=50, help_text="Template code e.g. cbse-nursery")
    name = models.CharField(max_length=120, help_text="Template name e.g. CBSE Nursery")
    board = models.CharField(max_length=60, default="CBSE")
    class_name = models.CharField(max_length=60, default="Any class")
    class_level = models.ForeignKey(
        "school_setup.ClassLevel",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="curriculum_templates",
    )
    version = models.CharField(max_length=20, default="v1.0")
    description = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, default="ACTIVE")
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name", "code"]
        unique_together = [("organization", "code")]
        verbose_name = "Curriculum Template"
        verbose_name_plural = "Curriculum Templates"

    def __str__(self):
        return f"{self.name} ({self.code})"

    @property
    def subjects_count(self) -> int:
        return self.template_subjects.count()


class CurriculumTemplateSubject(models.Model):
    """
    Subject row within a Curriculum Template.
    """
    template = models.ForeignKey(
        CurriculumTemplate,
        on_delete=models.CASCADE,
        related_name="template_subjects",
    )
    subject = models.ForeignKey(
        "school_setup.Subject",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="template_usages",
    )
    subject_code = models.CharField(max_length=50, default="")
    subject_name = models.CharField(max_length=120, default="")
    teacher_rule = models.CharField(max_length=100, default="Auto on apply")
    weekly_periods = models.PositiveIntegerField(default=4)
    category = models.CharField(max_length=50, default="Core")
    include_in_exam = models.BooleanField(default=True)
    assessment_type = models.CharField(max_length=50, default="Theory")
    order = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "created_at"]
        verbose_name = "Curriculum Template Subject"
        verbose_name_plural = "Curriculum Template Subjects"

    def __str__(self):
        return f"{self.template.name} - {self.subject_name}"


class AcademicStream(models.Model):
    """
    Academic Streams for secondary and higher secondary (Science, Commerce, Arts/Humanities, etc.).
    """
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="academic_streams",
    )
    code = models.CharField(max_length=30)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, default="")
    display_order = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        unique_together = [("organization", "code")]
        verbose_name = "Academic Stream"
        verbose_name_plural = "Academic Streams"

    def __str__(self):
        return f"{self.name} ({self.code})"


class PromotionLog(models.Model):
    """
    Audit log of Academic Promotion runs.
    """
    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="promotion_logs",
    )
    from_session = models.ForeignKey(
        "school_setup.AcademicSession",
        on_delete=models.CASCADE,
        related_name="promotions_from",
    )
    to_session = models.ForeignKey(
        "school_setup.AcademicSession",
        on_delete=models.CASCADE,
        related_name="promotions_to",
    )
    source_class = models.CharField(max_length=100, default="All classes")
    target_class = models.CharField(max_length=100, default="All classes")
    options_json = models.JSONField(default=dict)
    status = models.CharField(max_length=30, default="SUCCESS")
    summary = models.TextField(blank=True, default="")
    records_promoted = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Promotion Log"
        verbose_name_plural = "Promotion Logs"

    def __str__(self):
        return f"{self.from_session.name} -> {self.to_session.name}: {self.status}"


class StaffAttendance(models.Model):
    """
    Daily attendance record for teachers and administrative staff.
    """
    STATUS_CHOICES = [
        ("PRESENT", "Present"),
        ("ABSENT", "Absent"),
        ("HALF_DAY", "Half Day"),
        ("ON_LEAVE", "On Leave"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="staff_attendance_records",
    )
    teacher = models.ForeignKey(
        "master.Teacher",
        on_delete=models.CASCADE,
        related_name="attendance_records",
    )
    date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PRESENT")
    in_time = models.TimeField(null=True, blank=True)
    out_time = models.TimeField(null=True, blank=True)
    shift = models.ForeignKey(
        "school_setup.Shift",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="staff_attendance",
    )
    remarks = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "teacher__first_name"]
        unique_together = [("organization", "teacher", "date")]
        verbose_name = "Staff Attendance"
        verbose_name_plural = "Staff Attendance Records"

    def __str__(self):
        return f"{self.date} - {self.teacher.first_name} {self.teacher.last_name}: {self.status}"


class StudentAttendance(models.Model):
    """
    Daily attendance record for students per class and section.
    """
    STATUS_CHOICES = [
        ("PRESENT", "Present"),
        ("ABSENT", "Absent"),
        ("HALF_DAY", "Half Day"),
        ("LEAVE", "Leave"),
    ]

    organization = models.ForeignKey(
        "master.Organization",
        on_delete=models.CASCADE,
        related_name="student_attendance_records",
    )
    student = models.ForeignKey(
        "master.Student",
        on_delete=models.CASCADE,
        related_name="attendance_records",
    )
    class_level = models.ForeignKey(
        "school_setup.ClassLevel",
        on_delete=models.CASCADE,
        related_name="student_attendance",
    )
    section = models.ForeignKey(
        "school_setup.Section",
        on_delete=models.CASCADE,
        related_name="student_attendance",
    )
    date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PRESENT")
    remarks = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "student__first_name"]
        unique_together = [("organization", "student", "date")]
        verbose_name = "Student Attendance"
        verbose_name_plural = "Student Attendance Records"

    def __str__(self):
        return f"{self.date} - {self.student.first_name} ({self.class_level.name}): {self.status}"


class LeaveRequest(models.Model):
    """
    Leave requests and applications for faculty & staff.
    """
    TYPE_CHOICES = [
        ("CASUAL", "Casual Leave"),
        ("SICK", "Sick Leave"),
        ("EARNED", "Earned Leave"),
        ("MATERNITY", "Maternity / Paternity"),
        ("COMPENSATORY", "Compensatory Leave"),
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
        related_name="leave_requests",
    )
    teacher = models.ForeignKey(
        "master.Teacher",
        on_delete=models.CASCADE,
        related_name="leave_requests",
    )
    leave_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default="CASUAL")
    from_date = models.DateField()
    to_date = models.DateField()
    days_count = models.FloatField(default=1.0)
    reason = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PENDING")
    rejection_reason = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-from_date", "-created_at"]
        verbose_name = "Leave Request"
        verbose_name_plural = "Leave Requests"

    def __str__(self):
        return f"{self.teacher.first_name} - {self.leave_type} ({self.from_date} to {self.to_date}): {self.status}"
