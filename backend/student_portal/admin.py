from django.contrib import admin
from unfold.admin import ModelAdmin
from unfold.decorators import display

from .models import (
    StudentTimetableSlot,
    HomeworkAssignment,
    HomeworkSubmission,
    StudentLeaveRequest,
    ExamResult,
    StudentFeeInvoice,
    CampusNotice,
    StudentServiceProfile,
)


@admin.register(StudentTimetableSlot)
class StudentTimetableSlotAdmin(ModelAdmin):
    list_display = ("grade_level", "section", "day_of_week", "period_number", "start_time", "end_time", "subject_name", "teacher_name", "room_number", "organization")
    list_filter = ("organization", "grade_level", "section", "day_of_week", "is_break")
    search_fields = ("subject_name", "teacher_name", "room_number")


@admin.register(HomeworkAssignment)
class HomeworkAssignmentAdmin(ModelAdmin):
    list_display = ("title", "subject_name", "grade_level", "section", "teacher_name", "due_date", "max_marks", "status", "organization")
    list_filter = ("organization", "grade_level", "section", "status", "subject_name")
    search_fields = ("title", "subject_name", "description", "teacher_name")


@admin.register(HomeworkSubmission)
class HomeworkSubmissionAdmin(ModelAdmin):
    list_display = ("assignment", "student", "status_badge", "marks_obtained", "submitted_at")
    list_filter = ("status", "assignment__subject_name")
    search_fields = ("student__first_name", "student__last_name", "assignment__title")

    @display(description="Status", label={"SUBMITTED": "info", "GRADED": "success"})
    def status_badge(self, obj):
        return obj.status


@admin.register(StudentLeaveRequest)
class StudentLeaveRequestAdmin(ModelAdmin):
    list_display = ("student", "leave_type", "from_date", "to_date", "days_count", "status_badge", "organization")
    list_filter = ("status", "leave_type", "organization")
    search_fields = ("student__first_name", "student__last_name", "reason")

    @display(description="Status", label={"PENDING": "warning", "APPROVED": "success", "REJECTED": "danger", "CANCELLED": "secondary"})
    def status_badge(self, obj):
        return obj.status


@admin.register(ExamResult)
class ExamResultAdmin(ModelAdmin):
    list_display = ("student", "exam_name", "subject_name", "marks_obtained", "max_marks", "grade", "exam_date", "is_published", "organization")
    list_filter = ("exam_name", "grade", "is_published", "organization")
    search_fields = ("student__first_name", "student__last_name", "subject_name", "exam_name")


@admin.register(StudentFeeInvoice)
class StudentFeeInvoiceAdmin(ModelAdmin):
    list_display = ("invoice_number", "student", "title", "amount", "paid_amount", "due_date", "status_badge", "receipt_number", "organization")
    list_filter = ("status", "fee_category", "organization")
    search_fields = ("invoice_number", "receipt_number", "student__first_name", "student__last_name", "title")

    @display(description="Status", label={"PAID": "success", "PENDING": "warning", "OVERDUE": "danger"})
    def status_badge(self, obj):
        return obj.status


@admin.register(CampusNotice)
class CampusNoticeAdmin(ModelAdmin):
    list_display = ("title", "category", "target_audience", "published_by", "is_pinned", "is_active", "published_at", "organization")
    list_filter = ("category", "target_audience", "is_pinned", "is_active", "organization")
    search_fields = ("title", "content", "published_by")


@admin.register(StudentServiceProfile)
class StudentServiceProfileAdmin(ModelAdmin):
    list_display = ("student", "transport_route", "bus_number", "library_card_number", "is_hosteler", "organization")
    list_filter = ("is_hosteler", "organization")
    search_fields = ("student__first_name", "student__last_name", "transport_route", "library_card_number")
