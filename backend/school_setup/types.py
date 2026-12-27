from typing import Optional, List
import strawberry
from strawberry import auto
import strawberry_django

from master.types import OrganizationType, TeacherType, StudentType
from .models import (
    AcademicSession, Campus, ClassLevel, Section, Shift, ClassSectionMapping, NumberSeries, WorkingDaysConfig, Holiday, CalendarEvent,
    Room, House, SubjectCategory, Subject, SubjectMapping, CurriculumTemplate, CurriculumTemplateSubject, AcademicStream, PromotionLog,
    StaffAttendance, StudentAttendance, LeaveRequest
)


@strawberry_django.type(AcademicSession)
class AcademicSessionType:
    id: auto
    name: auto
    code: auto
    start_date: auto
    end_date: auto
    status: auto
    is_current: auto
    is_archived: auto
    description: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry_django.type(Campus)
class CampusType:
    id: auto
    name: auto
    code: auto
    description: auto
    display_order: auto
    is_main: auto
    address: auto
    phone: auto
    email: auto
    is_active: auto
    is_archived: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry_django.type(ClassLevel)
class ClassLevelType:
    id: auto
    name: auto
    short_name: auto
    code: auto
    class_group: auto
    display_order: auto
    order_index: auto
    status: auto
    is_active: auto
    is_archived: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def sections_count(self, root: ClassLevel) -> int:
        return root.sections.count()


