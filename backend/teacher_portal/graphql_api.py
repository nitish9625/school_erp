import json
from datetime import date, datetime
from typing import Optional
import strawberry
from strawberry.types import Info
from django.utils import timezone
from django.db.models import Q

from master.models import Organization, Teacher, Student
from master.types import TeacherType, StudentType
from school_setup.models import (
    ClassLevel,
    Section,
    StaffAttendance,
    StudentAttendance,
    LeaveRequest,
)
from school_setup.types import StaffAttendanceType, LeaveRequestType
from student_portal.models import (
    StudentTimetableSlot,
    HomeworkAssignment,
    HomeworkSubmission,
    StudentLeaveRequest,
    ExamResult,
    CampusNotice,
)
from student_portal.types import (
    StudentTimetableSlotType,
    StudentLeaveRequestType,
    CampusNoticeType,
)
from .models import StudyMaterial, LessonPlan, PortalMessage, DocumentRequest, TeacherPayslip
from .types import (
    StudyMaterialType,
    LessonPlanType,
    PortalMessageType,
    DocumentRequestType,
    TeacherPayslipType,
    TeacherClassCohortType,
    TeacherHomeworkSummaryType,
    TeacherSubmissionItemType,
    TeacherStudentAttendanceRowType,
    TeacherExamEntryRowType,
    TeacherPortalDashboardType,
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


def _resolve_teacher_for_user(user, teacher_id: Optional[strawberry.ID] = None) -> Optional[Teacher]:
    """Resolves the active Teacher profile for a logged-in teacher/faculty or admin preview."""
    if teacher_id:
        t = Teacher.objects.select_related("organization").filter(id=teacher_id).first()
        if t:
            return t

    if not user:
        return None

    linked = getattr(user, "teacher_profile", None)
    if linked:
        return linked

    org = user.organization or Organization.objects.first()
    role_name = (user.role.name if user.role else "").lower()
    if org and any(k in role_name for k in ("teacher", "professor", "trainer", "coordinator", "controller")):
        if user.email:
            by_email = Teacher.objects.filter(organization=org, email__iexact=user.email).first()
            if by_email:
                if not by_email.user_id:
                    by_email.user = user
                    by_email.save(update_fields=["user"])
                return by_email
        emp_id = f"FAC-{org.id}-{user.id:03d}"
        created, _ = Teacher.objects.get_or_create(
            organization=org,
            employee_id=emp_id,
            defaults={
                "user": user,
                "first_name": user.first_name or user.username.split(".")[0].title(),
                "last_name": user.last_name or "Faculty",
                "email": user.email or f"{user.username}@school.edu",
                "phone_number": user.phone_number or "+91 98110 22001",
                "designation": user.role.name if user.role else "Senior Faculty",
                "department": "Academics",
                "qualification": "M.Sc., B.Ed.",
                "gender": "Female" if user.id % 2 == 1 else "Male",
                "date_of_joining": date(2022, 6, 15),
                "blood_group": "B+",
                "status": "ACTIVE",
                "custom_fields_data": {
                    "class_teacher_of": "Grade 10 - A",
                    "subjects": "Mathematics, Science",
                },
            },
        )
        if not created.user_id:
            created.user = user
            created.save(update_fields=["user"])
        return created

    if org:
        return Teacher.objects.filter(organization=org).first() or Teacher.objects.first()
    return Teacher.objects.first()


def _resolve_class_and_section(org: Organization, grade_level: str, section_name: str):
    """Finds or provisions ClassLevel and Section matching student cohort labels cleanly."""
    clean_grade = (grade_level or "Grade 10").strip()
    alt_grade = clean_grade.replace("Grade ", "Class ") if clean_grade.startswith("Grade ") else clean_grade.replace("Class ", "Grade ")
    cls = (
        ClassLevel.objects.filter(organization=org, name__iexact=clean_grade).first()
        or ClassLevel.objects.filter(organization=org, name__iexact=alt_grade).first()
    )
    if not cls:
        cls = ClassLevel.objects.create(organization=org, name=clean_grade, numeric_order=10)

    clean_sec = (section_name or "A").strip()
    alt_sec = f"Section {clean_sec}" if not clean_sec.lower().startswith("section ") else clean_sec.replace("Section ", "").strip()
    sec = (
        Section.objects.filter(organization=org, class_level=cls, name__iexact=clean_sec).first()
        or Section.objects.filter(organization=org, class_level=cls, name__iexact=alt_sec).first()
        or Section.objects.filter(organization=org, name__iexact=clean_sec).first()
        or Section.objects.filter(organization=org, name__iexact=alt_sec).first()
    )
    if not sec:
        sec, _ = Section.objects.get_or_create(
            organization=org,
            name=clean_sec,
            defaults={"class_level": cls},
        )
    return cls, sec


def _compute_grade(marks_obtained: float, max_marks: float) -> str:
    if max_marks <= 0:
        return "B"
    pct = (marks_obtained / max_marks) * 100.0
    if pct >= 90:
        return "A+"
    if pct >= 80:
        return "A"
    if pct >= 70:
        return "B+"
    if pct >= 60:
        return "B"
    if pct >= 50:
        return "C"
    if pct >= 40:
        return "D"
    return "E"


def _to_hw_summary(hw: HomeworkAssignment, org: Organization) -> TeacherHomeworkSummaryType:
    cohort_total = Student.objects.filter(
        organization=org, grade_level__iexact=hw.grade_level
    ).count()
    subs = HomeworkSubmission.objects.filter(assignment=hw)
    submitted_count = subs.filter(status__in=["SUBMITTED", "GRADED"]).count()
    graded_count = subs.filter(status="GRADED").count()
    return TeacherHomeworkSummaryType(
        id=strawberry.ID(str(hw.id)),
        subject_name=hw.subject_name,
        title=hw.title,
        description=hw.description,
        grade_level=hw.grade_level,
        section=hw.section,
        teacher_name=hw.teacher_name,
        assigned_date=hw.assigned_date.isoformat(),
        due_date=hw.due_date.isoformat(),
        max_marks=hw.max_marks,
        attachment_url=hw.attachment_url,
        status=hw.status,
        total_students=cohort_total,
        submitted_count=submitted_count,
        graded_count=graded_count,
    )


def _teacher_schedule_qs(teacher: Teacher):
    qs = StudentTimetableSlot.objects.filter(organization=teacher.organization, is_break=False)
    last_name = (teacher.last_name or "").strip()
    if last_name:
        matched = qs.filter(Q(teacher_name__icontains=last_name) | Q(teacher_name__icontains=teacher.first_name))
        if matched.exists():
            return matched
    return qs


@strawberry.type
class TeacherPortalQuery:
    @strawberry.field(description="Returns the Teacher profile for the authenticated faculty or admin preview")
    def my_teacher_profile(
        self, info: Info, teacher_id: Optional[strawberry.ID] = None
    ) -> Optional[TeacherType]:
        user = _get_request_user(info)
        return _resolve_teacher_for_user(user, teacher_id)

    @strawberry.field(description="Returns aggregated Teacher Portal dashboard metrics and today's schedule")
    def teacher_portal_dashboard(
        self, info: Info, teacher_id: Optional[strawberry.ID] = None
    ) -> TeacherPortalDashboardType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user, teacher_id)
        if not teacher:
            return TeacherPortalDashboardType(
                teacher=None,
                organization=None,
                assigned_classes_count=0,
                total_students_count=0,
                today_periods_count=0,
                active_homework_count=0,
                pending_grading_count=0,
                pending_student_leaves_count=0,
                today_staff_status="NOT_MARKED",
                my_attendance_rate=100.0,
                today_schedule=[],
                pinned_notices=[],
            )

        org = teacher.organization
        students = Student.objects.filter(organization=org, status="ACTIVE")
        cohorts = {(s.grade_level, s.section) for s in students}
        total_students = students.count()

        weekday_codes = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "MON"]
        today_code = weekday_codes[date.today().weekday()]
        schedule_qs = _teacher_schedule_qs(teacher)
        today_slots = list(schedule_qs.filter(day_of_week=today_code).order_by("period_number"))
        if not today_slots:
            today_slots = list(schedule_qs.filter(day_of_week="MON").order_by("period_number"))

        hws = HomeworkAssignment.objects.filter(organization=org, status="ACTIVE")
        pending_grading = HomeworkSubmission.objects.filter(
            assignment__organization=org, status="SUBMITTED"
        ).count()
        pending_student_leaves = StudentLeaveRequest.objects.filter(
            organization=org, status="PENDING"
        ).count()

        today_att = StaffAttendance.objects.filter(
            organization=org, teacher=teacher, date=date.today()
        ).first()
        staff_atts = StaffAttendance.objects.filter(organization=org, teacher=teacher)
        total_att = staff_atts.count()
        present_att = staff_atts.filter(status__in=["PRESENT", "HALF_DAY"]).count()
        att_rate = round((present_att / total_att) * 100.0, 1) if total_att else 100.0

        notices = list(
            CampusNotice.objects.filter(organization=org).order_by("-is_pinned", "-published_at")[:5]
        )

        return TeacherPortalDashboardType(
            teacher=teacher,
            organization=org,
            assigned_classes_count=len(cohorts),
            total_students_count=total_students,
            today_periods_count=len([s for s in today_slots if not s.is_break]),
            active_homework_count=hws.count(),
            pending_grading_count=pending_grading,
            pending_student_leaves_count=pending_student_leaves,
            today_staff_status=today_att.status if today_att else "NOT_MARKED",
            my_attendance_rate=att_rate,
            today_schedule=today_slots,
            pinned_notices=notices,
        )

    @strawberry.field(description="Returns class/section cohorts assigned in the organization")
    def teacher_class_cohorts(self, info: Info) -> list[TeacherClassCohortType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        students = Student.objects.filter(organization=teacher.organization, status="ACTIVE")
        grouped: dict[tuple[str, str], int] = {}
        for s in students:
            key = (s.grade_level or "Grade 10", s.section or "A")
            grouped[key] = grouped.get(key, 0) + 1

        slots = StudentTimetableSlot.objects.filter(organization=teacher.organization, is_break=False)
        subjects = sorted({sl.subject_name for sl in slots if sl.subject_name})
        summary = ", ".join(subjects[:4]) if subjects else "Core Curriculum Subjects"

        return [
            TeacherClassCohortType(
                grade_level=g,
                section=sec,
                student_count=cnt,
                subjects_summary=summary,
            )
            for (g, sec), cnt in sorted(grouped.items())
        ]

    @strawberry.field(description="Returns student roster filtered by grade level and section")
    def teacher_class_students(
        self,
        info: Info,
        grade_level: Optional[str] = None,
        section: Optional[str] = None,
    ) -> list[StudentType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = Student.objects.filter(organization=teacher.organization)
        if grade_level:
            qs = qs.filter(grade_level__iexact=grade_level)
        if section:
            qs = qs.filter(section__iexact=section)
        return list(qs.order_by("grade_level", "section", "roll_number", "first_name"))

    @strawberry.field(description="Returns teacher timetable slots across weekdays")
    def teacher_timetable(
        self, info: Info, day_of_week: Optional[str] = None
    ) -> list[StudentTimetableSlotType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = _teacher_schedule_qs(teacher)
        if day_of_week:
            qs = qs.filter(day_of_week=day_of_week.upper())
        return list(qs.order_by("day_of_week", "period_number"))

    @strawberry.field(description="Returns homework assignments managed by faculty with submission counts")
    def teacher_homework_list(
        self, info: Info, grade_level: Optional[str] = None
    ) -> list[TeacherHomeworkSummaryType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = HomeworkAssignment.objects.filter(organization=teacher.organization)
        if grade_level:
            qs = qs.filter(grade_level__iexact=grade_level)
        return [_to_hw_summary(hw, teacher.organization) for hw in qs.order_by("-assigned_date", "-id")]

    @strawberry.field(description="Returns student submissions for a given homework assignment")
    def teacher_homework_submissions(
        self, info: Info, assignment_id: strawberry.ID
    ) -> list[TeacherSubmissionItemType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        hw = HomeworkAssignment.objects.filter(id=assignment_id, organization=teacher.organization).first()
        if not hw:
            return []
        students = Student.objects.filter(
            organization=teacher.organization, grade_level__iexact=hw.grade_level
        ).order_by("roll_number", "first_name")
        sub_map = {
            sub.student_id: sub
            for sub in HomeworkSubmission.objects.filter(assignment=hw)
        }
        rows: list[TeacherSubmissionItemType] = []
        for st in students:
            sub = sub_map.get(st.id)
            rows.append(
                TeacherSubmissionItemType(
                    submission_id=strawberry.ID(str(sub.id)) if sub else None,
                    assignment_id=strawberry.ID(str(hw.id)),
                    student_id=strawberry.ID(str(st.id)),
                    student_name=st.full_name,
                    admission_number=st.admission_number,
                    roll_number=st.roll_number or "",
                    submitted_text=sub.submitted_text if sub else "",
                    attachment_url=sub.attachment_url if sub else "",
                    status=sub.status if sub else "PENDING",
                    marks_obtained=sub.marks_obtained if sub else None,
                    teacher_feedback=sub.teacher_feedback if sub else "",
                    submitted_at=sub.submitted_at.isoformat() if sub else "",
                )
            )
        return rows

    @strawberry.field(description="Returns attendance sheet for a class/section on a specific date")
    def teacher_class_attendance(
        self,
        info: Info,
        grade_level: str,
        section: str,
        date_str: Optional[str] = None,
    ) -> list[TeacherStudentAttendanceRowType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        target_date = date.fromisoformat(date_str) if date_str else date.today()
        students = Student.objects.filter(
            organization=teacher.organization,
            grade_level__iexact=grade_level,
            section__iexact=section,
        ).order_by("roll_number", "first_name")

        att_map = {
            a.student_id: a
            for a in StudentAttendance.objects.filter(
                organization=teacher.organization,
                date=target_date,
                student__in=students,
            )
        }
        return [
            TeacherStudentAttendanceRowType(
                student_id=strawberry.ID(str(st.id)),
                admission_number=st.admission_number,
                roll_number=st.roll_number or "",
                student_name=st.full_name,
                grade_level=st.grade_level,
                section=st.section,
                date=target_date.isoformat(),
                status=att_map[st.id].status if st.id in att_map else "PRESENT",
                remarks=att_map[st.id].remarks if st.id in att_map else "",
            )
            for st in students
        ]

    @strawberry.field(description="Returns student leave requests awaiting or reviewed by faculty")
    def teacher_student_leave_requests(
        self, info: Info, status: Optional[str] = None
    ) -> list[StudentLeaveRequestType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = StudentLeaveRequest.objects.select_related("student").filter(
            organization=teacher.organization
        )
        if status and status.upper() != "ALL":
            qs = qs.filter(status=status.upper())
        return list(qs.order_by("-created_at"))

    @strawberry.field(description="Returns own StaffAttendance records for the teacher")
    def my_teacher_staff_attendance(self, info: Info) -> list[StaffAttendanceType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        return list(
            StaffAttendance.objects.select_related("teacher", "shift")
            .filter(organization=teacher.organization, teacher=teacher)
            .order_by("-date")[:60]
        )

    @strawberry.field(description="Returns own LeaveRequest applications submitted by the teacher")
    def my_teacher_leave_requests(self, info: Info) -> list[LeaveRequestType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        return list(
            LeaveRequest.objects.select_related("teacher")
            .filter(organization=teacher.organization, teacher=teacher)
            .order_by("-from_date", "-created_at")
        )

    @strawberry.field(description="Returns student exam results / marks sheet entries for faculty grading")
    def teacher_exam_results(
        self,
        info: Info,
        exam_name: Optional[str] = None,
        subject_name: Optional[str] = None,
        grade_level: Optional[str] = None,
    ) -> list[TeacherExamEntryRowType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = ExamResult.objects.select_related("student").filter(organization=teacher.organization)
        if exam_name:
            qs = qs.filter(exam_name__iexact=exam_name)
        if subject_name:
            qs = qs.filter(subject_name__iexact=subject_name)
        if grade_level:
            qs = qs.filter(student__grade_level__iexact=grade_level)
        return [
            TeacherExamEntryRowType(
                id=strawberry.ID(str(r.id)),
                student_id=strawberry.ID(str(r.student_id)),
                student_name=r.student.full_name,
                admission_number=r.student.admission_number,
                roll_number=r.student.roll_number or "",
                exam_name=r.exam_name,
                subject_code=r.subject_code,
                subject_name=r.subject_name,
                exam_date=r.exam_date.isoformat(),
                max_marks=r.max_marks,
                marks_obtained=r.marks_obtained,
                grade=r.grade,
                remarks=r.remarks,
                room_number=r.room_number,
                is_published=r.is_published,
            )
            for r in qs.order_by("-exam_date", "student__roll_number", "subject_name")
        ]

    @strawberry.field(description="Returns study materials managed by faculty in the organization")
    def teacher_study_materials(self, info: Info, subject_name: Optional[str] = None) -> list[StudyMaterialType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = StudyMaterial.objects.filter(organization=teacher.organization)
        if subject_name:
            qs = qs.filter(subject_name__iexact=subject_name)
        return list(qs.order_by("-created_at"))

    @strawberry.field(description="Returns syllabus lesson plan units for the organization")
    def teacher_lesson_plans(self, info: Info, subject_name: Optional[str] = None) -> list[LessonPlanType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = LessonPlan.objects.filter(organization=teacher.organization)
        if subject_name:
            qs = qs.filter(subject_name__iexact=subject_name)
        return list(qs.order_by("subject_name", "unit_number", "id"))

    @strawberry.field(description="Returns student doubts and faculty portal inbox messages")
    def teacher_messages(self, info: Info, status: Optional[str] = None) -> list[PortalMessageType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        qs = PortalMessage.objects.select_related("student", "teacher").filter(organization=teacher.organization)
        if status and status.upper() != "ALL":
            qs = qs.filter(status=status.upper())
        return list(qs.order_by("-created_at"))

    @strawberry.field(description="Returns student certificate/document requests awaiting review")
    def teacher_document_requests(self, info: Info) -> list[DocumentRequestType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        return list(DocumentRequest.objects.select_related("student").filter(organization=teacher.organization).order_by("-created_at"))

    @strawberry.field(description="Returns monthly payslips for the signed-in teacher/faculty")
    def my_teacher_payslips(self, info: Info) -> list[TeacherPayslipType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            return []
        return list(TeacherPayslip.objects.filter(organization=teacher.organization, teacher=teacher).order_by("-pay_date"))


@strawberry.type
class TeacherPortalMutation:
    @strawberry.mutation(description="Allows a teacher to update their contact info and address")
    def update_my_teacher_contact(
        self,
        info: Info,
        phone_number: Optional[str] = None,
        emergency_contact: Optional[str] = None,
        address: Optional[str] = None,
    ) -> Optional[TeacherType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found for this account.")
        if phone_number is not None:
            teacher.phone_number = phone_number
        if emergency_contact is not None:
            teacher.emergency_contact = emergency_contact
        if address is not None:
            teacher.address = address
        teacher.save()
        return teacher

    @strawberry.mutation(description="Self-service daily Clock In / Clock Out for teacher staff attendance")
    def clock_in_out_teacher(
        self,
        info: Info,
        action: str = "CLOCK_IN",
        remarks: Optional[str] = None,
    ) -> StaffAttendanceType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found for this account.")
        now_time = timezone.localtime().time().replace(microsecond=0)
        today = date.today()
        att, created = StaffAttendance.objects.get_or_create(
            organization=teacher.organization,
            teacher=teacher,
            date=today,
            defaults={
                "status": "PRESENT",
                "in_time": now_time,
                "remarks": remarks or "Punched in via Teacher Portal",
            },
        )
        if action.upper() == "CLOCK_OUT":
            att.out_time = now_time
            if not att.in_time:
                att.in_time = now_time
            if remarks:
                att.remarks = remarks
            att.save()
        elif not created and not att.in_time:
            att.in_time = now_time
            att.status = "PRESENT"
            att.save()
        return att

    @strawberry.mutation(description="Teacher assigns new homework to a class/section")
    def create_teacher_homework(
        self,
        info: Info,
        subject_name: str,
        title: str,
        description: str = "",
        grade_level: str = "Grade 10",
        section: str = "A",
        due_date: Optional[str] = None,
        max_marks: int = 20,
        attachment_url: str = "",
    ) -> TeacherHomeworkSummaryType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found for this account.")
        target_due = date.fromisoformat(due_date) if due_date else date.today()
        hw = HomeworkAssignment.objects.create(
            organization=teacher.organization,
            grade_level=grade_level,
            section=section,
            subject_name=subject_name,
            title=title,
            description=description,
            teacher_name=teacher.full_name,
            assigned_date=date.today(),
            due_date=target_due,
            max_marks=max_marks,
            attachment_url=attachment_url,
            status="ACTIVE",
        )
        return _to_hw_summary(hw, teacher.organization)

    @strawberry.mutation(description="Teacher grades a student's homework submission")
    def grade_homework_submission(
        self,
        info: Info,
        assignment_id: strawberry.ID,
        student_id: strawberry.ID,
        marks_obtained: float,
        teacher_feedback: str = "",
    ) -> TeacherSubmissionItemType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found for this account.")
        hw = HomeworkAssignment.objects.get(id=assignment_id, organization=teacher.organization)
        st = Student.objects.get(id=student_id, organization=teacher.organization)
        sub, _ = HomeworkSubmission.objects.get_or_create(
            assignment=hw,
            student=st,
            defaults={"submitted_text": "Evaluated in class"},
        )
        sub.marks_obtained = marks_obtained
        sub.teacher_feedback = teacher_feedback
        sub.status = "GRADED"
        sub.save()
        return TeacherSubmissionItemType(
            submission_id=strawberry.ID(str(sub.id)),
            assignment_id=strawberry.ID(str(hw.id)),
            student_id=strawberry.ID(str(st.id)),
            student_name=st.full_name,
            admission_number=st.admission_number,
            roll_number=st.roll_number or "",
            submitted_text=sub.submitted_text,
            attachment_url=sub.attachment_url,
            status=sub.status,
            marks_obtained=sub.marks_obtained,
            teacher_feedback=sub.teacher_feedback,
            submitted_at=sub.submitted_at.isoformat(),
        )

    @strawberry.mutation(description="Teacher bulk-saves daily attendance for students in a class & section")
    def save_class_student_attendance(
        self,
        info: Info,
        grade_level: str,
        section: str,
        date_str: str,
        entries_json: str,
    ) -> list[TeacherStudentAttendanceRowType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found for this account.")
        org = teacher.organization
        target_date = date.fromisoformat(date_str)
        cls, sec = _resolve_class_and_section(org, grade_level, section)
        entries = json.loads(entries_json or "[]")
        rows: list[TeacherStudentAttendanceRowType] = []

        for entry in entries:
            sid = entry.get("studentId")
            st = Student.objects.filter(id=sid, organization=org).first()
            if not st:
                continue
            status_val = (entry.get("status") or "PRESENT").upper()
            remarks_val = entry.get("remarks") or ""
            att, _ = StudentAttendance.objects.update_or_create(
                organization=org,
                student=st,
                date=target_date,
                defaults={
                    "class_level": cls,
                    "section": sec,
                    "status": status_val,
                    "remarks": remarks_val,
                },
            )
            rows.append(
                TeacherStudentAttendanceRowType(
                    student_id=strawberry.ID(str(st.id)),
                    admission_number=st.admission_number,
                    roll_number=st.roll_number or "",
                    student_name=st.full_name,
                    grade_level=st.grade_level,
                    section=st.section,
                    date=target_date.isoformat(),
                    status=att.status,
                    remarks=att.remarks,
                )
            )
        return rows

    @strawberry.mutation(description="Teacher approves or rejects a student leave request")
    def review_student_leave(
        self,
        info: Info,
        leave_id: strawberry.ID,
        status: str,
        reviewer_remarks: str = "",
    ) -> Optional[StudentLeaveRequestType]:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        req = StudentLeaveRequest.objects.select_related("student").filter(
            id=leave_id, organization=teacher.organization
        ).first()
        if not req:
            raise Exception("Student leave request not found.")
        req.status = status.upper()
        req.reviewer_remarks = reviewer_remarks or f"Reviewed by {teacher.full_name}"
        req.save(update_fields=["status", "reviewer_remarks", "updated_at"])
        return req

    @strawberry.mutation(description="Teacher submits a faculty leave request to Administration")
    def apply_teacher_leave(
        self,
        info: Info,
        leave_type: str,
        from_date: str,
        to_date: str,
        days_count: Optional[float] = 1.0,
        reason: str = "",
    ) -> LeaveRequestType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        return LeaveRequest.objects.create(
            organization=teacher.organization,
            teacher=teacher,
            leave_type=leave_type.upper(),
            from_date=date.fromisoformat(from_date),
            to_date=date.fromisoformat(to_date),
            days_count=days_count or 1.0,
            reason=reason,
            status="PENDING",
        )

    @strawberry.mutation(description="Teacher records or updates a student's exam mark and optional report card publication")
    def save_student_exam_mark(
        self,
        info: Info,
        student_id: strawberry.ID,
        exam_name: str,
        subject_code: str,
        subject_name: str,
        exam_date: str,
        max_marks: float = 100.0,
        marks_obtained: float = 0.0,
        grade: str = "",
        remarks: str = "",
        room_number: str = "Hall A",
        is_published: bool = True,
    ) -> TeacherExamEntryRowType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        st = Student.objects.get(id=student_id, organization=teacher.organization)
        final_grade = grade.strip() or _compute_grade(marks_obtained, max_marks)
        res, _ = ExamResult.objects.update_or_create(
            organization=teacher.organization,
            student=st,
            exam_name=exam_name,
            subject_code=subject_code,
            defaults={
                "subject_name": subject_name,
                "exam_date": date.fromisoformat(exam_date),
                "max_marks": max_marks,
                "marks_obtained": marks_obtained,
                "grade": final_grade,
                "remarks": remarks,
                "room_number": room_number,
                "is_published": is_published,
            },
        )
        return TeacherExamEntryRowType(
            id=strawberry.ID(str(res.id)),
            student_id=strawberry.ID(str(res.student_id)),
            student_name=st.full_name,
            admission_number=st.admission_number,
            roll_number=st.roll_number or "",
            exam_name=res.exam_name,
            subject_code=res.subject_code,
            subject_name=res.subject_name,
            exam_date=res.exam_date.isoformat(),
            max_marks=res.max_marks,
            marks_obtained=res.marks_obtained,
            grade=res.grade,
            remarks=res.remarks,
            room_number=res.room_number,
            is_published=res.is_published,
        )

    @strawberry.mutation(description="Teacher publishes a campus circular or class announcement")
    def create_teacher_notice(
        self,
        info: Info,
        title: str,
        content: str,
        category: str = "GENERAL",
        target_audience: str = "STUDENTS",
        is_pinned: bool = False,
    ) -> CampusNoticeType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        return CampusNotice.objects.create(
            organization=teacher.organization,
            title=title,
            content=content,
            category=category.upper(),
            target_audience=target_audience.upper(),
            published_by=teacher.full_name,
            is_pinned=is_pinned,
        )

    @strawberry.mutation(description="Teacher publishes study material, lecture notes, slides, or video link")
    def create_study_material(
        self,
        info: Info,
        subject_name: str,
        title: str,
        description: str = "",
        material_type: str = "NOTES",
        grade_level: str = "Grade 10",
        section: str = "A",
        resource_url: str = "",
    ) -> StudyMaterialType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        return StudyMaterial.objects.create(
            organization=teacher.organization,
            grade_level=grade_level,
            section=section,
            subject_name=subject_name,
            title=title,
            description=description,
            material_type=material_type.upper(),
            resource_url=resource_url,
            uploaded_by=teacher.full_name,
            is_published=True,
        )

    @strawberry.mutation(description="Teacher deletes a study material")
    def delete_study_material(self, info: Info, material_id: strawberry.ID) -> bool:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        deleted, _ = StudyMaterial.objects.filter(id=material_id, organization=teacher.organization).delete()
        return deleted > 0

    @strawberry.mutation(description="Teacher creates or updates syllabus lesson plan unit progress")
    def save_lesson_plan(
        self,
        info: Info,
        subject_name: str,
        unit_number: int,
        unit_title: str,
        topics_summary: str = "",
        grade_level: str = "Grade 10",
        section: str = "A",
        target_date: Optional[str] = None,
        completion_pct: int = 0,
        status: str = "PLANNED",
        plan_id: Optional[strawberry.ID] = None,
    ) -> LessonPlanType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        t_date = date.fromisoformat(target_date) if target_date else date.today()
        pct = max(0, min(100, int(completion_pct)))
        final_status = "COMPLETED" if pct >= 100 else (status.upper() if pct == 0 else "IN_PROGRESS")
        if plan_id:
            lp = LessonPlan.objects.get(id=plan_id, organization=teacher.organization)
            lp.subject_name = subject_name
            lp.unit_number = unit_number
            lp.unit_title = unit_title
            lp.topics_summary = topics_summary
            lp.grade_level = grade_level
            lp.section = section
            lp.target_date = t_date
            lp.completion_pct = pct
            lp.status = final_status
            lp.teacher_name = teacher.full_name
            lp.save()
            return lp
        return LessonPlan.objects.create(
            organization=teacher.organization,
            grade_level=grade_level,
            section=section,
            subject_name=subject_name,
            unit_number=unit_number,
            unit_title=unit_title,
            topics_summary=topics_summary,
            target_date=t_date,
            completion_pct=pct,
            status=final_status,
            teacher_name=teacher.full_name,
        )

    @strawberry.mutation(description="Teacher replies to a student doubt / portal message")
    def reply_portal_message(
        self,
        info: Info,
        message_id: strawberry.ID,
        reply_body: str,
    ) -> PortalMessageType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        msg = PortalMessage.objects.select_related("student", "teacher").get(
            id=message_id, organization=teacher.organization
        )
        msg.reply_body = reply_body.strip()
        msg.replied_by = teacher.full_name
        msg.replied_at = timezone.now()
        msg.teacher = teacher
        msg.status = "REPLIED"
        msg.save()
        return msg

    @strawberry.mutation(description="Teacher/Coordinator approves or issues a student document request")
    def review_document_request(
        self,
        info: Info,
        request_id: strawberry.ID,
        status: str,
        remarks: str = "",
    ) -> DocumentRequestType:
        user = _get_request_user(info)
        teacher = _resolve_teacher_for_user(user)
        if not teacher:
            raise Exception("Teacher profile not found.")
        req = DocumentRequest.objects.select_related("student").get(
            id=request_id, organization=teacher.organization
        )
        req.status = status.upper()
        req.remarks = remarks or f"Reviewed by {teacher.full_name}"
        if req.status == "ISSUED":
            if not req.issue_code:
                req.issue_code = f"CERT-{req.organization_id}-{req.id:05d}"
            req.issued_by = teacher.full_name
            req.issued_at = timezone.now()
        req.save()
        return req
