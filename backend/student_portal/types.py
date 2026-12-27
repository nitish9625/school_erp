import json
from typing import Optional
import strawberry
from strawberry import auto
import strawberry_django
from master.types import StudentType, OrganizationType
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


@strawberry_django.type(StudentTimetableSlot)
class StudentTimetableSlotType:
    id: auto
    grade_level: auto
    section: auto
    day_of_week: auto
    period_number: auto
    start_time: auto
    end_time: auto
    subject_name: auto
    subject_code: auto
    teacher_name: auto
    room_number: auto
    is_break: auto


@strawberry.type
class StudentHomeworkItemType:
    id: strawberry.ID
    subject_name: str
    title: str
    description: str
    teacher_name: str
    assigned_date: str
    due_date: str
    max_marks: int
    attachment_url: str
    status: str
    submission_status: str
    submitted_text: str
    submitted_attachment_url: str
    marks_obtained: Optional[float]
    teacher_feedback: str


@strawberry_django.type(StudentLeaveRequest)
class StudentLeaveRequestType:
    id: auto
    student: Optional[StudentType]
    leave_type: auto
    from_date: auto
    to_date: auto
    days_count: auto
    reason: auto
    status: auto
    reviewer_remarks: auto
    created_at: auto


@strawberry_django.type(ExamResult)
class ExamResultType:
    id: auto
    exam_name: auto
    subject_code: auto
    subject_name: auto
    exam_date: auto
    max_marks: auto
    marks_obtained: auto
    grade: auto
    remarks: auto
    room_number: auto
    is_published: auto


@strawberry_django.type(StudentFeeInvoice)
class StudentFeeInvoiceType:
    id: strawberry.ID
    invoice_number: auto
    title: auto
    fee_category: auto
    amount: auto
    paid_amount: auto
    due_date: auto
    status: auto
    payment_mode: auto
    receipt_number: auto
    paid_at: auto


@strawberry_django.type(CampusNotice)
class CampusNoticeType:
    id: strawberry.ID
    title: auto
    content: auto
    category: auto
    target_audience: auto
    published_by: auto
    is_pinned: auto
    published_at: auto


@strawberry.type
class StudentLibraryBookType:
    title: str
    author: str
    isbn: str
    issue_date: str
    due_date: str
    status: str


@strawberry_django.type(StudentServiceProfile)
class StudentServiceProfileType:
    id: auto
    transport_route: auto
    bus_number: auto
    driver_name: auto
    driver_phone: auto
    pickup_stop: auto
    pickup_time: auto
    is_hosteler: auto
    hostel_name: auto
    hostel_room_number: auto
    warden_name: auto
    library_card_number: auto

    @strawberry.field
    def issued_books(self) -> list[StudentLibraryBookType]:
        raw = self.issued_books_json or []
        result = []
        for item in raw:
            if isinstance(item, dict):
                result.append(
                    StudentLibraryBookType(
                        title=str(item.get("title", "")),
                        author=str(item.get("author", "")),
                        isbn=str(item.get("isbn", "")),
                        issue_date=str(item.get("issue_date", "")),
                        due_date=str(item.get("due_date", "")),
                        status=str(item.get("status", "Issued")),
                    )
                )
        return result


@strawberry.type
class StudentPortalDashboardType:
    student: Optional[StudentType]
    organization: Optional[OrganizationType]
    attendance_percentage: float
    present_days: int
    total_attendance_days: int
    pending_homework_count: int
    submitted_homework_count: int
    pending_fee_amount: float
    paid_fee_amount: float
    average_percentage: float
    overall_grade: str
    upcoming_exam_count: int
    pending_leave_count: int
    unread_notices_count: int
    today_schedule: list[StudentTimetableSlotType]
    pinned_notices: list[CampusNoticeType]