@strawberry_django.type(Section)
class SectionType:
    id: auto
    name: auto
    display_order: auto
    status: auto
    capacity: auto
    is_active: auto
    is_archived: auto
    class_level: Optional[ClassLevelType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry_django.type(Shift)
class ShiftType:
    id: auto
    name: auto
    code: auto
    shift_type: auto
    start_time: auto
    end_time: auto
    late_threshold: auto
    status: auto
    display_order: auto
    is_active: auto
    is_archived: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def start_time_str(self) -> str:
        return self.start_time_str

    @strawberry.field
    def end_time_str(self) -> str:
        return self.end_time_str

    @strawberry.field
    def late_threshold_str(self) -> str:
        return self.late_threshold_str

    @strawberry.field
    def hours_display(self) -> str:
        return self.hours_display


@strawberry_django.type(ClassSectionMapping)
class ClassSectionMappingType:
    id: auto
    campus: Optional[CampusType]
    academic_session: Optional[AcademicSessionType]
    shift: Optional[ShiftType]
    class_level: ClassLevelType
    section: SectionType
    is_active: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry_django.type(NumberSeries)
class NumberSeriesType:
    id: auto
    name: auto
    code: auto
    prefix: auto
    suffix: auto
    padding_digits: auto
    reset_rule: auto
    campus_code_preview: auto
    session_preview: auto
    include_campus: auto
    include_session: auto
    include_financial_year: auto
    current_sequence: auto
    is_archived: auto
    display_order: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def live_preview(self, root: NumberSeries) -> str:
        return root.generate_preview()


@strawberry_django.type(WorkingDaysConfig)
class WorkingDaysConfigType:
    id: auto
    saturday_rule: auto
    monday_working: auto
    monday_half_day: auto
    monday_half_day_time: auto
    tuesday_working: auto
    tuesday_half_day: auto
    tuesday_half_day_time: auto
    wednesday_working: auto
    wednesday_half_day: auto
    wednesday_half_day_time: auto
    thursday_working: auto
    thursday_half_day: auto
    thursday_half_day_time: auto
    friday_working: auto
    friday_half_day: auto
    friday_half_day_time: auto
    saturday_working: auto
    saturday_half_day: auto
    saturday_half_day_time: auto
    sunday_working: auto
    sunday_half_day: auto
    sunday_half_day_time: auto
    status: auto
    is_archived: auto
    academic_session: AcademicSessionType
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def working_days_summary(self, root: WorkingDaysConfig) -> str:
        return root.working_days_summary

    @strawberry.field
    def total_working_days_count(self, root: WorkingDaysConfig) -> float:
        return root.total_working_days_count


@strawberry_django.type(Holiday)
class HolidayType:
    id: auto
    name: auto
    date: auto
    scope: auto
    is_recurring: auto
    is_optional: auto
    status: auto
    is_archived: auto
    description: auto
    academic_session: Optional[AcademicSessionType]
    campus: Optional[CampusType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def day_of_week(self, root: Holiday) -> str:
        return root.day_of_week

    @strawberry.field
    def formatted_date(self, root: Holiday) -> str:
        return root.date.strftime("%d/%m/%Y") if root.date else ""


@strawberry.input
class HolidayInput:
    id: Optional[strawberry.ID] = None
    name: str
    date: str
    scope: Optional[str] = "SCHOOL"
    is_recurring: Optional[bool] = False
    is_optional: Optional[bool] = False
    status: Optional[str] = "ACTIVE"
    is_archived: Optional[bool] = False
    description: Optional[str] = None
    academic_session_id: Optional[strawberry.ID] = None
    campus_id: Optional[strawberry.ID] = None
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(CalendarEvent)
class CalendarEventType:
    id: auto
    title: auto
    description: auto
    event_type: auto
    start_date: auto
    end_date: auto
    is_all_day: auto
    start_time: auto
    end_time: auto
    audience: auto
    status: auto
    location: auto
    is_archived: auto
    organization: Optional[OrganizationType]
    academic_session: Optional[AcademicSessionType]
    campus: Optional[CampusType]
    class_level: Optional[ClassLevelType]
    section: Optional[SectionType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def formatted_start_date(self, root: CalendarEvent) -> str:
        return root.formatted_start_date

    @strawberry.field
    def formatted_end_date(self, root: CalendarEvent) -> str:
        return root.formatted_end_date

    @strawberry.field
    def start_time_str(self, root: CalendarEvent) -> str:
        return root.start_time_str

    @strawberry.field
    def end_time_str(self, root: CalendarEvent) -> str:
        return root.end_time_str

    @strawberry.field
    def day_of_week(self, root: CalendarEvent) -> str:
        return root.day_of_week


@strawberry.input
class CalendarEventInput:
    id: Optional[strawberry.ID] = None
    title: str
    description: Optional[str] = None
    event_type: Optional[str] = "EVENT"
    start_date: str
    end_date: str
    is_all_day: Optional[bool] = True
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    audience: Optional[str] = "ALL_SCHOOL"
    status: Optional[str] = "DRAFT"
    location: Optional[str] = None
    is_archived: Optional[bool] = False
    academic_session_id: Optional[strawberry.ID] = None
    campus_id: Optional[strawberry.ID] = None
    class_level_id: Optional[strawberry.ID] = None
    section_id: Optional[strawberry.ID] = None
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(Room)
class RoomType:
    id: auto
    number: auto
    name: auto
    room_type: auto
    capacity: auto
    status: auto
    is_active: auto
    is_archived: auto
    campus: Optional[CampusType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class RoomInput:
    id: Optional[strawberry.ID] = None
    number: str
    name: str
    room_type: Optional[str] = "Classroom"
    capacity: Optional[int] = 40
    status: Optional[str] = "ACTIVE"
    campus_id: Optional[strawberry.ID] = None
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(House)
class HouseType:
    id: auto
    name: auto
    color: auto
    mentor: auto
    status: auto
    is_active: auto
    is_archived: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class HouseInput:
    id: Optional[strawberry.ID] = None
    name: str
    color: Optional[str] = "#2563eb"
    mentor: Optional[str] = None
    status: Optional[str] = "ACTIVE"
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(SubjectCategory)
class SubjectCategoryType:
    id: auto
    name: auto
    code: auto
    description: auto
    display_order: auto
    is_active: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class SubjectCategoryInput:
    id: Optional[strawberry.ID] = None
    name: str
    code: str
    description: Optional[str] = None
    display_order: Optional[int] = 1
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(Subject)
class SubjectType:
    id: auto
    code: auto
    name: auto
    short_name: auto
    category: auto
    status: auto
    description: auto
    display_order: auto
    is_active: auto
    is_archived: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class SubjectInput:
    id: Optional[strawberry.ID] = None
    code: str
    name: str
    short_name: Optional[str] = None
    category: Optional[str] = "Core"
    status: Optional[str] = "ACTIVE"
    description: Optional[str] = None
    display_order: Optional[int] = 1
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(SubjectMapping)
class SubjectMappingType:
    id: auto
    weekly_periods: auto
    category: auto
    include_in_exam: auto
    assessment_type: auto
    is_extra: auto
    is_active: auto
    academic_session: Optional[AcademicSessionType]
    campus: Optional[CampusType]
    shift: Optional[ShiftType]
    class_level: Optional[ClassLevelType]
    section: Optional[SectionType]
    subject: Optional[SubjectType]
    teacher: Optional[TeacherType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class SubjectMappingInput:
    id: Optional[strawberry.ID] = None
    academic_session_id: strawberry.ID
    campus_id: strawberry.ID
    class_level_id: strawberry.ID
    subject_id: strawberry.ID
    shift_id: Optional[strawberry.ID] = None
    section_id: Optional[strawberry.ID] = None
    teacher_id: Optional[strawberry.ID] = None
    weekly_periods: Optional[int] = 4
    category: Optional[str] = "Core"
    include_in_exam: Optional[bool] = True
    assessment_type: Optional[str] = "Theory"
    is_extra: Optional[bool] = False
    is_active: Optional[bool] = True
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(CurriculumTemplateSubject)
class CurriculumTemplateSubjectType:
    id: auto
    subject_code: auto
    subject_name: auto
    teacher_rule: auto
    weekly_periods: auto
    category: auto
    include_in_exam: auto
    assessment_type: auto
    order: auto
    subject: Optional[SubjectType]
    created_at: auto
    updated_at: auto


@strawberry_django.type(CurriculumTemplate)
class CurriculumTemplateType:
    id: auto
    code: auto
    name: auto
    board: auto
    class_name: auto
    version: auto
    description: auto
    status: auto
    is_active: auto
    is_archived: auto
    class_level: Optional[ClassLevelType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def subjects(self, root: CurriculumTemplate) -> list[CurriculumTemplateSubjectType]:
        return list(root.template_subjects.all().order_by("order", "created_at"))

    @strawberry.field
    def subjects_count(self, root: CurriculumTemplate) -> int:
        return root.template_subjects.count()


@strawberry.input
class CurriculumTemplateSubjectInput:
    id: Optional[strawberry.ID] = None
    subject_id: Optional[strawberry.ID] = None
    subject_code: str
    subject_name: str
    teacher_rule: Optional[str] = "Auto on apply"
    weekly_periods: Optional[int] = 4
    category: Optional[str] = "Core"
    include_in_exam: Optional[bool] = True
    assessment_type: Optional[str] = "Theory"
    order: Optional[int] = 1


@strawberry.input
class CurriculumTemplateInput:
    id: Optional[strawberry.ID] = None
    code: str
    name: str
    board: Optional[str] = "CBSE"
    class_name: Optional[str] = "Any class"
    class_level_id: Optional[strawberry.ID] = None
    version: Optional[str] = "v1.0"
    description: Optional[str] = None
    status: Optional[str] = "ACTIVE"
    organization_id: Optional[strawberry.ID] = None
    subjects: Optional[list[CurriculumTemplateSubjectInput]] = None


@strawberry_django.type(AcademicStream)
class AcademicStreamType:
    id: auto
    code: auto
    name: auto
    description: auto
    display_order: auto
    is_active: auto
    is_archived: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class AcademicStreamInput:
    id: Optional[strawberry.ID] = None
    code: str
    name: str
    description: Optional[str] = None
    display_order: Optional[int] = 1
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(PromotionLog)
class PromotionLogType:
    id: auto
    source_class: auto
    target_class: auto
    status: auto
    summary: auto
    records_promoted: auto
    from_session: Optional[AcademicSessionType]
    to_session: Optional[AcademicSessionType]
    organization: Optional[OrganizationType]
    created_at: auto


@strawberry.input
class RunPromotionInput:
    organization_id: strawberry.ID
    from_session_id: strawberry.ID
    to_session_id: strawberry.ID
    source_class: Optional[str] = "All classes"
    target_class: Optional[str] = "All classes"
    campuses: Optional[list[str]] = None
    copy_subject_mapping: Optional[bool] = True
    copy_teachers: Optional[bool] = True
    copy_bell_schedule: Optional[bool] = False
    copy_examination_structure: Optional[bool] = False
    copy_grading_rules: Optional[bool] = True
    copy_curriculum: Optional[bool] = True
    copy_weekly_periods: Optional[bool] = True
    copy_homework_rules: Optional[bool] = True
    copy_assessment_rules: Optional[bool] = True


@strawberry.type
class PromotionResultType:
    success: bool
    message: str
    records_promoted: int
    log: Optional[PromotionLogType] = None


@strawberry_django.type(StaffAttendance)
class StaffAttendanceType:
    id: auto
    date: auto
    status: auto
    in_time: auto
    out_time: auto
    remarks: auto
    teacher: Optional[TeacherType]
    shift: Optional[ShiftType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class StaffAttendanceInput:
    teacher_id: strawberry.ID
    date: str
    status: str
    in_time: Optional[str] = None
    out_time: Optional[str] = None
    shift_id: Optional[strawberry.ID] = None
    remarks: Optional[str] = ""
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(StudentAttendance)
class StudentAttendanceType:
    id: auto
    date: auto
    status: auto
    remarks: auto
    student: Optional[StudentType]
    class_level: Optional[ClassLevelType]
    section: Optional[SectionType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class StudentAttendanceInput:
    student_id: strawberry.ID
    class_level_id: strawberry.ID
    section_id: strawberry.ID
    date: str
    status: str
    remarks: Optional[str] = ""
    organization_id: Optional[strawberry.ID] = None


@strawberry_django.type(LeaveRequest)
class LeaveRequestType:
    id: auto
    leave_type: auto
    from_date: auto
    to_date: auto
    days_count: auto
    reason: auto
    status: auto
    rejection_reason: auto
    teacher: Optional[TeacherType]
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto


@strawberry.input
class LeaveRequestInput:
    teacher_id: strawberry.ID
    leave_type: str
    from_date: str
    to_date: str
    days_count: Optional[float] = 1.0
    reason: Optional[str] = ""
    organization_id: Optional[strawberry.ID] = None
