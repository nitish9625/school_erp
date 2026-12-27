from typing import Optional
import strawberry
from strawberry import auto
import strawberry_django
from master.types import OrganizationType, TeacherType, StudentType
from student_portal.types import (
    StudentTimetableSlotType,
    StudentLeaveRequestType,
    CampusNoticeType,
)
from .models import StudyMaterial, LessonPlan, PortalMessage, DocumentRequest, TeacherPayslip


@strawberry_django.type(StudyMaterial)
class StudyMaterialType:
    id: auto
    grade_level: auto
    section: auto
    subject_name: auto
    title: auto
    description: auto
    material_type: auto
    resource_url: auto
    uploaded_by: auto
    is_published: auto
    created_at: auto


@strawberry_django.type(LessonPlan)
class LessonPlanType:
    id: auto
    grade_level: auto
    section: auto
    subject_name: auto
    unit_number: auto
    unit_title: auto
    topics_summary: auto
    target_date: auto
    completion_pct: auto
    status: auto
    teacher_name: auto
    updated_at: auto


@strawberry_django.type(PortalMessage)
class PortalMessageType:
    id: auto
    student: Optional[StudentType]
    teacher: Optional[TeacherType]
    sender_name: auto
    sender_role: auto
    recipient_name: auto
    subject: auto
    message_body: auto
    reply_body: auto
    replied_by: auto
    replied_at: auto
    status: auto
    created_at: auto


@strawberry_django.type(DocumentRequest)
class DocumentRequestType:
    id: auto
    student: Optional[StudentType]
    doc_type: auto
    purpose: auto
    exam_series: auto
    status: auto
    issue_code: auto
    remarks: auto
    issued_by: auto
    issued_at: auto
    created_at: auto


@strawberry_django.type(TeacherPayslip)
class TeacherPayslipType:
    id: auto
    payslip_number: auto
    month_label: auto
    pay_date: auto
    basic_salary: auto
    hra_allowance: auto
    special_allowance: auto
    pf_deduction: auto
    tds_deduction: auto
    net_pay: auto
    payment_status: auto


@strawberry.type
class TeacherClassCohortType:
    grade_level: str
    section: str
    student_count: int
    subjects_summary: str


@strawberry.type
class TeacherHomeworkSummaryType:
    id: strawberry.ID
    subject_name: str
    title: str
    description: str
    grade_level: str
    section: str
    teacher_name: str
    assigned_date: str
    due_date: str
    max_marks: int
    attachment_url: str
    status: str
    total_students: int
    submitted_count: int
    graded_count: int


@strawberry.type
class TeacherSubmissionItemType:
    submission_id: Optional[strawberry.ID]
    assignment_id: strawberry.ID
    student_id: strawberry.ID
    student_name: str
    admission_number: str
    roll_number: str
    submitted_text: str
    attachment_url: str
    status: str
    marks_obtained: Optional[float]
    teacher_feedback: str
    submitted_at: str


@strawberry.type
class TeacherStudentAttendanceRowType:
    student_id: strawberry.ID
    admission_number: str
    roll_number: str
    student_name: str
    grade_level: str
    section: str
    date: str
    status: str
    remarks: str


@strawberry.type
class TeacherExamEntryRowType:
    id: strawberry.ID
    student_id: strawberry.ID
    student_name: str
    admission_number: str
    roll_number: str
    exam_name: str
    subject_code: str
    subject_name: str
    exam_date: str
    max_marks: float
    marks_obtained: Optional[float]
    grade: str
    remarks: str
    room_number: str
    is_published: bool


@strawberry.type
class TeacherPortalDashboardType:
    teacher: Optional[TeacherType]
    organization: Optional[OrganizationType]
    assigned_classes_count: int
    total_students_count: int
    today_periods_count: int
    active_homework_count: int
    pending_grading_count: int
    pending_student_leaves_count: int
    today_staff_status: str
    my_attendance_rate: float
    today_schedule: list[StudentTimetableSlotType]
    pinned_notices: list[CampusNoticeType]
