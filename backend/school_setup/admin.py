from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline
from unfold.decorators import display

from .models import (
    AcademicSession, Campus, ClassLevel, Section, Shift, ClassSectionMapping, NumberSeries, WorkingDaysConfig, Holiday, CalendarEvent,
    Room, House, SubjectCategory, Subject,
    SubjectMapping, CurriculumTemplate, CurriculumTemplateSubject, AcademicStream, PromotionLog,
    StaffAttendance, StudentAttendance, LeaveRequest
)


@admin.register(AcademicSession)
class AcademicSessionAdmin(ModelAdmin):
    list_display = (
        "name",
        "code",
        "organization",
        "start_date",
        "end_date",
        "status_badge",
        "is_current",
        "is_archived",
        "created_at",
    )
    list_filter = (
        "status",
        "is_current",
        "is_archived",
        "organization",
    )
    search_fields = ("name", "code", "organization__name")
    list_editable = ("is_current",)
    ordering = ("-start_date", "-id")

    @display(
        description="Status",
        label={
            "ACTIVE": "success",
            "INACTIVE": "danger",
            "UPCOMING": "warning",
            "ARCHIVED": "info",
        },
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(Campus)
class CampusAdmin(ModelAdmin):
    list_display = (
        "code",
        "name",
        "organization",
        "display_order",
        "is_main",
        "is_active_badge",
        "is_archived",
        "created_at",
    )
    list_filter = ("is_main", "is_active", "is_archived", "organization")
    search_fields = ("name", "code", "description", "phone", "email", "organization__name")
    list_editable = ("display_order", "is_main")
    ordering = ("display_order", "-is_main", "name")

    @display(
        description="Status",
        label={
            True: "success",
            False: "danger",
        },
    )
    def is_active_badge(self, obj):
        return "Active" if obj.is_active else "Inactive"


@admin.register(ClassLevel)
class ClassLevelAdmin(ModelAdmin):
    list_display = (
        "name",
        "class_group",
        "short_name",
        "display_order",
        "organization",
        "sections_count",
        "status_badge",
        "is_archived",
        "created_at",
    )
    list_filter = ("class_group", "status", "is_active", "is_archived", "organization")
    search_fields = ("name", "short_name", "code", "organization__name")
    list_editable = ("display_order",)
    ordering = ("display_order", "order_index", "name")

    @display(
        description="Status",
        label={
            "ACTIVE": "success",
            "INACTIVE": "danger",
            "ARCHIVED": "info",
        },
    )
    def status_badge(self, obj):
        return obj.status

    def sections_count(self, obj):
        return obj.sections.count()
    sections_count.short_description = "Sections"


@admin.register(Section)
class SectionAdmin(ModelAdmin):
    list_display = (
        "name",
        "display_order",
        "status_badge",
        "organization",
        "capacity",
        "is_archived",
        "created_at",
    )
    list_filter = ("status", "is_active", "is_archived", "organization")
    search_fields = ("name", "organization__name")
    list_editable = ("display_order",)
    ordering = ("display_order", "name")

    @display(
        description="Status",
        label={
            "ACTIVE": "success",
            "INACTIVE": "danger",
            "ARCHIVED": "info",
        },
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(Shift)
class ShiftAdmin(ModelAdmin):
    list_display = (
        "name",
        "shift_type",
        "hours_display_col",
        "late_threshold_col",
        "status_badge",
        "organization",
        "display_order",
        "is_active",
        "is_archived",
        "created_at",
    )
    list_filter = ("shift_type", "status", "is_active", "is_archived", "organization")
    search_fields = ("name", "code", "organization__name")
    list_editable = ("display_order", "is_active")
    ordering = ("display_order", "name")

    @display(description="Hours")
    def hours_display_col(self, obj):
        return obj.hours_display

    @display(description="Late Threshold")
    def late_threshold_col(self, obj):
        return obj.late_threshold_str or "—"

    @display(
        description="Status",
        label={
            "ACTIVE": "success",
            "INACTIVE": "warning",
            "ARCHIVED": "danger",
        },
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(ClassSectionMapping)
class ClassSectionMappingAdmin(ModelAdmin):
    list_display = (
        "class_level",
        "section",
        "organization",
        "campus",
        "academic_session",
        "shift",
        "is_active",
        "created_at",
    )
    list_filter = (
        "is_active",
        "organization",
        "campus",
        "academic_session",
        "shift",
        "class_level",
    )
    search_fields = (
        "class_level__name",
        "section__name",
        "organization__name",
        "campus__name",
    )
    ordering = ("class_level__display_order", "section__display_order")


@admin.register(NumberSeries)
class NumberSeriesAdmin(ModelAdmin):
    list_display = (
        "name",
        "code",
        "prefix",
        "current_sequence",
        "reset_rule",
        "organization",
        "is_archived",
        "display_order",
    )
    list_filter = ("reset_rule", "is_archived", "organization")
    search_fields = ("name", "code", "prefix", "organization__name")
    list_editable = ("display_order",)
    ordering = ("display_order", "name")


@admin.register(WorkingDaysConfig)
class WorkingDaysConfigAdmin(ModelAdmin):
    list_display = (
        "academic_session",
        "saturday_rule",
        "working_days_summary",
        "status",
        "is_archived",
        "organization",
        "created_at",
    )
    list_filter = ("saturday_rule", "status", "is_archived", "organization", "academic_session")
    search_fields = ("academic_session__name", "organization__name")
    ordering = ("-academic_session__start_date", "-id")


@admin.register(Holiday)
class HolidayAdmin(ModelAdmin):
    list_display = (
        "name",
        "date",
        "day_of_week",
        "scope_badge",
        "is_recurring",
        "is_optional",
        "status_badge",
        "is_archived",
        "organization",
    )
    list_filter = (
        "scope",
        "status",
        "is_recurring",
        "is_optional",
        "is_archived",
        "organization",
        "academic_session",
    )
    search_fields = ("name", "description", "organization__name")
    ordering = ("date", "name")

    @display(
        description="Scope",
        label={
            "SCHOOL": "info",
            "NATIONAL": "success",
            "STATE": "warning",
            "REGIONAL": "purple",
            "CAMPUS": "danger",
        },
    )
    def scope_badge(self, obj):
        return obj.scope

    @display(
        description="Status",
        label={
            "ACTIVE": "success",
            "INACTIVE": "danger",
            "ARCHIVED": "info",
        },
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(CalendarEvent)
class CalendarEventAdmin(ModelAdmin):
    list_display = (
        "title",
        "event_type_badge",
        "start_date",
        "end_date",
        "is_all_day",
        "audience",
        "status_badge",
        "organization",
        "is_archived",
        "created_at",
    )
    list_filter = (
        "event_type",
        "audience",
        "status",
        "is_all_day",
        "is_archived",
        "organization",
        "academic_session",
        "campus",
    )
    search_fields = ("title", "description", "location", "organization__name")
    ordering = ("-start_date", "-id")

    @display(
        description="Event Type",
        label={
            "EVENT": "info",
            "HOLIDAY": "success",
            "ACTIVITY": "purple",
            "EXAM": "warning",
            "PTM": "info",
            "MEETING": "secondary",
            "SPORTS": "success",
            "CULTURAL": "purple",
            "WORKSHOP": "warning",
            "OTHER": "secondary",
        },
    )
    def event_type_badge(self, obj):
        return obj.get_event_type_display()

    @display(
        description="Status",
        label={
            "PUBLISHED": "success",
            "DRAFT": "warning",
            "ARCHIVED": "info",
        },
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(Room)
class RoomAdmin(ModelAdmin):
    list_display = ("number", "name", "room_type", "capacity", "status_badge", "campus", "organization")
    list_filter = ("room_type", "status", "is_active", "is_archived", "organization", "campus")
    search_fields = ("number", "name", "organization__name")

    @display(description="Status", label={"ACTIVE": "success", "INACTIVE": "warning", "ARCHIVED": "info"})
    def status_badge(self, obj):
        return obj.status


@admin.register(House)
class HouseAdmin(ModelAdmin):
    list_display = ("name", "color", "mentor", "status_badge", "organization")
    list_filter = ("status", "is_active", "is_archived", "organization")
    search_fields = ("name", "mentor", "organization__name")

    @display(description="Status", label={"ACTIVE": "success", "INACTIVE": "warning", "ARCHIVED": "info"})
    def status_badge(self, obj):
        return obj.status


@admin.register(SubjectCategory)
class SubjectCategoryAdmin(ModelAdmin):
    list_display = ("name", "code", "display_order", "is_active", "organization")
    list_filter = ("is_active", "organization")
    search_fields = ("name", "code")


@admin.register(Subject)
class SubjectAdmin(ModelAdmin):
    list_display = ("code", "name", "short_name", "category", "status_badge", "organization")
    list_filter = ("category", "status", "is_active", "is_archived", "organization")
    search_fields = ("code", "name", "short_name")

    @display(description="Status", label={"ACTIVE": "success", "INACTIVE": "warning", "ARCHIVED": "info"})
    def status_badge(self, obj):
        return obj.status


@admin.register(AcademicStream)
class AcademicStreamAdmin(ModelAdmin):
    list_display = ("name", "code", "display_order", "is_active", "is_archived", "organization")
    list_filter = ("is_active", "is_archived", "organization")
    search_fields = ("name", "code", "organization__name")
    list_editable = ("display_order", "is_active")
    ordering = ("display_order", "name")


@admin.register(SubjectMapping)
class SubjectMappingAdmin(ModelAdmin):
    list_display = (
        "class_level",
        "section",
        "subject",
        "teacher",
        "weekly_periods",
        "category",
        "include_in_exam",
        "assessment_type",
        "academic_session",
        "organization",
    )
    list_filter = (
        "organization",
        "academic_session",
        "campus",
        "class_level",
        "category",
        "include_in_exam",
        "is_active",
    )
    search_fields = ("subject__name", "subject__code", "class_level__name", "teacher__first_name", "teacher__last_name")
    ordering = ("class_level__display_order", "subject__display_order")


class CurriculumTemplateSubjectInline(TabularInline):
    model = CurriculumTemplateSubject
    extra = 0
    fields = ("order", "subject_code", "subject_name", "category", "weekly_periods", "teacher_rule", "include_in_exam", "assessment_type")


@admin.register(CurriculumTemplate)
class CurriculumTemplateAdmin(ModelAdmin):
    list_display = ("name", "code", "board", "class_name", "version", "subjects_count", "status_badge", "organization")
    list_filter = ("board", "status", "is_active", "is_archived", "organization")
    search_fields = ("name", "code", "board", "class_name")
    inlines = [CurriculumTemplateSubjectInline]

    @display(description="Status", label={"ACTIVE": "success", "INACTIVE": "warning", "ARCHIVED": "info"})
    def status_badge(self, obj):
        return obj.status


@admin.register(PromotionLog)
class PromotionLogAdmin(ModelAdmin):
    list_display = ("from_session", "to_session", "source_class", "target_class", "records_promoted", "status_badge", "organization", "created_at")
    list_filter = ("status", "organization", "from_session", "to_session")
    search_fields = ("source_class", "target_class", "summary", "organization__name")
    readonly_fields = ("created_at",)

    @display(description="Status", label={"SUCCESS": "success", "PARTIAL": "warning", "FAILED": "danger"})
    def status_badge(self, obj):
        return obj.status


@admin.register(StaffAttendance)
class StaffAttendanceAdmin(ModelAdmin):
    list_display = ("date", "teacher", "status_badge", "in_time", "out_time", "shift", "organization")
    list_filter = ("status", "date", "shift", "organization")
    search_fields = ("teacher__first_name", "teacher__last_name", "teacher__employee_id", "remarks")
    ordering = ("-date", "teacher__first_name")

    @display(
        description="Status",
        label={"PRESENT": "success", "ABSENT": "danger", "HALF_DAY": "warning", "ON_LEAVE": "info"},
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(StudentAttendance)
class StudentAttendanceAdmin(ModelAdmin):
    list_display = ("date", "student", "class_level", "section", "status_badge", "organization")
    list_filter = ("status", "date", "class_level", "section", "organization")
    search_fields = ("student__first_name", "student__last_name", "student__admission_number", "remarks")
    ordering = ("-date", "student__first_name")

    @display(
        description="Status",
        label={"PRESENT": "success", "ABSENT": "danger", "HALF_DAY": "warning", "LEAVE": "info"},
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(LeaveRequest)
class LeaveRequestAdmin(ModelAdmin):
    list_display = ("teacher", "leave_type", "from_date", "to_date", "days_count", "status_badge", "organization")
    list_filter = ("leave_type", "status", "from_date", "organization")
    search_fields = ("teacher__first_name", "teacher__last_name", "teacher__employee_id", "reason")
    ordering = ("-from_date", "-created_at")

    @display(
        description="Status",
        label={"PENDING": "warning", "APPROVED": "success", "REJECTED": "danger", "CANCELLED": "secondary"},
    )
    def status_badge(self, obj):
        return obj.status


@admin.register(CurriculumTemplateSubject)
class CurriculumTemplateSubjectAdmin(ModelAdmin):
    list_display = ("template", "subject_code", "subject_name", "teacher_rule", "weekly_periods", "category", "include_in_exam", "assessment_type", "order")
    list_filter = ("category", "assessment_type", "include_in_exam", "template")
    search_fields = ("template__name", "subject_name", "subject_code")
    ordering = ("template__name", "order")



