from django.contrib import admin
from unfold.admin import ModelAdmin
from .models import StudyMaterial, LessonPlan, PortalMessage, DocumentRequest, TeacherPayslip


@admin.register(StudyMaterial)
class StudyMaterialAdmin(ModelAdmin):
    list_display = ("title", "subject_name", "grade_level", "material_type", "uploaded_by", "is_published")
    list_filter = ("material_type", "is_published", "organization")
    search_fields = ("title", "subject_name", "uploaded_by")


@admin.register(LessonPlan)
class LessonPlanAdmin(ModelAdmin):
    list_display = ("subject_name", "unit_number", "unit_title", "grade_level", "completion_pct", "status")
    list_filter = ("status", "organization")
    search_fields = ("subject_name", "unit_title")


@admin.register(PortalMessage)
class PortalMessageAdmin(ModelAdmin):
    list_display = ("subject", "sender_name", "recipient_name", "status", "created_at")
    list_filter = ("status", "organization")
    search_fields = ("subject", "sender_name", "message_body")


@admin.register(DocumentRequest)
class DocumentRequestAdmin(ModelAdmin):
    list_display = ("issue_code", "student", "doc_type", "exam_series", "status", "issued_by", "issued_at", "created_at", "organization")
    list_filter = ("doc_type", "status", "organization")
    search_fields = ("student__admission_number", "student__first_name", "student__last_name", "issue_code", "exam_series", "purpose")


@admin.register(TeacherPayslip)
class TeacherPayslipAdmin(ModelAdmin):
    list_display = ("payslip_number", "teacher", "month_label", "net_pay", "payment_status", "pay_date")
    list_filter = ("payment_status", "organization")
    search_fields = ("payslip_number", "teacher__first_name", "teacher__employee_id")
