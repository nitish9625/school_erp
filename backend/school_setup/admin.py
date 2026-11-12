from django.contrib import admin
from unfold.admin import ModelAdmin
from unfold.decorators import display

from .models import (
    AcademicSession, Campus, ClassLevel, Section, Shift, ClassSectionMapping, NumberSeries, WorkingDaysConfig, Holiday, CalendarEvent,
    Room, House, SubjectCategory, Subject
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

    @display(
        description="Hours",
        header=True,
    )
    def hours_display_col(self, obj):
        return obj.hours_display

    @display(
        description="Late Threshold",
        header=True,
    )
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


