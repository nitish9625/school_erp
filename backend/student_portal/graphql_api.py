from datetime import date, datetime
from typing import Optional
import strawberry
from strawberry.types import Info
from django.utils import timezone

from master.models import Organization, Student
from master.types import StudentType
from school_setup.models import StudentAttendance
from school_setup.types import StudentAttendanceType
from teacher_portal.models import StudyMaterial, LessonPlan, PortalMessage, DocumentRequest
from teacher_portal.types import StudyMaterialType, LessonPlanType, PortalMessageType, DocumentRequestType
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
from .types import (
    StudentTimetableSlotType,
    StudentHomeworkItemType,
    StudentLeaveRequestType,
    ExamResultType,
    StudentFeeInvoiceType,
    CampusNoticeType,
    StudentServiceProfileType,
    StudentPortalDashboardType,
)


def _get_request_user(info: Info):
    if not info or not info.context:
        return None
    request = getattr(info.context, "request", None)
    if not request:
        return None
    from accounts.jwt_utils import get_user_from_jwt
    auth_header = request.headers.get("Authorization") or request.META.get("HTTP_AUTHORIZATION")
    if auth_header and auth_header.startswith("Bearer "):
        jwt_user = get_user_from_jwt(auth_header.split(" ", 1)[1].strip())
        if jwt_user:
            return jwt_user
    user = getattr(request, "user", None)
    return user if (user and user.is_authenticated) else None


def _resolve_student_for_user(user, student_id: Optional[strawberry.ID] = None) -> Optional[Student]:
    """Resolves the active Student profile for either a logged-in student or admin preview."""
    if student_id:
        st = Student.objects.select_related("organization").filter(id=student_id).first()
        if st:
            return st

    if not user:
        return None

    # 1. Direct linked student_profile
    linked = getattr(user, "student_profile", None)
    if linked:
        return linked

    # 2. Match by user email / name within organization for Student roles
    org = user.organization or Organization.objects.first()
    if org and user.role and "student" in (user.role.name or "").lower():
        if user.email:
            by_email = Student.objects.filter(organization=org, email__iexact=user.email).first()
            if by_email:
                if not by_email.user_id:
                    by_email.user = user
                    by_email.save(update_fields=["user"])
                return by_email
        # Auto-provision linked student record cleanly if none matched yet
        adm_num = f"SCH-{org.id}-{user.id:04d}"
        created, _ = Student.objects.get_or_create(
            organization=org,
            admission_number=adm_num,
            defaults={
                "user": user,
                "first_name": user.first_name or user.username,
                "last_name": user.last_name or "Student",
                "email": user.email or f"{user.username}@school.edu",
                "phone_number": user.phone_number or "+91 98765 00000",
                "grade_level": "Grade 10",
                "section": "A",
                "roll_number": str(user.id),
                "gender": "Male",
                "status": "ACTIVE",
            },
        )
        if not created.user_id:
            created.user = user
            created.save(update_fields=["user"])
        return created

    # 3. Admin / Staff preview fallback
    if org:
        return Student.objects.filter(organization=org).first() or Student.objects.first()
    return Student.objects.first()


@strawberry.type
class StudentPortalQuery:
    @strawberry.field(description="Returns the Student profile for the authenticated student (or preview student for admin)")
    def my_student_profile(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> Optional[StudentType]:
        user = _get_request_user(info)
        return _resolve_student_for_user(user, student_id)

    @strawberry.field(description="Returns aggregated Student Portal dashboard summary metrics")
    def student_portal_dashboard(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> StudentPortalDashboardType:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return StudentPortalDashboardType(
                student=None,
                organization=user.organization if user else None,
                attendance_percentage=0.0,
                present_days=0,
                total_attendance_days=0,
                pending_homework_count=0,
                submitted_homework_count=0,
                pending_fee_amount=0.0,
                paid_fee_amount=0.0,
                average_percentage=0.0,
                overall_grade="—",
                upcoming_exam_count=0,
                pending_leave_count=0,
                unread_notices_count=0,
                today_schedule=[],
                pinned_notices=[],
            )

        org = student.organization
        # Attendance stats
        att_qs = StudentAttendance.objects.filter(student=student)
        total_att = att_qs.count()
        present_att = att_qs.filter(status__in=["PRESENT", "HALF_DAY"]).count()
        att_pct = round((present_att / total_att) * 100, 1) if total_att > 0 else 100.0

        # Homework stats
        hw_qs = HomeworkAssignment.objects.filter(
            organization=org,
            grade_level=student.grade_level or "Grade 10",
            status="ACTIVE",
        )
        submitted_ids = set(
            HomeworkSubmission.objects.filter(student=student, assignment__in=hw_qs).values_list("assignment_id", flat=True)
        )
        total_hw = hw_qs.count()
        sub_hw = len(submitted_ids)
        pend_hw = max(0, total_hw - sub_hw)

        # Fee summary
        invoices = StudentFeeInvoice.objects.filter(student=student)
        pending_fee = sum(max(0.0, float(inv.amount) - float(inv.paid_amount)) for inv in invoices if inv.status != "PAID")
        paid_fee = sum(float(inv.paid_amount) for inv in invoices)

        # Exam stats
        all_exams = ExamResult.objects.filter(student=student)
        graded = [r for r in all_exams if r.is_published and r.marks_obtained is not None and r.max_marks > 0]
        upcoming_exams = len([r for r in all_exams if r.marks_obtained is None])
        avg_pct = round(sum((r.marks_obtained / r.max_marks) * 100 for r in graded) / len(graded), 1) if graded else 0.0
        overall_grade = (
            "A+" if avg_pct >= 90 else
            "A" if avg_pct >= 80 else
            "B+" if avg_pct >= 70 else
            "B" if avg_pct >= 60 else
            "C" if avg_pct > 0 else "—"
        )

        # Leave & Notices
        pending_leaves = StudentLeaveRequest.objects.filter(student=student, status="PENDING").count()
        notices_qs = CampusNotice.objects.filter(organization=org, is_active=True, target_audience__in=["ALL", "STUDENT", "STUDENTS"])
        day_codes = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "MON"]
        today_code = day_codes[date.today().weekday()]
        today_slots = list(
            StudentTimetableSlot.objects.filter(
                organization=org,
                grade_level=student.grade_level or "Grade 10",
                day_of_week=today_code,
            ).order_by("period_number")
        )

        return StudentPortalDashboardType(
            student=student,
            organization=org,
            attendance_percentage=att_pct,
            present_days=present_att,
            total_attendance_days=total_att,
            pending_homework_count=pend_hw,
            submitted_homework_count=sub_hw,
            pending_fee_amount=round(pending_fee, 2),
            paid_fee_amount=round(paid_fee, 2),
            average_percentage=avg_pct,
            overall_grade=overall_grade,
            upcoming_exam_count=upcoming_exams,
            pending_leave_count=pending_leaves,
            unread_notices_count=notices_qs.count(),
            today_schedule=today_slots,
            pinned_notices=list(notices_qs[:5]),
        )

    @strawberry.field(description="Returns class timetable slots for the active student")
    def student_timetable(
        self,
        info: Info,
        student_id: Optional[strawberry.ID] = None,
        day_of_week: Optional[str] = None,
    ) -> list[StudentTimetableSlotType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        qs = StudentTimetableSlot.objects.filter(
            organization=student.organization,
            grade_level=student.grade_level or "Grade 10",
        )
        if day_of_week:
            qs = qs.filter(day_of_week=day_of_week.upper())
        return list(qs.order_by("day_of_week", "period_number"))

    @strawberry.field(description="Returns homework assignments and student's submission state")
    def student_homeworks(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> list[StudentHomeworkItemType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        assignments = list(
            HomeworkAssignment.objects.filter(
                organization=student.organization,
                grade_level=student.grade_level or "Grade 10",
            ).order_by("due_date", "-id")
        )
        subs = {
            s.assignment_id: s
            for s in HomeworkSubmission.objects.filter(student=student, assignment__in=assignments)
        }
        items = []
        for hw in assignments:
            sub = subs.get(hw.id)
            items.append(
                StudentHomeworkItemType(
                    id=strawberry.ID(str(hw.id)),
                    subject_name=hw.subject_name,
                    title=hw.title,
                    description=hw.description,
                    teacher_name=hw.teacher_name,
                    assigned_date=str(hw.assigned_date),
                    due_date=str(hw.due_date),
                    max_marks=hw.max_marks,
                    attachment_url=hw.attachment_url or "",
                    status=hw.status,
                    submission_status=sub.status if sub else "PENDING",
                    submitted_text=sub.submitted_text if sub else "",
                    submitted_attachment_url=sub.attachment_url if sub else "",
                    marks_obtained=sub.marks_obtained if sub else None,
                    teacher_feedback=sub.teacher_feedback if sub else "",
                )
            )
        return items

    @strawberry.field(description="Returns student's attendance history")
    def my_student_attendance(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> list[StudentAttendanceType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        return list(
            StudentAttendance.objects.filter(student=student)
            .select_related("student", "class_level", "section")
            .order_by("-date")
        )

    @strawberry.field(description="Returns student's exam datesheets & published results")
    def student_exam_results(
        self,
        info: Info,
        student_id: Optional[strawberry.ID] = None,
        exam_name: Optional[str] = None,
    ) -> list[ExamResultType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        qs = ExamResult.objects.filter(student=student)
        if exam_name:
            qs = qs.filter(exam_name__iexact=exam_name)
        return list(qs.order_by("exam_date", "subject_name"))

    @strawberry.field(description="Returns student's fee invoices & receipts")
    def student_fee_invoices(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> list[StudentFeeInvoiceType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        return list(StudentFeeInvoice.objects.filter(student=student).order_by("status", "due_date", "-id"))

    @strawberry.field(description="Returns student's leave applications")
    def student_leave_requests(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> list[StudentLeaveRequestType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        return list(StudentLeaveRequest.objects.filter(student=student).order_by("-from_date", "-created_at"))

    @strawberry.field(description="Returns student's campus services (transport, library, hostel)")
    def student_service_profile(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> Optional[StudentServiceProfileType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return None
        return StudentServiceProfile.objects.filter(student=student).first()

    @strawberry.field(description="Returns campus notices visible to students")
    def campus_notices(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        category: Optional[str] = None,
    ) -> list[CampusNoticeType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user)
        org_id = organization_id or (student.organization_id if student else None) or (user.organization_id if user else None)
        qs = CampusNotice.objects.filter(is_active=True, target_audience__in=["ALL", "STUDENT", "STUDENTS"])
        if org_id:
            qs = qs.filter(organization_id=org_id)
        if category and category.upper() != "ALL":
            qs = qs.filter(category=category.upper())
        return list(qs.order_by("-is_pinned", "-published_at"))

    @strawberry.field(description="Returns published study materials for the student's class/course")
    def student_study_materials(
        self, info: Info, subject_name: Optional[str] = None, student_id: Optional[strawberry.ID] = None
    ) -> list[StudyMaterialType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        qs = StudyMaterial.objects.filter(organization=student.organization, is_published=True)
        if subject_name:
            qs = qs.filter(subject_name__iexact=subject_name)
        return list(qs.order_by("-created_at"))

    @strawberry.field(description="Returns syllabus unit lesson plans and completion progress for the student")
    def student_lesson_plans(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> list[LessonPlanType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        return list(
            LessonPlan.objects.filter(organization=student.organization).order_by("subject_name", "unit_number", "id")
        )

    @strawberry.field(description="Returns doubt & mentorship messages sent by the student")
    def my_student_messages(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> list[PortalMessageType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        return list(
            PortalMessage.objects.select_related("student", "teacher")
            .filter(organization=student.organization, student=student)
            .order_by("-created_at")
        )

    @strawberry.field(description="Returns certificate and document requests for the student")
    def my_document_requests(
        self, info: Info, student_id: Optional[strawberry.ID] = None
    ) -> list[DocumentRequestType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            return []
        return list(
            DocumentRequest.objects.select_related("student")
            .filter(organization=student.organization, student=student)
            .order_by("-created_at")
        )

    @strawberry.field(description="Returns all organization certificate, ID card, and admit card requests for School Admin")
    def all_document_requests(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        doc_type: Optional[str] = None,
        status: Optional[str] = None,
    ) -> list[DocumentRequestType]:
        user = _get_request_user(info)
        org_id = organization_id or (user.organization_id if user else None)
        qs = DocumentRequest.objects.select_related("student", "student__organization")
        if org_id:
            qs = qs.filter(organization_id=org_id)
        if doc_type and doc_type.upper() != "ALL":
            qs = qs.filter(doc_type=doc_type.upper())
        if status and status.upper() != "ALL":
            qs = qs.filter(status=status.upper())
        return list(qs.order_by("-created_at"))


@strawberry.type
class StudentPortalMutation:
    @strawberry.mutation(description="Student submits or updates homework assignment solution")
    def submit_student_homework(
        self,
        info: Info,
        assignment_id: strawberry.ID,
        submitted_text: str,
        attachment_url: str = "",
        student_id: Optional[strawberry.ID] = None,
    ) -> StudentHomeworkItemType:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            raise ValueError("Student profile could not be resolved.")
        hw = HomeworkAssignment.objects.get(id=assignment_id)
        sub, _ = HomeworkSubmission.objects.update_or_create(
            assignment=hw,
            student=student,
            defaults={
                "submitted_text": submitted_text.strip(),
                "attachment_url": attachment_url.strip(),
                "status": "SUBMITTED",
            },
        )
        return StudentHomeworkItemType(
            id=strawberry.ID(str(hw.id)),
            subject_name=hw.subject_name,
            title=hw.title,
            description=hw.description,
            teacher_name=hw.teacher_name,
            assigned_date=str(hw.assigned_date),
            due_date=str(hw.due_date),
            max_marks=hw.max_marks,
            attachment_url=hw.attachment_url or "",
            status=hw.status,
            submission_status=sub.status,
            submitted_text=sub.submitted_text,
            submitted_attachment_url=sub.attachment_url,
            marks_obtained=sub.marks_obtained,
            teacher_feedback=sub.teacher_feedback,
        )

    @strawberry.mutation(description="Student applies for leave")
    def apply_student_leave(
        self,
        info: Info,
        leave_type: str,
        from_date: str,
        to_date: str,
        days_count: float = 1.0,
        reason: str = "",
        student_id: Optional[strawberry.ID] = None,
    ) -> StudentLeaveRequestType:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            raise ValueError("Student profile could not be resolved.")
        f_date = datetime.strptime(from_date[:10], "%Y-%m-%d").date()
        t_date = datetime.strptime(to_date[:10], "%Y-%m-%d").date()
        req = StudentLeaveRequest.objects.create(
            organization=student.organization,
            student=student,
            leave_type=leave_type.upper(),
            from_date=f_date,
            to_date=t_date,
            days_count=days_count,
            reason=reason.strip(),
            status="PENDING",
        )
        return req

    @strawberry.mutation(description="Simulate student online fee payment and generate receipt")
    def pay_student_fee_invoice(
        self,
        info: Info,
        invoice_id: strawberry.ID,
        payment_mode: str = "UPI",
    ) -> StudentFeeInvoiceType:
        inv = StudentFeeInvoice.objects.get(id=invoice_id)
        if inv.status == "PAID":
            return inv
        inv.paid_amount = inv.amount
        inv.status = "PAID"
        inv.payment_mode = payment_mode
        inv.paid_at = timezone.now()
        inv.receipt_number = f"RCPT-{inv.organization_id}-{inv.id:05d}"
        inv.save()
        return inv

    @strawberry.mutation(description="Student updates self-service contact details")
    def update_my_student_contact(
        self,
        info: Info,
        phone_number: Optional[str] = None,
        guardian_phone: Optional[str] = None,
        address: Optional[str] = None,
        student_id: Optional[strawberry.ID] = None,
    ) -> Optional[StudentType]:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            raise ValueError("Student profile could not be resolved.")
        if phone_number is not None:
            student.phone_number = phone_number.strip()
        if guardian_phone is not None:
            student.guardian_phone = guardian_phone.strip()
        if address is not None:
            student.address = address.strip()
        student.save()
        return student

    @strawberry.mutation(description="Student sends an academic doubt or query to faculty mentor")
    def send_student_message(
        self,
        info: Info,
        subject: str,
        message_body: str,
        recipient_name: str = "Faculty Mentor",
        student_id: Optional[strawberry.ID] = None,
    ) -> PortalMessageType:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            raise ValueError("Student profile could not be resolved.")
        return PortalMessage.objects.create(
            organization=student.organization,
            student=student,
            sender_name=student.full_name,
            sender_role="STUDENT",
            recipient_name=recipient_name or "Faculty Mentor",
            subject=subject.strip(),
            message_body=message_body.strip(),
            status="OPEN",
        )

    @strawberry.mutation(description="Student requests an official certificate or document")
    def request_student_document(
        self,
        info: Info,
        doc_type: str,
        purpose: str = "",
        exam_series: str = "",
        student_id: Optional[strawberry.ID] = None,
    ) -> DocumentRequestType:
        user = _get_request_user(info)
        student = _resolve_student_for_user(user, student_id)
        if not student:
            raise ValueError("Student profile could not be resolved.")
        return DocumentRequest.objects.create(
            organization=student.organization,
            student=student,
            doc_type=doc_type.upper(),
            purpose=purpose.strip(),
            exam_series=exam_series.strip(),
            status="PENDING",
        )

    @strawberry.mutation(description="School Admin directly generates & issues an ID card, admit card, or certificate for a student")
    def issue_student_document(
        self,
        info: Info,
        student_id: strawberry.ID,
        doc_type: str,
        purpose: str = "",
        exam_series: str = "",
        remarks: str = "",
    ) -> DocumentRequestType:
        user = _get_request_user(info)
        student = Student.objects.select_related("organization").get(id=student_id)
        dtype = doc_type.upper().strip()
        prefix_map = {
            "ID_CARD": "IDC",
            "ADMIT_CARD": "ADM",
            "BONAFIDE": "BNF",
            "CHARACTER": "CHR",
            "FEE_CERTIFICATE": "FEE",
            "TRANSFER_TC": "TC",
            "STUDY_CERTIFICATE": "STD",
            "REPORT_CARD": "RPT",
            "MIGRATION": "MIG",
        }
        prefix = prefix_map.get(dtype, "DOC")
        issuer = (
            f"{user.first_name} {user.last_name}".strip() or user.username
            if user
            else "Campus Registrar"
        )
        req = DocumentRequest.objects.create(
            organization=student.organization,
            student=student,
            doc_type=dtype,
            purpose=purpose.strip() or f"Issued directly by {student.organization.name}",
            exam_series=exam_series.strip(),
            status="ISSUED",
            remarks=remarks.strip() or "Verified & issued by Administration Office",
            issued_by=issuer,
            issued_at=timezone.now(),
        )
        req.issue_code = f"{prefix}-{student.organization_id}-{req.id:05d}"
        req.save(update_fields=["issue_code"])
        return req

    @strawberry.mutation(description="School Admin batch-issues ID cards, admit cards, or certificates for a class/batch or organization")
    def bulk_issue_student_documents(
        self,
        info: Info,
        doc_type: str,
        organization_id: Optional[strawberry.ID] = None,
        grade_level: Optional[str] = None,
        purpose: str = "",
        exam_series: str = "",
    ) -> list[DocumentRequestType]:
        user = _get_request_user(info)
        org_id = organization_id or (user.organization_id if user else None) or Organization.objects.values_list("id", flat=True).first()
        qs = Student.objects.select_related("organization").filter(status__in=["ACTIVE", "Active", "active"])
        if org_id:
            qs = qs.filter(organization_id=org_id)
        if grade_level and grade_level.strip():
            qs = qs.filter(grade_level=grade_level.strip())

        dtype = doc_type.upper().strip()
        prefix = {
            "ID_CARD": "IDC",
            "ADMIT_CARD": "ADM",
            "BONAFIDE": "BNF",
            "CHARACTER": "CHR",
            "FEE_CERTIFICATE": "FEE",
            "TRANSFER_TC": "TC",
            "STUDY_CERTIFICATE": "STD",
            "REPORT_CARD": "RPT",
            "MIGRATION": "MIG",
        }.get(dtype, "DOC")
        issuer = (
            f"{user.first_name} {user.last_name}".strip() or user.username
            if user
            else "Campus Registrar"
        )
        created_items: list[DocumentRequest] = []
        now = timezone.now()
        for student in qs:
            req = DocumentRequest.objects.create(
                organization=student.organization,
                student=student,
                doc_type=dtype,
                purpose=purpose.strip() or f"Batch generated ({dtype.replace('_', ' ').title()})",
                exam_series=exam_series.strip(),
                status="ISSUED",
                remarks="Batch issued by School Administration",
                issued_by=issuer,
                issued_at=now,
            )
            req.issue_code = f"{prefix}-{student.organization_id}-{req.id:05d}"
            req.save(update_fields=["issue_code"])
            created_items.append(req)
        return created_items

    @strawberry.mutation(description="School Admin updates status (ISSUED/REJECTED) of a pending document request")
    def update_document_request_status(
        self,
        info: Info,
        request_id: strawberry.ID,
        status: str,
        remarks: str = "",
    ) -> DocumentRequestType:
        user = _get_request_user(info)
        req = DocumentRequest.objects.select_related("student", "student__organization").get(id=request_id)
        next_status = status.upper().strip()
        req.status = next_status
        issuer = (
            f"{user.first_name} {user.last_name}".strip() or user.username
            if user
            else "Campus Administration"
        )
        if remarks.strip():
            req.remarks = remarks.strip()
        elif not req.remarks:
            req.remarks = f"Processed by {issuer}"
        if next_status == "ISSUED":
            if not req.issue_code:
                req.issue_code = f"DOC-{req.organization_id}-{req.id:05d}"
            req.issued_by = issuer
            req.issued_at = timezone.now()
        req.save()
        return req
