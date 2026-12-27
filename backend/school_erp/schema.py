import json
from typing import Optional
import strawberry
from strawberry.types import Info
from django.contrib.auth import authenticate, login as django_login
from master.models import (
    Organization, SystemMenu, MenuAudience, OrganizationType, Country, State, City, MenuGroup, MenuGroupMenu,
    FormFieldConfig, Teacher, Student, OrganizationMenuConfig, DEFAULT_TEACHER_FIELDS, DEFAULT_STUDENT_FIELDS
)
from master.types import (
    OrganizationType as OrgGraphQLType,
    SystemMenuType,
    CountryType,
    StateType,
    CityType,
    MenuGroupType,
    FormFieldConfigType,
    TeacherType,
    StudentType,
)
from school_setup.models import (
    AcademicSession, Campus, ClassLevel, Section, Shift, ClassSectionMapping, NumberSeries, WorkingDaysConfig, Holiday, CalendarEvent,
    Room, House, SubjectCategory, Subject, SubjectMapping, CurriculumTemplate, CurriculumTemplateSubject, AcademicStream, PromotionLog,
    StaffAttendance, StudentAttendance, LeaveRequest
)
from school_setup.types import (
    AcademicSessionType, CampusType, ClassLevelType, SectionType, ShiftType, ClassSectionMappingType, NumberSeriesType, WorkingDaysConfigType, HolidayType, HolidayInput, CalendarEventType, CalendarEventInput,
    RoomType, RoomInput, HouseType, HouseInput, SubjectCategoryType, SubjectCategoryInput, SubjectType, SubjectInput,
    SubjectMappingType, SubjectMappingInput, CurriculumTemplateType, CurriculumTemplateInput, CurriculumTemplateSubjectType, CurriculumTemplateSubjectInput,
    AcademicStreamType, AcademicStreamInput, PromotionLogType, RunPromotionInput, PromotionResultType,
    StaffAttendanceType, StaffAttendanceInput, StudentAttendanceType, StudentAttendanceInput, LeaveRequestType, LeaveRequestInput
)
from accounts.models import Role, RoleMenuPermission, User
from accounts.types import (
    RoleType,
    RoleMenuPermissionType,
    UserPermissionItemType,
    UserType,
    PermissionItemType,
    PermissionCategoryType,
)
from accounts.jwt_utils import generate_jwt_token, get_user_from_jwt
from student_portal.graphql_api import StudentPortalQuery, StudentPortalMutation
from teacher_portal.graphql_api import TeacherPortalQuery, TeacherPortalMutation


def _ensure_student_portal_user(
    student: Student,
    portal_password: Optional[str] = None,
    update_password: bool = False,
):
    """Creates or updates an active Student Portal `accounts.User` linked to `student.user`."""
    org = student.organization
    student_role = Role.objects.filter(organization=org, name__icontains="student").first()
    if not student_role:
        student_role = Role.objects.create(
            organization=org,
            name="Student",
            description="Student & Scholar Self-Service Portal Role",
            is_system_role=True,
        )
        for m in SystemMenu.objects.filter(permission_code__startswith="student_portal."):
            RoleMenuPermission.objects.get_or_create(
                role=student_role,
                menu=m,
                defaults={
                    "can_view": True,
                    "can_create": True,
                    "can_edit": True,
                    "can_delete": False,
                    "can_export": True,
                },
            )

    clean_pwd = (portal_password or "").strip() or "student123"
    if student.user_id and student.user:
        u = student.user
        changed_fields = []
        if student.organization_id and u.organization_id != student.organization_id:
            u.organization = student.organization
            changed_fields.append("organization")
        if student_role and not u.role_id:
            u.role = student_role
            changed_fields.append("role")
        if update_password:
            u.set_password(clean_pwd)
            changed_fields.append("password")
        if changed_fields:
            u.save(update_fields=changed_fields)
        return u

    base_uname = (student.admission_number or f"student.{student.id}").strip().lower().replace(" ", "")
    uname = base_uname
    suffix = 1
    while User.objects.filter(username__iexact=uname).exists():
        uname = f"{base_uname}.{student.id}" if suffix == 1 else f"{base_uname}.{student.id}.{suffix}"
        suffix += 1

    email = (student.email or f"{uname}@{(org.code or 'school').lower()}.student.edu").strip()
    user = User.objects.create_user(
        username=uname,
        email=email,
        password=clean_pwd,
        first_name=student.first_name or uname,
        last_name=student.last_name or "",
        phone_number=student.phone_number or "",
        organization=org,
        role=student_role,
        is_active=True,
    )
    student.user = user
    student.save(update_fields=["user"])
    return user


def _ensure_teacher_portal_user(
    teacher: Teacher,
    portal_password: Optional[str] = None,
    update_password: bool = False,
):
    """Creates or updates an active Teacher Portal `accounts.User` linked to `teacher.user`."""
    from django.db.models import Q

    org = teacher.organization
    teacher_role = (
        Role.objects.filter(organization=org)
        .filter(Q(name__icontains="teacher") | Q(name__icontains="trainer") | Q(name__icontains="faculty"))
        .order_by("id")
        .first()
    )
    if not teacher_role:
        teacher_role = Role.objects.create(
            organization=org,
            name="Teacher",
            description="Faculty & Teacher Self-Service Portal Role",
            is_system_role=True,
        )
        for m in SystemMenu.objects.filter(permission_code__startswith="teacher_portal."):
            RoleMenuPermission.objects.get_or_create(
                role=teacher_role,
                menu=m,
                defaults={
                    "can_view": True,
                    "can_create": True,
                    "can_edit": True,
                    "can_delete": False,
                    "can_export": True,
                },
            )

    clean_pwd = (portal_password or "").strip() or "teacher123"
    if teacher.user_id and teacher.user:
        u = teacher.user
        changed_fields = []
        if teacher.organization_id and u.organization_id != teacher.organization_id:
            u.organization = teacher.organization
            changed_fields.append("organization")
        if teacher_role and not u.role_id:
            u.role = teacher_role
            changed_fields.append("role")
        if update_password:
            u.set_password(clean_pwd)
            changed_fields.append("password")
        if changed_fields:
            u.save(update_fields=changed_fields)
        return u

    base_uname = (teacher.employee_id or f"teacher.{teacher.id}").strip().lower().replace(" ", "")
    uname = base_uname
    suffix = 1
    while User.objects.filter(username__iexact=uname).exists():
        uname = f"{base_uname}.{teacher.id}" if suffix == 1 else f"{base_uname}.{teacher.id}.{suffix}"
        suffix += 1

    email = (teacher.email or f"{uname}@{(org.code or 'school').lower()}.faculty.edu").strip()
    user = User.objects.create_user(
        username=uname,
        email=email,
        password=clean_pwd,
        first_name=teacher.first_name or uname,
        last_name=teacher.last_name or "",
        phone_number=teacher.phone_number or "",
        organization=org,
        role=teacher_role,
        is_active=True,
    )
    teacher.user = user
    teacher.save(update_fields=["user"])
    return user


def get_user_from_info(info: Info) -> Optional[User]:
    """
    Safely resolves the current user:
    1. Checks Authorization: Bearer <token> (JWT for Angular/Mobile/Apollo).
    2. Fallback to session user (Django Admin / Browser cookie).
    """
    if not info.context:
        return None
    request = getattr(info.context, "request", None)
    if not request:
        return None

    # Check Bearer JWT token header
    auth_header = request.headers.get("Authorization") or request.META.get("HTTP_AUTHORIZATION")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1].strip()
        jwt_user = get_user_from_jwt(token)
        if jwt_user:
            return jwt_user

    # Fallback to session user
    user = getattr(request, "user", None)
    return user if (user and user.is_authenticated) else None


def resolve_user_permissions(user: User) -> list[UserPermissionItemType]:
    """Helper to compute complete permissions matrix for a user."""
    if user.is_superuser:
        all_menus = SystemMenu.objects.filter(is_active=True)
        return [
            UserPermissionItemType(
                menu_id=strawberry.ID(str(m.id)),
                title=m.title,
                route=m.route,
                icon=m.icon,
                module_group=m.module_group,
                permission_code=m.permission_code,
                can_view=True,
                can_create=True,
                can_edit=True,
                can_delete=True,
                can_export=True,
            )
            for m in all_menus
        ]

    if not user.organization:
        return []

    org_menus = user.organization.get_accessible_menus()
    cfg_map = {
        c.menu_id: c
        for c in OrganizationMenuConfig.objects.filter(organization_id=user.organization_id)
    }

    def _effective_title(m: SystemMenu) -> str:
        c = cfg_map.get(m.id)
        return c.custom_title if (c and c.custom_title) else m.title

    if user.is_org_admin:
        return [
            UserPermissionItemType(
                menu_id=strawberry.ID(str(m.id)),
                title=_effective_title(m),
                route=m.route,
                icon=m.icon,
                module_group=m.module_group,
                permission_code=m.permission_code,
                can_view=True,
                can_create=True,
                can_edit=True,
                can_delete=True,
                can_export=True,
            )
            for m in org_menus
        ]

    if user.role:
        perms = RoleMenuPermission.objects.filter(
            role=user.role,
            menu__in=org_menus,
        ).select_related("menu")

        items = [
            UserPermissionItemType(
                menu_id=strawberry.ID(str(p.menu.id)),
                title=_effective_title(p.menu),
                route=p.menu.route,
                icon=p.menu.icon,
                module_group=p.menu.module_group,
                permission_code=p.menu.permission_code,
                can_view=p.can_view,
                can_create=p.can_create,
                can_edit=p.can_edit,
                can_delete=p.can_delete,
                can_export=p.can_export,
            )
            for p in perms
        ]

        # Also include standard permissions from user.role.permissions
        existing_codes = {item.permission_code for item in items}
        for dp in user.role.permissions.all():
            if dp.codename not in existing_codes:
                items.append(
                    UserPermissionItemType(
                        menu_id=strawberry.ID("0"),
                        title=dp.name,
                        route=None,
                        icon=None,
                        module_group="System",
                        permission_code=dp.codename,
                        can_view=True,
                        can_create="add" in dp.codename,
                        can_edit="change" in dp.codename,
                        can_delete="delete" in dp.codename,
                        can_export=False,
                    )
                )

        return items


    return []


@strawberry.type(description="Per-company portal menu toggle & label override item")
class CompanyPortalMenuConfigType:
    menu_id: strawberry.ID
    permission_code: str
    default_title: str
    custom_title: str
    effective_title: str
    route: str
    icon: str
    parent_id: Optional[strawberry.ID]
    parent_title: str
    is_enabled: bool
    order_index: int


def _sort_menus_for_user(menus: list[SystemMenu], user: Optional[User]) -> list[SystemMenu]:
    if not user or not getattr(user, "organization_id", None):
        return sorted(menus, key=lambda m: (m.order_index, m.id))
    cfg_map = {
        c.menu_id: c
        for c in OrganizationMenuConfig.objects.filter(organization_id=user.organization_id)
    }
    return sorted(
        menus,
        key=lambda m: (
            cfg_map[m.id].custom_order if (m.id in cfg_map and cfg_map[m.id].custom_order is not None) else m.order_index,
            m.id,
        ),
    )


@strawberry.type(description="Authentication payload returned upon login")
class AuthPayload:
    success: bool
    message: str
    token: Optional[str] = None
    user: Optional[UserType] = None
    organization: Optional[OrgGraphQLType] = None
    menus: list[SystemMenuType] = strawberry.field(default_factory=list)
    permissions: list[UserPermissionItemType] = strawberry.field(default_factory=list)


@strawberry.input(description="Granular permission flags input for a menu")
class RolePermissionInput:
    menu_id: strawberry.ID
    can_view: bool = True
    can_create: bool = False
    can_edit: bool = False
    can_delete: bool = False
    can_export: bool = False


@strawberry.input(description="Input for updating organization profile details")
class UpdateOrganizationInput:
    name: Optional[str] = None
    code: Optional[str] = None
    org_type: Optional[str] = None
    tagline: Optional[str] = None
    established_year: Optional[int] = None
    affiliation_board: Optional[str] = None
    registration_number: Optional[str] = None
    affiliation_number: Optional[str] = None
    principal_or_director_name: Optional[str] = None
    principal_or_director_email: Optional[str] = None
    logo: Optional[str] = None
    website: Optional[str] = None
    phone: Optional[str] = None
    alternate_phone: Optional[str] = None
    email: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    country_name: Optional[str] = None
    state_name: Optional[str] = None
    city_name: Optional[str] = None
    postal_code: Optional[str] = None
    address: Optional[str] = None
    tax_or_gst_number: Optional[str] = None
    pan_number: Optional[str] = None
    currency_code: Optional[str] = None
    timezone: Optional[str] = None
    is_active: Optional[bool] = None


@strawberry.input(description="Input for configuring a form field (fixed or custom)")
class FormFieldConfigInput:
    id: Optional[strawberry.ID] = None
    form_type: str
    field_key: str
    field_label: str
    field_type: str = "text"
    is_custom: bool = True
    is_required: bool = False
    is_visible: bool = True
    placeholder: Optional[str] = None
    help_text: Optional[str] = None
    options: Optional[list[str]] = None
    default_value: Optional[str] = None
    order_index: Optional[int] = 0
    organization_id: Optional[strawberry.ID] = None


@strawberry.input(description="Input for creating or updating a Teacher profile")
class TeacherInput:
    employee_id: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone_number: Optional[str] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    qualification: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    date_of_joining: Optional[str] = None
    blood_group: Optional[str] = None
    emergency_contact: Optional[str] = None
    address: Optional[str] = None
    status: Optional[str] = "ACTIVE"
    custom_fields_json: Optional[str] = None
    organization_id: Optional[strawberry.ID] = None
    portal_password: Optional[str] = None


@strawberry.input(description="Input for creating or updating a Student profile")
class StudentInput:
    admission_number: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone_number: Optional[str] = None
    roll_number: Optional[str] = None
    grade_level: Optional[str] = None
    section: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    date_of_admission: Optional[str] = None
    blood_group: Optional[str] = None
    guardian_name: Optional[str] = None
    guardian_phone: Optional[str] = None
    guardian_relation: Optional[str] = None
    address: Optional[str] = None
    status: Optional[str] = "ACTIVE"
    custom_fields_json: Optional[str] = None
    organization_id: Optional[strawberry.ID] = None
    portal_password: Optional[str] = None


@strawberry.input(description="Input for creating or updating an Academic Session")
class AcademicSessionInput:
    name: str
    code: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: Optional[str] = "ACTIVE"
    is_current: Optional[bool] = False
    is_archived: Optional[bool] = False
    description: Optional[str] = None
    organization_id: Optional[strawberry.ID] = None


@strawberry.input(description="Input for creating or updating a Campus")
class CampusInput:
    code: str
    name: str
    description: Optional[str] = None
    display_order: Optional[int] = 1
    is_active: Optional[bool] = True
    is_archived: Optional[bool] = False
    is_main: Optional[bool] = False
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    organization_id: Optional[strawberry.ID] = None


@strawberry.input(description="Input for creating or updating a Class / Grade level")
class ClassLevelInput:
    name: str
    short_name: Optional[str] = None
    code: Optional[str] = None
    class_group: Optional[str] = None
    display_order: Optional[int] = 1
    status: Optional[str] = "ACTIVE"
    is_active: Optional[bool] = True
    is_archived: Optional[bool] = False
    organization_id: Optional[strawberry.ID] = None


@strawberry.input(description="Input for creating or updating a Section")
class SectionInput:
    name: str
    display_order: Optional[int] = 1
    status: Optional[str] = "ACTIVE"
    capacity: Optional[int] = 40
    is_active: Optional[bool] = True
    is_archived: Optional[bool] = False
    organization_id: Optional[strawberry.ID] = None
    class_level_id: Optional[strawberry.ID] = None


@strawberry.input(description="Input for creating or updating a Shift")
class ShiftInput:
    id: Optional[strawberry.ID] = None
    name: str
    code: Optional[str] = None
    shift_type: Optional[str] = "Morning"
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    late_threshold: Optional[str] = None
    status: Optional[str] = "ACTIVE"
    display_order: Optional[int] = 1
    is_active: Optional[bool] = True
    is_archived: Optional[bool] = False
    organization_id: Optional[strawberry.ID] = None


@strawberry.input(description="Single class section mapping entry")
class ClassSectionMappingEntryInput:
    class_level_id: strawberry.ID
    section_ids: list[strawberry.ID]


@strawberry.input(description="Input for saving class section mappings")
class SaveClassSectionMappingsInput:
    organization_id: Optional[strawberry.ID] = None
    campus_id: Optional[strawberry.ID] = None
    academic_session_id: Optional[strawberry.ID] = None
    shift_id: Optional[strawberry.ID] = None
    mappings: list[ClassSectionMappingEntryInput]


@strawberry.input(description="Input for updating or creating a Number Series")
class NumberSeriesInput:
    name: Optional[str] = None
    code: Optional[str] = None
    prefix: Optional[str] = ""
    suffix: Optional[str] = ""
    padding_digits: Optional[int] = 5
    reset_rule: Optional[str] = "NEVER"
    campus_code_preview: Optional[str] = "MAIN"
    session_preview: Optional[str] = "2026-27"
    include_campus: Optional[bool] = False
    include_session: Optional[bool] = False
    include_financial_year: Optional[bool] = False
    is_archived: Optional[bool] = False
    display_order: Optional[int] = 1
    organization_id: Optional[strawberry.ID] = None


@strawberry.input
class WorkingDaysConfigInput:
    academic_session_id: strawberry.ID
    id: Optional[strawberry.ID] = None
    organization_id: Optional[strawberry.ID] = None
    saturday_rule: Optional[str] = "HALF_DAY"
    monday_working: Optional[bool] = True
    monday_half_day: Optional[bool] = False
    monday_half_day_time: Optional[str] = None
    tuesday_working: Optional[bool] = True
    tuesday_half_day: Optional[bool] = False
    tuesday_half_day_time: Optional[str] = None
    wednesday_working: Optional[bool] = True
    wednesday_half_day: Optional[bool] = False
    wednesday_half_day_time: Optional[str] = None
    thursday_working: Optional[bool] = True
    thursday_half_day: Optional[bool] = False
    thursday_half_day_time: Optional[str] = None
    friday_working: Optional[bool] = True
    friday_half_day: Optional[bool] = False
    friday_half_day_time: Optional[str] = None
    saturday_working: Optional[bool] = True
    saturday_half_day: Optional[bool] = True
    saturday_half_day_time: Optional[str] = "12:30 PM"
    sunday_working: Optional[bool] = False
    sunday_half_day: Optional[bool] = False
    sunday_half_day_time: Optional[str] = None
    status: Optional[str] = "ACTIVE"
    is_archived: Optional[bool] = False



DEFAULT_NUMBER_SERIES_CONFIG = [
    {
        "name": "Transport",
        "code": "transport.pass",
        "prefix": "TRN",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 1,
    },
    {
        "name": "Library",
        "code": "library.book",
        "prefix": "LIB-",
        "padding_digits": 6,
        "reset_rule": "NEVER",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 2,
    },
    {
        "name": "Certificate",
        "code": "academic.certificate",
        "prefix": "CERT",
        "padding_digits": 5,
        "reset_rule": "EVERY_YEAR",
        "include_campus": True,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 3,
    },
    {
        "name": "Invoice",
        "code": "fee.invoice",
        "prefix": "INV",
        "padding_digits": 6,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": True,
        "include_financial_year": False,
        "display_order": 4,
    },
    {
        "name": "Fee Refund",
        "code": "fee.refund",
        "prefix": "RFD",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 5,
    },
    {
        "name": "Fee Advance",
        "code": "fee.advance",
        "prefix": "ADV",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 6,
    },
    {
        "name": "Fee Adjustment",
        "code": "fees.adjustment",
        "prefix": "ADJ",
        "padding_digits": 6,
        "reset_rule": "NEVER",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": True,
        "display_order": 7,
    },
    {
        "name": "Receipt",
        "code": "fee.receipt",
        "prefix": "REC",
        "padding_digits": 6,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": True,
        "include_financial_year": False,
        "display_order": 8,
    },
    {
        "name": "Employee",
        "code": "hr.employee",
        "prefix": "EMP",
        "padding_digits": 4,
        "reset_rule": "NEVER",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 9,
    },
    {
        "name": "Roll Number",
        "code": "student.roll_number",
        "prefix": "RN",
        "padding_digits": 4,
        "reset_rule": "EVERY_SESSION",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 10,
    },
    {
        "name": "Student",
        "code": "student.registration",
        "prefix": "REG",
        "padding_digits": 5,
        "reset_rule": "NEVER",
        "include_campus": True,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 11,
    },
    {
        "name": "Admission",
        "code": "student.admission",
        "prefix": "ADM",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": True,
        "include_financial_year": False,
        "display_order": 12,
    },
]




def ensure_organization_form_fields(org: Organization, form_type: str):
    """
    Seed standard fields if organization has not yet configured this form_type.
    """
    existing_count = FormFieldConfig.objects.filter(organization=org, form_type=form_type).count()
    if existing_count > 0:
        return

    defaults = DEFAULT_TEACHER_FIELDS if form_type == "TEACHER" else DEFAULT_STUDENT_FIELDS
    for item in defaults:
        FormFieldConfig.objects.create(
            organization=org,
            form_type=form_type,
            field_key=item["field_key"],
            field_label=item["field_label"],
            field_type=item["field_type"],
            is_custom=False,
            is_required=item.get("is_required", False),
            is_visible=item.get("is_visible", True),
            placeholder=item.get("placeholder", ""),
            help_text=item.get("help_text", ""),
            options=item.get("options", []),
            order_index=item.get("order_index", 0),
        )


@strawberry.type
class Query(StudentPortalQuery, TeacherPortalQuery):

    @strawberry.field(description="Returns the currently authenticated user session")
    def me(self, info: Info) -> Optional[UserType]:
        return get_user_from_info(info)

    @strawberry.field(
        description="Returns dynamic hierarchical menu tree accessible to the current user (where can_view=True)"
    )
    def my_menus(self, info: Info, portal: Optional[str] = None) -> list[SystemMenuType]:
        user = get_user_from_info(info)
        target_portal = (portal or "").upper().strip()
        if not user:
            qs = SystemMenu.objects.filter(is_active=True, is_hidden=False, parent__isnull=True)
            if target_portal == "STUDENT":
                qs = qs.filter(permission_code__startswith="student_portal.")
            elif target_portal == "TEACHER":
                qs = qs.filter(permission_code__startswith="teacher_portal.")
            else:
                qs = qs.exclude(permission_code__startswith="student_portal.").exclude(permission_code__startswith="teacher_portal.")
            return list(qs.order_by("order_index", "id"))

        accessible_menus = user.get_accessible_menus(portal=portal)
        return _sort_menus_for_user(list(accessible_menus.filter(parent__isnull=True)), user)

    @strawberry.field(
        description="Lists all portal menus (STUDENT or TEACHER) with company-specific enable/disable and custom title overrides"
    )
    def company_portal_menu_configs(
        self,
        info: Info,
        portal: str = "STUDENT",
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[CompanyPortalMenuConfigType]:
        user = get_user_from_info(info)
        org = None
        if organization_id:
            org = Organization.objects.filter(id=organization_id).first()
        if not org and user and user.organization_id:
            org = user.organization
        if not org:
            org = Organization.objects.first()
        if not org:
            return []

        prefix = "teacher_portal." if portal.upper().strip() == "TEACHER" else "student_portal."
        menus = list(
            SystemMenu.objects.select_related("parent")
            .filter(is_active=True, permission_code__startswith=prefix)
            .order_by("order_index", "id")
        )
        cfg_map = {
            c.menu_id: c
            for c in OrganizationMenuConfig.objects.filter(organization=org, menu__in=menus)
        }
        accessible_ids = set(org.get_accessible_menus().values_list("id", flat=True))
        result: list[CompanyPortalMenuConfigType] = []
        for m in menus:
            cfg = cfg_map.get(m.id)
            is_enabled = cfg.is_enabled if cfg else (m.id in accessible_ids)
            c_title = cfg.custom_title if cfg else ""
            order_val = cfg.custom_order if (cfg and cfg.custom_order is not None) else m.order_index
            result.append(
                CompanyPortalMenuConfigType(
                    menu_id=strawberry.ID(str(m.id)),
                    permission_code=m.permission_code,
                    default_title=m.title,
                    custom_title=c_title,
                    effective_title=c_title or m.title,
                    route=m.route or "",
                    icon=m.icon or "ri-circle-line",
                    parent_id=strawberry.ID(str(m.parent_id)) if m.parent_id else None,
                    parent_title=m.parent.title if m.parent else "",
                    is_enabled=is_enabled,
                    order_index=order_val,
                )
            )
        return result


    @strawberry.field(
        description="Returns complete permission matrix (view/create/edit/delete/export) for Angular guards and template directives"
    )
    def my_permissions(self, info: Info) -> list[UserPermissionItemType]:
        user = get_user_from_info(info)
        if not user:
            return []
        return resolve_user_permissions(user)

    @strawberry.field(
        description="Get full list of menus available for a company, institute, or school (filtered by org or org type)"
    )
    def get_menu_list(
        self,
        info: Info,
        organization_type: Optional[str] = None,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[SystemMenuType]:
        """
        Returns system menus.
        Optionally filters by organization_id or organization type: 'COMPANY', 'INSTITUTE', 'SCHOOL'.
        """
        user = get_user_from_info(info)

        if organization_id:
            try:
                org = Organization.objects.get(id=organization_id)
                return list(org.get_accessible_menus().order_by("module_group", "order_index"))
            except Organization.DoesNotExist:
                return []

        org_type = organization_type

        # If org_type not provided in arguments, infer from current logged in user's organization
        if not org_type and user and user.organization and not user.is_superuser:
            return list(user.organization.get_accessible_menus().order_by("module_group", "order_index"))

        if org_type:
            return list(
                SystemMenu.objects.filter(
                    is_active=True,
                    applicable_to__in=[MenuAudience.ALL, org_type.upper()],
                ).order_by("module_group", "order_index")
            )

        return list(SystemMenu.objects.filter(is_active=True).order_by("module_group", "order_index"))

    @strawberry.field(
        description="Returns all menus available for the logged-in company/institute to create roles"
    )
    def company_menus(self, info: Info) -> list[SystemMenuType]:
        user = get_user_from_info(info)
        if not user or user.is_superuser:
            return list(SystemMenu.objects.filter(is_active=True).order_by("module_group", "order_index"))

        if not user.organization:
            return []

        return list(
            user.organization.get_accessible_menus().order_by("module_group", "order_index")
        )


    @strawberry.field(description="Returns all roles configured for the current company/institute")
    def company_roles(self, info: Info) -> list[RoleType]:
        user = get_user_from_info(info)
        if not user or user.is_superuser:
            return list(Role.objects.all().prefetch_related("menu_permissions__menu"))

        if user.organization:
            return list(
                Role.objects.filter(organization=user.organization).prefetch_related(
                    "menu_permissions__menu"
                )
            )

        return []

    @strawberry.field(description="Returns all roles configured for the current user's organization")
    def organization_roles(self, info: Info) -> list[RoleType]:
        return self.company_roles(info)

    @strawberry.field(description="Returns groups/roles for an organization (scoped by organization ID)")
    def organization_groups(
        self, info: Info, organization_id: Optional[strawberry.ID] = None
    ) -> list[RoleType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization_id:
            target_org_id = user.organization_id

        if target_org_id:
            try:
                org = Organization.objects.get(id=target_org_id)
                if org.org_type == "SCHOOL":
                    Role.objects.get_or_create(
                        organization=org,
                        name="Teacher",
                        defaults={"description": "Subject Faculty with Attendance & Grade marking access", "is_system_role": True, "is_active": True}
                    )
                    Role.objects.get_or_create(
                        organization=org,
                        name="Student",
                        defaults={"description": "Enrolled student with view access to exams & attendance", "is_system_role": True, "is_active": True}
                    )
                elif org.org_type == "INSTITUTE":
                    Role.objects.get_or_create(
                        organization=org,
                        name="Professor",
                        defaults={"description": "University Faculty with Course & Grading access", "is_system_role": True, "is_active": True}
                    )
                    Role.objects.get_or_create(
                        organization=org,
                        name="Scholar Student",
                        defaults={"description": "Undergraduate/Postgraduate scholar with portal view access", "is_system_role": True, "is_active": True}
                    )
            except Organization.DoesNotExist:
                pass

            from django.db.models import Q
            roles = Role.objects.filter(
                Q(organization_id=target_org_id) | Q(organization__isnull=True),
                is_active=True
            ).order_by("-is_system_role", "name")
            return list(roles)

        if user and user.is_superuser:
            return list(Role.objects.filter(is_active=True).order_by("-is_system_role", "name"))

        return []

    @strawberry.field(description="Get group/role details by ID")
    def group_by_id(self, info: Info, id: strawberry.ID) -> Optional[RoleType]:
        try:
            return Role.objects.prefetch_related("menu_permissions__menu").get(id=id)
        except Role.DoesNotExist:
            return None

    @strawberry.field(description="Returns SystemMenus accessible to this organization via its MenuGroup")
    def organization_available_menus(
        self, info: Info, organization_id: Optional[strawberry.ID] = None
    ) -> list[SystemMenuType]:
        user = get_user_from_info(info)
        org = None
        if organization_id:
            try:
                org = Organization.objects.get(id=organization_id)
            except Organization.DoesNotExist:
                pass
        if not org and user and user.organization:
            org = user.organization

        if org:
            return list(org.get_accessible_menus().order_by("order_index", "id"))

        return list(SystemMenu.objects.filter(is_active=True).order_by("order_index", "id"))

    @strawberry.field(description="Returns all available permission actions grouped by module category")
    def available_permissions(self, info: Info) -> list[PermissionCategoryType]:
        from collections import defaultdict
        from django.contrib.auth.models import Permission

        category_map = defaultdict(list)
        for perm in Permission.objects.select_related("content_type").all().order_by("content_type__model", "codename"):
            if perm.content_type.app_label in ["admin", "sessions", "contenttypes"]:
                continue
            cat_name = perm.content_type.name.capitalize()
            category_map[cat_name].append(
                PermissionItemType(
                    id=strawberry.ID(str(perm.id)),
                    name=perm.name,
                    codename=perm.codename,
                )
            )

        result = [
            PermissionCategoryType(category=cat, permissions=perms)
            for cat, perms in sorted(category_map.items())
        ]
        return result

    @strawberry.field(description="Alias for available organization menus")
    def available_org_menus(self, info: Info) -> list[SystemMenuType]:
        return self.company_menus(info)


    @strawberry.field(description="Returns list of active countries")
    def countries(self, is_active: Optional[bool] = True) -> list[CountryType]:
        qs = Country.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return list(qs.order_by("name"))

    @strawberry.field(description="Returns list of states, optionally filtered by country")
    def states(
        self,
        country_id: Optional[strawberry.ID] = None,
        is_active: Optional[bool] = True,
    ) -> list[StateType]:
        qs = State.objects.select_related("country").all()
        if country_id:
            qs = qs.filter(country_id=country_id)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return list(qs.order_by("name"))

    @strawberry.field(description="Returns list of cities, optionally filtered by state")
    def cities(
        self,
        state_id: Optional[strawberry.ID] = None,
        is_active: Optional[bool] = True,
    ) -> list[CityType]:
        qs = City.objects.select_related("state", "state__country").all()
        if state_id:
            qs = qs.filter(state_id=state_id)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return list(qs.order_by("name"))

    @strawberry.field(description="Returns students belonging strictly to the authenticated user's organization")
    def organization_students(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[UserType]:
        user = get_user_from_info(info)
        if not user:
            return []

        if user.is_superuser:
            qs = User.objects.filter(role__name__icontains="Student")
            if organization_id:
                qs = qs.filter(organization_id=organization_id)
            return list(qs.select_related("organization", "role").order_by("first_name", "last_name"))

        if not user.organization:
            return []

        # Strictly tenant-isolated: only returns students of this user's organization!
        return list(
            User.objects.filter(
                organization=user.organization,
                role__name__icontains="Student",
            ).select_related("organization", "role").order_by("first_name", "last_name")
        )

    @strawberry.field(description="Returns employees and faculty belonging strictly to the authenticated user's organization")
    def organization_employees(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[UserType]:
        user = get_user_from_info(info)
        if not user:
            return []

        if user.is_superuser:
            qs = User.objects.exclude(role__name__icontains="Student").filter(organization__isnull=False)
            if organization_id:
                qs = qs.filter(organization_id=organization_id)
            return list(qs.select_related("organization", "role").order_by("first_name", "last_name"))

        if not user.organization:
            return []

        # Strictly tenant-isolated: only returns employees/faculty of this user's organization!
        return list(
            User.objects.filter(
                organization=user.organization,
            ).exclude(
                role__name__icontains="Student"
            ).select_related("organization", "role").order_by("first_name", "last_name")
        )

    @strawberry.field(description="Returns all registered organizations (Schools, Institutes, Companies) with live counts for SuperAdmin")
    def all_organizations(self, info: Info) -> list[OrgGraphQLType]:
        return list(Organization.objects.filter(is_active=True).order_by("name"))

    @strawberry.field(description="Get an organization by ID with full details")
    def organization(self, id: strawberry.ID) -> Optional[OrgGraphQLType]:
        try:
            return Organization.objects.get(id=id)
        except Organization.DoesNotExist:
            return None

    @strawberry.field(description="Get the current user's organization profile")
    def current_organization(self, info: Info) -> Optional[OrgGraphQLType]:
        user = get_user_from_info(info)
        if user and user.organization:
            return user.organization
        if user and user.is_superuser:
            return Organization.objects.first()
        return None

    @strawberry.field(description="Returns all active Menu Groups with their menus")
    def menu_groups(self, info: Info, is_active: Optional[bool] = True) -> list[MenuGroupType]:
        qs = MenuGroup.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return list(qs.order_by("name"))

    @strawberry.field(description="Get a single Menu Group by ID")
    def menu_group_by_id(self, id: strawberry.ID) -> Optional[MenuGroupType]:
        try:
            return MenuGroup.objects.get(id=id)
        except MenuGroup.DoesNotExist:
            return None

    @strawberry.field(description="Get field configurations (standard + custom) for a form type (TEACHER or STUDENT)")
    def form_field_configs(
        self,
        info: Info,
        form_type: str,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[FormFieldConfigType]:
        user = get_user_from_info(info)
        org = None
        if organization_id:
            org = Organization.objects.filter(id=organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if org:
            ensure_organization_form_fields(org, form_type)
            return list(
                FormFieldConfig.objects.filter(
                    organization=org, form_type=form_type, is_active=True
                ).order_by("order_index", "id")
            )

        return list(
            FormFieldConfig.objects.filter(
                organization__isnull=True, form_type=form_type, is_active=True
            ).order_by("order_index", "id")
        )

    @strawberry.field(description="Returns teachers and faculty list for an organization")
    def teachers(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        search: Optional[str] = None,
        department: Optional[str] = None,
    ) -> list[TeacherType]:
        user = get_user_from_info(info)
        qs = Teacher.objects.all()

        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id

        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)

        if search:
            s = search.strip()
            from django.db.models import Q
            qs = qs.filter(
                Q(first_name__icontains=s) |
                Q(last_name__icontains=s) |
                Q(employee_id__icontains=s) |
                Q(email__icontains=s) |
                Q(department__icontains=s) |
                Q(phone_number__icontains=s)
            )

        if department:
            qs = qs.filter(department__iexact=department.strip())

        return list(qs.select_related("organization").order_by("-id"))

    @strawberry.field(description="Returns a single teacher by ID")
    def teacher_by_id(self, info: Info, id: strawberry.ID) -> Optional[TeacherType]:
        return Teacher.objects.filter(id=id).select_related("organization").first()

    @strawberry.field(description="Returns students list for an organization")
    def students(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        search: Optional[str] = None,
        grade_level: Optional[str] = None,
    ) -> list[StudentType]:
        user = get_user_from_info(info)
        qs = Student.objects.all()

        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id

        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)

        if search:
            s = search.strip()
            from django.db.models import Q
            qs = qs.filter(
                Q(first_name__icontains=s) |
                Q(last_name__icontains=s) |
                Q(admission_number__icontains=s) |
                Q(roll_number__icontains=s) |
                Q(email__icontains=s) |
                Q(guardian_name__icontains=s) |
                Q(grade_level__icontains=s)
            )

        if grade_level:
            qs = qs.filter(grade_level__iexact=grade_level.strip())

        return list(qs.select_related("organization").order_by("-id"))

    @strawberry.field(description="Returns a single student by ID")
    def student_by_id(self, info: Info, id: strawberry.ID) -> Optional[StudentType]:
        return Student.objects.filter(id=id).select_related("organization").first()

    @strawberry.field(description="Returns academic sessions list for an organization")
    def academic_sessions(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        search: Optional[str] = None,
        status: Optional[str] = None,
        is_archived: Optional[bool] = None,
    ) -> list[AcademicSessionType]:
        user = get_user_from_info(info)
        qs = AcademicSession.objects.all()

        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id

        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)

        if search:
            s = search.strip()
            from django.db.models import Q
            qs = qs.filter(Q(name__icontains=s) | Q(code__icontains=s) | Q(description__icontains=s))

        if status and status.upper() != "ALL":
            qs = qs.filter(status__iexact=status.strip())

        if is_archived is not None:
            qs = qs.filter(is_archived=is_archived)

        return list(qs.select_related("organization").order_by("-is_current", "-start_date", "-id"))

    @strawberry.field(description="Returns a single academic session by ID")
    def academic_session_by_id(self, info: Info, id: strawberry.ID) -> Optional[AcademicSessionType]:
        return AcademicSession.objects.filter(id=id).select_related("organization").first()

    @strawberry.field(description="Returns the currently active academic session for an organization")
    def current_academic_session(self, info: Info, organization_id: Optional[strawberry.ID] = None) -> Optional[AcademicSessionType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = AcademicSession.objects.filter(is_current=True)
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        return qs.select_related("organization").first()

    @strawberry.field(description="Returns campuses list for an organization")
    def campuses(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        is_active: Optional[bool] = None,
        is_archived: Optional[bool] = None,
    ) -> list[CampusType]:
        user = get_user_from_info(info)
        qs = Campus.objects.all()
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        if is_archived is not None:
            qs = qs.filter(is_archived=is_archived)
        return list(qs.select_related("organization").order_by("display_order", "-is_main", "name"))

    @strawberry.field(description="Returns class/grade levels for an organization")
    def class_levels(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        class_group: Optional[str] = None,
        is_active: Optional[bool] = None,
        is_archived: Optional[bool] = None,
    ) -> list[ClassLevelType]:
        user = get_user_from_info(info)
        qs = ClassLevel.objects.all()
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if class_group:
            qs = qs.filter(class_group=class_group)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        if is_archived is not None:
            qs = qs.filter(is_archived=is_archived)
        return list(qs.select_related("organization").order_by("display_order", "order_index", "name"))

    @strawberry.field(description="Returns sections for a class level or organization")
    def sections(
        self,
        info: Info,
        class_level_id: Optional[strawberry.ID] = None,
        organization_id: Optional[strawberry.ID] = None,
        is_active: Optional[bool] = None,
        is_archived: Optional[bool] = None,
    ) -> list[SectionType]:
        user = get_user_from_info(info)
        qs = Section.objects.all()
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if class_level_id:
            qs = qs.filter(class_level_id=class_level_id)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        if is_archived is not None:
            qs = qs.filter(is_archived=is_archived)
        return list(qs.select_related("class_level", "organization").order_by("display_order", "name"))

    @strawberry.field(description="Returns academic shifts for an organization")
    def shifts(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        search: Optional[str] = None,
        status: Optional[str] = None,
        include_archived: Optional[bool] = False,
    ) -> list[ShiftType]:
        from datetime import time
        from django.db.models import Q
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if target_org_id:
            if not Shift.objects.filter(organization_id=target_org_id).exists():
                Shift.objects.create(
                    organization_id=target_org_id,
                    name="Shift - 1",
                    code="SHIFT-1",
                    shift_type="Morning",
                    start_time=time(7, 30),
                    end_time=time(13, 30),
                    late_threshold=time(7, 45),
                    status="ACTIVE",
                    display_order=1,
                    is_active=True,
                    is_archived=False,
                )
            qs = Shift.objects.filter(organization_id=target_org_id)
        else:
            qs = Shift.objects.all()

        if not include_archived:
            qs = qs.filter(is_archived=False)
        if status and status.upper() not in ["ALL", ""]:
            qs = qs.filter(status=status.upper())
        if search:
            s = search.strip()
            qs = qs.filter(
                Q(name__icontains=s) |
                Q(shift_type__icontains=s) |
                Q(code__icontains=s)
            )
        return list(qs.select_related("organization").order_by("display_order", "name"))

    @strawberry.field(description="Returns single academic shift by id")
    def shift(
        self,
        info: Info,
        id: strawberry.ID,
    ) -> Optional[ShiftType]:
        return Shift.objects.filter(id=id).select_related("organization").first()

    @strawberry.field(description="Returns rooms for an organization")
    def rooms(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        campus_id: Optional[strawberry.ID] = None,
        search: Optional[str] = None,
        status: Optional[str] = None,
        include_archived: Optional[bool] = False,
    ) -> list[RoomType]:
        from django.db.models import Q
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = Room.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if campus_id:
            qs = qs.filter(campus_id=campus_id)
        if not include_archived:
            qs = qs.filter(is_archived=False)
        if status and status.upper() not in ["ALL", ""]:
            qs = qs.filter(status=status.upper())
        if search:
            s = search.strip()
            qs = qs.filter(Q(number__icontains=s) | Q(name__icontains=s) | Q(room_type__icontains=s))
        return list(qs.select_related("campus", "organization").order_by("number", "name"))

    @strawberry.field(description="Returns single room by id")
    def room(self, info: Info, id: strawberry.ID) -> Optional[RoomType]:
        return Room.objects.filter(id=id).select_related("campus", "organization").first()

    @strawberry.field(description="Returns houses for an organization")
    def houses(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        search: Optional[str] = None,
        status: Optional[str] = None,
        include_archived: Optional[bool] = False,
    ) -> list[HouseType]:
        from django.db.models import Q
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = House.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if not include_archived:
            qs = qs.filter(is_archived=False)
        if status and status.upper() not in ["ALL", ""]:
            qs = qs.filter(status=status.upper())
        if search:
            s = search.strip()
            qs = qs.filter(Q(name__icontains=s) | Q(mentor__icontains=s) | Q(color__icontains=s))
        return list(qs.select_related("organization").order_by("name"))

    @strawberry.field(description="Returns single house by id")
    def house(self, info: Info, id: strawberry.ID) -> Optional[HouseType]:
        return House.objects.filter(id=id).select_related("organization").first()

    @strawberry.field(description="Returns subject categories")
    def subject_categories(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[SubjectCategoryType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = SubjectCategory.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        return list(qs.select_related("organization").order_by("display_order", "name"))

    @strawberry.field(description="Returns single subject category by id")
    def subject_category(self, info: Info, id: strawberry.ID) -> Optional[SubjectCategoryType]:
        return SubjectCategory.objects.filter(id=id).select_related("organization").first()

    @strawberry.field(description="Returns subjects for an organization")
    def subjects(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        category: Optional[str] = None,
        search: Optional[str] = None,
        status: Optional[str] = None,
        include_archived: Optional[bool] = False,
    ) -> list[SubjectType]:
        from django.db.models import Q
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = Subject.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if not include_archived:
            qs = qs.filter(is_archived=False)
        if category and category.upper() not in ["ALL", ""]:
            qs = qs.filter(category__iexact=category)
        if status and status.upper() not in ["ALL", ""]:
            qs = qs.filter(status=status.upper())
        if search:
            s = search.strip()
            qs = qs.filter(
                Q(code__icontains=s) |
                Q(name__icontains=s) |
                Q(short_name__icontains=s) |
                Q(category__icontains=s) |
                Q(description__icontains=s)
            )
        return list(qs.select_related("organization").order_by("display_order", "code", "name"))

    @strawberry.field(description="Returns single subject by id")
    def subject(self, info: Info, id: strawberry.ID) -> Optional[SubjectType]:
        return Subject.objects.filter(id=id).select_related("organization").first()

    @strawberry.field(description="Returns subject mappings for class/section")
    def subject_mappings(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        academic_session_id: Optional[strawberry.ID] = None,
        campus_id: Optional[strawberry.ID] = None,
        class_level_id: Optional[strawberry.ID] = None,
        section_id: Optional[strawberry.ID] = None,
        shift_id: Optional[strawberry.ID] = None,
    ) -> list[SubjectMappingType]:
        user = get_user_from_info(info)
        qs = SubjectMapping.objects.all()
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if academic_session_id:
            qs = qs.filter(academic_session_id=academic_session_id)
        if campus_id:
            qs = qs.filter(campus_id=campus_id)
        if class_level_id:
            qs = qs.filter(class_level_id=class_level_id)
        if section_id:
            qs = qs.filter(section_id=section_id)
        if shift_id:
            qs = qs.filter(shift_id=shift_id)
        return list(
            qs.select_related(
                "organization",
                "academic_session",
                "campus",
                "shift",
                "class_level",
                "section",
                "subject",
                "teacher",
            ).order_by("class_level__display_order", "subject__display_order")
        )

    @strawberry.field(description="Returns curriculum templates")
    def curriculum_templates(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        board: Optional[str] = None,
        class_name: Optional[str] = None,
        search: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> list[CurriculumTemplateType]:
        from django.db.models import Q
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = CurriculumTemplate.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        if board and board.upper() not in ["ALL", ""]:
            qs = qs.filter(board__iexact=board)
        if class_name and class_name.upper() not in ["ALL", ""]:
            qs = qs.filter(class_name__iexact=class_name)
        if search:
            s = search.strip()
            qs = qs.filter(Q(code__icontains=s) | Q(name__icontains=s) | Q(description__icontains=s))
        return list(qs.prefetch_related("template_subjects").select_related("class_level", "organization").order_by("name"))

    @strawberry.field(description="Returns single curriculum template by id")
    def curriculum_template(self, info: Info, id: strawberry.ID) -> Optional[CurriculumTemplateType]:
        return CurriculumTemplate.objects.filter(id=id).prefetch_related("template_subjects").select_related("class_level", "organization").first()

    @strawberry.field(description="Returns academic streams")
    def academic_streams(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        is_active: Optional[bool] = None,
    ) -> list[AcademicStreamType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = AcademicStream.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return list(qs.select_related("organization").order_by("display_order", "name"))

    @strawberry.field(description="Returns academic promotion logs")
    def promotion_logs(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[PromotionLogType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = PromotionLog.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        return list(qs.select_related("from_session", "to_session", "organization").order_by("-created_at")[:50])

    @strawberry.field(description="Returns class-section mappings")
    def class_section_mappings(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        campus_id: Optional[strawberry.ID] = None,
        academic_session_id: Optional[strawberry.ID] = None,
        shift_id: Optional[strawberry.ID] = None,
        class_level_id: Optional[strawberry.ID] = None,
    ) -> list[ClassSectionMappingType]:
        user = get_user_from_info(info)
        qs = ClassSectionMapping.objects.all()
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if campus_id:
            qs = qs.filter(campus_id=campus_id)
        if academic_session_id:
            qs = qs.filter(academic_session_id=academic_session_id)
        if shift_id:
            qs = qs.filter(shift_id=shift_id)
        if class_level_id:
            qs = qs.filter(class_level_id=class_level_id)
        return list(
            qs.select_related(
                "organization",
                "campus",
                "academic_session",
                "shift",
                "class_level",
                "section",
            ).order_by("class_level__display_order", "section__display_order")
        )

    @strawberry.field(description="Returns number series configurations for an organization")
    def number_series(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        is_archived: Optional[bool] = None,
    ) -> list[NumberSeriesType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if not target_org_id:
            first_org = Organization.objects.first()
            if first_org:
                target_org_id = first_org.id

        if target_org_id:
            org = Organization.objects.filter(id=target_org_id).first()
            if org:
                # Seed default 12 series if none exists for this organization
                if not NumberSeries.objects.filter(organization=org).exists():
                    for item in DEFAULT_NUMBER_SERIES_CONFIG:
                        NumberSeries.objects.create(
                            organization=org,
                            name=item["name"],
                            code=item["code"],
                            prefix=item["prefix"],
                            padding_digits=item["padding_digits"],
                            reset_rule=item["reset_rule"],
                            include_campus=item["include_campus"],
                            include_session=item["include_session"],
                            include_financial_year=item["include_financial_year"],
                            display_order=item["display_order"],
                        )
            qs = NumberSeries.objects.filter(organization_id=target_org_id)
        else:
            qs = NumberSeries.objects.all()

        if is_archived is not None:
            qs = qs.filter(is_archived=is_archived)

        return list(qs.select_related("organization").order_by("display_order", "name"))

    @strawberry.field(description="Returns working day configurations for an organization and academic session")
    def working_day_configs(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        academic_session_id: Optional[strawberry.ID] = None,
        include_archived: bool = True,
    ) -> list[WorkingDaysConfigType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if not target_org_id:
            first_org = Organization.objects.first()
            if first_org:
                target_org_id = first_org.id

        qs = WorkingDaysConfig.objects.select_related("academic_session", "organization")
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if academic_session_id:
            qs = qs.filter(academic_session_id=academic_session_id)
        if not include_archived:
            qs = qs.filter(is_archived=False)

        return list(qs.order_by("-academic_session__start_date", "-id"))

    @strawberry.field(description="Returns a single working day configuration by ID")
    def working_day_config(
        self,
        info: Info,
        id: strawberry.ID,
    ) -> Optional[WorkingDaysConfigType]:
        return WorkingDaysConfig.objects.select_related("academic_session", "organization").filter(id=id).first()

    @strawberry.field(description="Returns list of holidays with optional filters")
    def holidays(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        academic_session_id: Optional[strawberry.ID] = None,
        campus_id: Optional[strawberry.ID] = None,
        scope: Optional[str] = None,
        status: Optional[str] = None,
        include_archived: bool = True,
        search: Optional[str] = None,
    ) -> list[HolidayType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if not target_org_id:
            first_org = Organization.objects.first()
            if first_org:
                target_org_id = first_org.id

        qs = Holiday.objects.select_related("academic_session", "campus", "organization")
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if academic_session_id and academic_session_id != "ALL":
            qs = qs.filter(academic_session_id=academic_session_id)
        if campus_id and campus_id != "ALL":
            qs = qs.filter(campus_id=campus_id)
        if scope and scope != "ALL":
            qs = qs.filter(scope=scope)
        if status and status != "ALL":
            qs = qs.filter(status=status)
        if not include_archived:
            qs = qs.filter(is_archived=False)
        if search:
            q_clean = search.strip()
            qs = qs.filter(Q(name__icontains=q_clean) | Q(description__icontains=q_clean))

        return list(qs.order_by("date", "name"))

    @strawberry.field(description="Returns a single holiday by ID")
    def holiday(
        self,
        info: Info,
        id: strawberry.ID,
    ) -> Optional[HolidayType]:
        return Holiday.objects.select_related("academic_session", "campus", "organization").filter(id=id).first()

    @strawberry.field(description="Returns list of calendar events with optional filters")
    def calendar_events(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        academic_session_id: Optional[strawberry.ID] = None,
        campus_id: Optional[strawberry.ID] = None,
        event_type: Optional[str] = None,
        audience: Optional[str] = None,
        status: Optional[str] = None,
        class_level_id: Optional[strawberry.ID] = None,
        section_id: Optional[strawberry.ID] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        published_only: bool = False,
        include_archived: bool = True,
        search: Optional[str] = None,
    ) -> list[CalendarEventType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        if not target_org_id:
            first_org = Organization.objects.first()
            if first_org:
                target_org_id = first_org.id

        qs = CalendarEvent.objects.select_related(
            "academic_session", "campus", "class_level", "section", "organization"
        )
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if academic_session_id and academic_session_id != "ALL":
            qs = qs.filter(academic_session_id=academic_session_id)
        if campus_id and campus_id != "ALL":
            qs = qs.filter(campus_id=campus_id)
        if event_type and event_type != "ALL":
            qs = qs.filter(event_type=event_type)
        if audience and audience != "ALL":
            qs = qs.filter(audience=audience)
        if status and status != "ALL":
            qs = qs.filter(status=status)
        if class_level_id and class_level_id != "ALL":
            qs = qs.filter(class_level_id=class_level_id)
        if section_id and section_id != "ALL":
            qs = qs.filter(section_id=section_id)
        if published_only:
            qs = qs.filter(status="PUBLISHED")
        if not include_archived:
            qs = qs.filter(is_archived=False)

        from django.utils.dateparse import parse_date
        if start_date:
            s_d = parse_date(start_date)
            if s_d:
                qs = qs.filter(end_date__gte=s_d)
        if end_date:
            e_d = parse_date(end_date)
            if e_d:
                qs = qs.filter(start_date__lte=e_d)

        if search:
            q_clean = search.strip()
            from django.db.models import Q
            qs = qs.filter(
                Q(title__icontains=q_clean) |
                Q(description__icontains=q_clean) |
                Q(location__icontains=q_clean)
            )

        return list(qs.order_by("start_date", "start_time", "title"))

    @strawberry.field(description="Returns a single calendar event by ID")
    def calendar_event(
        self,
        info: Info,
        id: strawberry.ID,
    ) -> Optional[CalendarEventType]:
        return CalendarEvent.objects.select_related(
            "academic_session", "campus", "class_level", "section", "organization"
        ).filter(id=id).first()







    @strawberry.field(description="Get staff attendance records")
    def staff_attendances(
        self,
        info: Info,
        date: str,
        organization_id: Optional[strawberry.ID] = None,
        shift_id: Optional[strawberry.ID] = None,
    ) -> list[StaffAttendanceType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        from datetime import datetime
        d = datetime.strptime(date[:10], "%Y-%m-%d").date()
        qs = StaffAttendance.objects.filter(date=d)
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if shift_id:
            qs = qs.filter(shift_id=shift_id)
        return list(qs.select_related("teacher", "shift", "organization"))

    @strawberry.field(description="Get student attendance records")
    def student_attendances(
        self,
        info: Info,
        date: str,
        class_level_id: strawberry.ID,
        section_id: strawberry.ID,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[StudentAttendanceType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        from datetime import datetime
        d = datetime.strptime(date[:10], "%Y-%m-%d").date()
        qs = StudentAttendance.objects.filter(date=d, class_level_id=class_level_id, section_id=section_id)
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        return list(qs.select_related("student", "class_level", "section", "organization"))

    @strawberry.field(description="Get leave requests")
    def leave_requests(
        self,
        info: Info,
        organization_id: Optional[strawberry.ID] = None,
        status: Optional[str] = None,
        teacher_id: Optional[strawberry.ID] = None,
    ) -> list[LeaveRequestType]:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization and not user.is_superuser:
            target_org_id = user.organization.id
        qs = LeaveRequest.objects.all()
        if target_org_id:
            qs = qs.filter(organization_id=target_org_id)
        if status and status.upper() not in ["ALL", ""]:
            qs = qs.filter(status=status.upper())
        if teacher_id:
            qs = qs.filter(teacher_id=teacher_id)
        return list(qs.select_related("teacher", "organization").order_by("-from_date"))

@strawberry.type
class Mutation(StudentPortalMutation, TeacherPortalMutation):
    @strawberry.mutation(
        description="Universal login endpoint for Company, Institute, and School users. Returns JWT token, menus, and permissions."
    )
    def login(
        self,
        info: Info,
        username_or_email: str,
        password: str,
        organization_code: Optional[str] = None,
        portal: Optional[str] = None,
    ) -> AuthPayload:
        clean_username = username_or_email.strip()
        clean_org_code = organization_code.strip() if organization_code else None

        request = getattr(info.context, "request", None) if info.context else None
        user = authenticate(
            request=request,
            username=clean_username,
            password=password,
            organization_code=clean_org_code,
        )
        if not user:
            return AuthPayload(
                success=False,
                message="Invalid username/email or password.",
            )

        if not user.is_active:
            return AuthPayload(
                success=False,
                message="This user account has been deactivated.",
            )

        # Validate organization code if specified
        if clean_org_code and not user.is_superuser:
            if not user.organization or user.organization.code.lower() != clean_org_code.lower():
                return AuthPayload(
                    success=False,
                    message=f"This user account does not belong to organization '{clean_org_code}'.",
                )

        # Enforce strict portal separation for student accounts
        is_student_user = bool(
            user.role and "student" in (user.role.name or "").lower() and not user.is_org_admin and not user.is_superuser
        )
        if (portal or "").upper().strip() == "TEACHER" and is_student_user:
            return AuthPayload(
                success=False,
                message="Student accounts cannot access the Teacher Portal. Please use the Student Portal.",
            )

        # Establish Django session if in browser
        if request:
            if hasattr(request, "session"):
                django_login(request, user)
            request.user = user
        if info.context:
            setattr(info.context, "user", user)

        # Generate JWT Bearer token for Angular
        token = generate_jwt_token(user)

        # Resolve accessible menus (top-level) and granular permissions
        accessible_menus = _sort_menus_for_user(
            list(user.get_accessible_menus(portal=portal).filter(parent__isnull=True)),
            user,
        )
        permissions = resolve_user_permissions(user)

        return AuthPayload(
            success=True,
            message="Login successful.",
            token=token,
            user=user,
            organization=user.organization,
            menus=accessible_menus,
            permissions=permissions,
        )

    @strawberry.mutation(
        description="Company/Org Admin or Superuser enables/disables or renames a Student/Teacher portal menu per company"
    )
    def save_company_portal_menu_config(
        self,
        info: Info,
        menu_id: strawberry.ID,
        is_enabled: bool,
        custom_title: Optional[str] = None,
        custom_order: Optional[int] = None,
        organization_id: Optional[strawberry.ID] = None,
    ) -> CompanyPortalMenuConfigType:
        user = get_user_from_info(info)
        if not user or not (user.is_superuser or user.is_org_admin):
            raise Exception("Only Company/School Admin or Superuser can customize company portal menus.")
        org = None
        if user.is_superuser and organization_id:
            org = Organization.objects.filter(id=organization_id).first()
        if not org:
            org = user.organization or Organization.objects.first()
        if not org:
            raise Exception("Organization not found.")

        menu = SystemMenu.objects.select_related("parent").get(id=menu_id)
        cfg, _ = OrganizationMenuConfig.objects.update_or_create(
            organization=org,
            menu=menu,
            defaults={
                "is_enabled": is_enabled,
                "custom_title": (custom_title or "").strip(),
                "custom_order": custom_order,
            },
        )
        return CompanyPortalMenuConfigType(
            menu_id=strawberry.ID(str(menu.id)),
            permission_code=menu.permission_code,
            default_title=menu.title,
            custom_title=cfg.custom_title,
            effective_title=cfg.custom_title or menu.title,
            route=menu.route or "",
            icon=menu.icon or "ri-circle-line",
            parent_id=strawberry.ID(str(menu.parent_id)) if menu.parent_id else None,
            parent_title=menu.parent.title if menu.parent else "",
            is_enabled=cfg.is_enabled,
            order_index=cfg.custom_order if cfg.custom_order is not None else menu.order_index,
        )

    @strawberry.mutation(
        description="Company / Institute Admin creates a new custom role with granular menu permissions"
    )
    def create_role_with_permissions(
        self,
        info: Info,
        name: str,
        description: str = "",
        permissions: Optional[list[RolePermissionInput]] = None,
    ) -> RoleType:
        user = get_user_from_info(info)
        org = user.organization if (user and not user.is_superuser) else None

        role = Role.objects.create(
            name=name,
            description=description,
            organization=org,
            is_system_role=False,
        )

        if permissions:
            for p in permissions:
                try:
                    menu = SystemMenu.objects.get(id=p.menu_id)
                    RoleMenuPermission.objects.create(
                        role=role,
                        menu=menu,
                        can_view=p.can_view,
                        can_create=p.can_create,
                        can_edit=p.can_edit,
                        can_delete=p.can_delete,
                        can_export=p.can_export,
                    )
                except SystemMenu.DoesNotExist:
                    continue

        return role

    @strawberry.mutation(description="Backward compatible create_role mutation")
    def create_role(
        self,
        info: Info,
        name: str,
        description: str = "",
        permissions: Optional[list[RolePermissionInput]] = None,
    ) -> RoleType:
        return self.create_role_with_permissions(info, name, description, permissions)

    @strawberry.mutation(description="Set or update granular CRUD permissions for a role on a specific menu")
    def set_role_permission(
        self,
        info: Info,
        role_id: strawberry.ID,
        permission: RolePermissionInput,
    ) -> RoleMenuPermissionType:
        role = Role.objects.get(id=role_id)
        menu = SystemMenu.objects.get(id=permission.menu_id)
        perm, _ = RoleMenuPermission.objects.update_or_create(
            role=role,
            menu=menu,
            defaults={
                "can_view": permission.can_view,
                "can_create": permission.can_create,
                "can_edit": permission.can_edit,
                "can_delete": permission.can_delete,
                "can_export": permission.can_export,
            },
        )
        return perm

    @strawberry.mutation(description="Batch update multiple module permissions for a role")
    def batch_update_role_permissions(
        self,
        info: Info,
        role_id: strawberry.ID,
        permissions: list[RolePermissionInput],
    ) -> list[RoleMenuPermissionType]:
        from django.contrib.auth.models import Permission
        role = Role.objects.get(id=role_id)
        updated = []
        for p in permissions:
            try:
                menu = SystemMenu.objects.get(id=p.menu_id)
                perm, _ = RoleMenuPermission.objects.update_or_create(
                    role=role,
                    menu=menu,
                    defaults={
                        "can_view": p.can_view,
                        "can_create": p.can_create,
                        "can_edit": p.can_edit,
                        "can_delete": p.can_delete,
                        "can_export": p.can_export,
                    },
                )
                updated.append(perm)
                if menu.permission_code:
                    dp = Permission.objects.filter(codename=menu.permission_code).first()
                    if dp:
                        if p.can_view:
                            role.permissions.add(dp)
                        else:
                            role.permissions.remove(dp)
            except SystemMenu.DoesNotExist:
                continue
        return updated

    @strawberry.mutation(description="Delete a custom role")
    def delete_role(self, info: Info, role_id: strawberry.ID) -> bool:
        role = Role.objects.get(id=role_id)
        if role.is_system_role:
            raise ValueError("Default system groups cannot be deleted.")
        role.delete()
        return True

    @strawberry.mutation(description="Create a role/group scoped to organization ID")
    def create_organization_group(
        self,
        info: Info,
        name: str,
        description: Optional[str] = "",
        organization_id: Optional[strawberry.ID] = None,
    ) -> RoleType:
        user = get_user_from_info(info)
        target_org_id = organization_id
        if not target_org_id and user and user.organization_id:
            target_org_id = user.organization_id

        if not target_org_id and not (user and user.is_superuser):
            raise PermissionError("Organization ID is required to create a group.")

        org = Organization.objects.get(id=target_org_id) if target_org_id else None

        clean_name = name.strip()
        role, created = Role.objects.get_or_create(
            organization=org,
            name=clean_name,
            defaults={
                "description": description or "",
                "is_active": True,
                "is_system_role": False,
            }
        )
        if not created:
            role.is_active = True
            if description:
                role.description = description
            role.save()

        return role

    @strawberry.mutation(description="Update organization group name and description")
    def update_organization_group(
        self,
        info: Info,
        role_id: strawberry.ID,
        name: str,
        description: Optional[str] = "",
    ) -> RoleType:
        role = Role.objects.get(id=role_id)
        if not role.is_system_role:
            role.name = name.strip()
        if description is not None:
            role.description = description.strip()
        role.save()
        return role

    @strawberry.mutation(description="Update assigned permissions for a group/role")
    def update_group_permissions(
        self,
        info: Info,
        role_id: strawberry.ID,
        permission_codenames: list[str],
    ) -> RoleType:
        from django.contrib.auth.models import Permission
        role = Role.objects.get(id=role_id)
        perms = Permission.objects.filter(codename__in=permission_codenames)
        role.permissions.set(perms)

        # Also sync RoleMenuPermission for any matching SystemMenu
        matching_menus = SystemMenu.objects.filter(permission_code__in=permission_codenames)
        for menu in matching_menus:
            RoleMenuPermission.objects.update_or_create(
                role=role,
                menu=menu,
                defaults={"can_view": True},
            )

        return role

    @strawberry.mutation(description="Delete an organization group/role")
    def delete_organization_group(self, info: Info, role_id: strawberry.ID) -> bool:
        role = Role.objects.get(id=role_id)
        if role.is_system_role:
            raise ValueError("Default system groups cannot be deleted.")
        role.delete()
        return True


    @strawberry.mutation(description="Create a country master record")
    def create_country(
        self,
        info: Info,
        name: str,
        code: str,
        phone_code: Optional[str] = None,
        currency_code: Optional[str] = None,
    ) -> CountryType:
        country, _ = Country.objects.get_or_create(
            code=code.strip().upper(),
            defaults={
                "name": name.strip(),
                "phone_code": phone_code.strip() if phone_code else None,
                "currency_code": currency_code.strip().upper() if currency_code else None,
                "is_active": True,
            },
        )
        return country

    @strawberry.mutation(description="Create a state master record under a country")
    def create_state(
        self,
        info: Info,
        country_id: strawberry.ID,
        name: str,
        code: Optional[str] = None,
    ) -> StateType:
        country = Country.objects.get(id=country_id)
        state, _ = State.objects.get_or_create(
            country=country,
            name=name.strip(),
            defaults={
                "code": code.strip().upper() if code else None,
                "is_active": True,
            },
        )
        return state

    @strawberry.mutation(description="Create a city master record under a state")
    def create_city(
        self,
        info: Info,
        state_id: strawberry.ID,
        name: str,
        code: Optional[str] = None,
    ) -> CityType:
        state = State.objects.get(id=state_id)
        city, _ = City.objects.get_or_create(
            state=state,
            name=name.strip(),
            defaults={
                "code": code.strip().upper() if code else None,
                "is_active": True,
            },
        )
        return city

    @strawberry.mutation(description="Update an organization's country, state, city, and address")
    def update_organization_location(
        self,
        info: Info,
        organization_id: strawberry.ID,
        country_id: Optional[strawberry.ID] = None,
        state_id: Optional[strawberry.ID] = None,
        city_id: Optional[strawberry.ID] = None,
        address_line1: Optional[str] = None,
        address_line2: Optional[str] = None,
        postal_code: Optional[str] = None,
        address: Optional[str] = None,
    ) -> OrgGraphQLType:
        org = Organization.objects.get(id=organization_id)
        if country_id is not None:
            org.country = Country.objects.get(id=country_id) if country_id else None
        if state_id is not None:
            org.state = State.objects.get(id=state_id) if state_id else None
        if city_id is not None:
            org.city = City.objects.get(id=city_id) if city_id else None
        if address_line1 is not None:
            org.address_line1 = address_line1
        if address_line2 is not None:
            org.address_line2 = address_line2
        if postal_code is not None:
            org.postal_code = postal_code
        if address is not None:
            org.address = address
        org.save()
        return org

    @strawberry.mutation(description="Assign or update specific system menus for an organization")
    def assign_menus_to_organization(
        self,
        info: Info,
        organization_id: strawberry.ID,
        menu_ids: list[strawberry.ID],
    ) -> OrgGraphQLType:
        user = get_user_from_info(info)
        if not user or not (user.is_superuser or (user.is_org_admin and str(user.organization_id) == str(organization_id))):
            raise PermissionError("You do not have permission to assign menus for this organization.")

        org = Organization.objects.get(id=organization_id)
        menus = SystemMenu.objects.filter(id__in=menu_ids)
        org.menus.set(menus)
        return org

    @strawberry.mutation(description="Assign or update organizations for a system menu")
    def assign_organizations_to_menu(
        self,
        info: Info,
        menu_id: strawberry.ID,
        organization_ids: list[strawberry.ID],
    ) -> SystemMenuType:
        user = get_user_from_info(info)
        if not user or not user.is_superuser:
            raise PermissionError("Only super administrators can manage system menu assignments.")

        menu = SystemMenu.objects.get(id=menu_id)
        orgs = Organization.objects.filter(id__in=organization_ids)
        menu.organizations.set(orgs)
        return menu

    @strawberry.mutation(description="Admin updates organization profile and details from frontend")
    def update_organization_profile(
        self,
        info: Info,
        organization_id: strawberry.ID,
        input: UpdateOrganizationInput,
    ) -> OrgGraphQLType:
        user = get_user_from_info(info)
        if not user:
            raise PermissionError("Authentication required.")

        is_allowed = user.is_superuser or (user.is_org_admin and str(user.organization_id) == str(organization_id))
        if not is_allowed:
            raise PermissionError("You do not have permission to manage this organization.")

        org = Organization.objects.get(id=organization_id)

        if input.name is not None and input.name.strip(): org.name = input.name.strip()
        if input.code is not None and input.code.strip(): org.code = input.code.strip()
        if input.org_type is not None and input.org_type.strip(): org.org_type = input.org_type.strip()
        if input.tagline is not None: org.tagline = input.tagline.strip()
        if input.established_year is not None: org.established_year = input.established_year
        if input.affiliation_board is not None: org.affiliation_board = input.affiliation_board.strip()
        if input.registration_number is not None: org.registration_number = input.registration_number.strip()
        if input.affiliation_number is not None: org.affiliation_number = input.affiliation_number.strip()
        if input.principal_or_director_name is not None: org.principal_or_director_name = input.principal_or_director_name.strip()
        if input.principal_or_director_email is not None: org.principal_or_director_email = input.principal_or_director_email.strip()
        if input.logo is not None: org.logo = input.logo.strip()
        if input.website is not None: org.website = input.website.strip()
        if input.phone is not None: org.phone = input.phone.strip()
        if input.alternate_phone is not None: org.alternate_phone = input.alternate_phone.strip()
        if input.email is not None: org.email = input.email.strip()
        if input.address_line1 is not None: org.address_line1 = input.address_line1.strip()
        if input.address_line2 is not None: org.address_line2 = input.address_line2.strip()
        if input.postal_code is not None: org.postal_code = input.postal_code.strip()
        if input.address is not None: org.address = input.address.strip()
        if input.tax_or_gst_number is not None: org.tax_or_gst_number = input.tax_or_gst_number.strip()
        if input.pan_number is not None: org.pan_number = input.pan_number.strip()
        if input.currency_code is not None: org.currency_code = input.currency_code.strip()
        if input.timezone is not None: org.timezone = input.timezone.strip()
        if input.is_active is not None: org.is_active = input.is_active

        # Handle city, state, country if provided by name
        if input.country_name and input.country_name.strip():
            country_clean = input.country_name.strip()
            c, _ = Country.objects.get_or_create(
                name__iexact=country_clean,
                defaults={"name": country_clean, "code": country_clean[:3].upper()}
            )
            org.country = c

        if input.state_name and input.state_name.strip() and org.country:
            state_clean = input.state_name.strip()
            s, _ = State.objects.get_or_create(
                country=org.country,
                name__iexact=state_clean,
                defaults={"name": state_clean, "code": state_clean[:3].upper()}
            )
            org.state = s

        if input.city_name and input.city_name.strip() and org.state:
            city_clean = input.city_name.strip()
            ct, _ = City.objects.get_or_create(
                state=org.state,
                name__iexact=city_clean,
                defaults={"name": city_clean, "code": city_clean[:3].upper()}
            )
            org.city = ct

        org.save()
        return org

    @strawberry.mutation(description="Add or update a form field configuration (standard or custom)")
    def save_form_field_config(
        self,
        info: Info,
        input: FormFieldConfigInput,
    ) -> FormFieldConfigType:
        user = get_user_from_info(info)
        org = None
        if input.organization_id:
            org = Organization.objects.filter(id=input.organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if input.id:
            field = FormFieldConfig.objects.get(id=input.id)
            field.field_label = input.field_label
            field.field_type = input.field_type
            field.is_required = input.is_required
            field.is_visible = input.is_visible
            if input.placeholder is not None:
                field.placeholder = input.placeholder
            if input.help_text is not None:
                field.help_text = input.help_text
            if input.options is not None:
                field.options = input.options
            if input.default_value is not None:
                field.default_value = input.default_value
            if input.order_index is not None:
                field.order_index = input.order_index
            field.save()
            return field
        else:
            import re
            key = input.field_key.strip().lower()
            key = re.sub(r"[^a-z0-9_]+", "_", key).strip("_")
            if not key:
                clean_name = re.sub(r"[^a-z0-9_]+", "_", input.field_label.strip().lower()).strip("_")
                key = f"custom_{clean_name[:30]}"

            max_order = FormFieldConfig.objects.filter(organization=org, form_type=input.form_type).count() + 1

            field, _ = FormFieldConfig.objects.update_or_create(
                organization=org,
                form_type=input.form_type,
                field_key=key,
                defaults={
                    "field_label": input.field_label,
                    "field_type": input.field_type,
                    "is_custom": True,
                    "is_required": input.is_required,
                    "is_visible": input.is_visible,
                    "placeholder": input.placeholder or "",
                    "help_text": input.help_text or "",
                    "options": input.options or [],
                    "default_value": input.default_value or "",
                    "order_index": input.order_index if input.order_index else max_order,
                    "is_active": True,
                }
            )
            return field

    @strawberry.mutation(description="Toggle required status for a field (works on fixed and custom fields)")
    def toggle_field_required(
        self,
        info: Info,
        field_id: strawberry.ID,
        is_required: bool,
    ) -> FormFieldConfigType:
        field = FormFieldConfig.objects.get(id=field_id)
        field.is_required = is_required
        field.save()
        return field

    @strawberry.mutation(description="Toggle visibility for a field")
    def toggle_field_visibility(
        self,
        info: Info,
        field_id: strawberry.ID,
        is_visible: bool,
    ) -> FormFieldConfigType:
        field = FormFieldConfig.objects.get(id=field_id)
        field.is_visible = is_visible
        field.save()
        return field

    @strawberry.mutation(description="Delete a custom field")
    def delete_custom_field(
        self,
        info: Info,
        field_id: strawberry.ID,
    ) -> bool:
        field = FormFieldConfig.objects.filter(id=field_id).first()
        if not field:
            return False
        if not field.is_custom:
            raise ValueError("Standard system fields cannot be deleted; you may toggle their visibility instead.")
        field.delete()
        return True

    @strawberry.mutation(description="Reset form fields to default configuration")
    def reset_form_fields(
        self,
        info: Info,
        form_type: str,
        organization_id: Optional[strawberry.ID] = None,
    ) -> list[FormFieldConfigType]:
        user = get_user_from_info(info)
        org = None
        if organization_id:
            org = Organization.objects.filter(id=organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if org:
            FormFieldConfig.objects.filter(organization=org, form_type=form_type, is_custom=False).delete()
            ensure_organization_form_fields(org, form_type)
            return list(FormFieldConfig.objects.filter(organization=org, form_type=form_type, is_active=True).order_by("order_index", "id"))
        return []

    @strawberry.mutation(description="Create a teacher with standard and dynamic custom fields")
    def create_teacher(
        self,
        info: Info,
        input: TeacherInput,
    ) -> TeacherType:
        user = get_user_from_info(info)
        org = None
        if input.organization_id:
            org = Organization.objects.filter(id=input.organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if not org:
            raise ValueError("Organization is required.")

        custom_dict = {}
        if input.custom_fields_json:
            try:
                custom_dict = json.loads(input.custom_fields_json)
            except Exception:
                custom_dict = {}

        # Validate required fields
        configs = FormFieldConfig.objects.filter(organization=org, form_type="TEACHER", is_visible=True, is_required=True)
        for cfg in configs:
            if cfg.is_custom:
                val = custom_dict.get(cfg.field_key)
                if val is None or (isinstance(val, str) and not str(val).strip()):
                    raise ValueError(f"Custom field '{cfg.field_label}' is required.")
            else:
                attr_val = getattr(input, cfg.field_key, None)
                if attr_val is None or (isinstance(attr_val, str) and not str(attr_val).strip()):
                    raise ValueError(f"Field '{cfg.field_label}' is required.")

        from datetime import datetime
        def parse_date(d_str):
            if not d_str:
                return None
            try:
                return datetime.strptime(d_str[:10], "%Y-%m-%d").date()
            except Exception:
                return None

        teacher = Teacher.objects.create(
            organization=org,
            employee_id=input.employee_id.strip(),
            first_name=input.first_name.strip(),
            last_name=input.last_name.strip(),
            email=input.email.strip() if input.email else None,
            phone_number=input.phone_number.strip() if input.phone_number else None,
            designation=input.designation.strip() if input.designation else None,
            department=input.department.strip() if input.department else None,
            qualification=input.qualification.strip() if input.qualification else None,
            gender=input.gender.strip() if input.gender else None,
            date_of_birth=parse_date(input.date_of_birth),
            date_of_joining=parse_date(input.date_of_joining),
            blood_group=input.blood_group.strip() if input.blood_group else None,
            emergency_contact=input.emergency_contact.strip() if input.emergency_contact else None,
            address=input.address.strip() if input.address else None,
            status=input.status or "ACTIVE",
            custom_fields_data=custom_dict,
        )
        _ensure_teacher_portal_user(teacher, input.portal_password)
        return teacher

    @strawberry.mutation(description="Update an existing teacher")
    def update_teacher(
        self,
        info: Info,
        id: strawberry.ID,
        input: TeacherInput,
    ) -> TeacherType:
        teacher = Teacher.objects.get(id=id)

        custom_dict = teacher.custom_fields_data or {}
        if input.custom_fields_json:
            try:
                custom_dict = json.loads(input.custom_fields_json)
            except Exception:
                pass

        # Validate required fields
        configs = FormFieldConfig.objects.filter(organization=teacher.organization, form_type="TEACHER", is_visible=True, is_required=True)
        for cfg in configs:
            if cfg.is_custom:
                val = custom_dict.get(cfg.field_key)
                if val is None or (isinstance(val, str) and not str(val).strip()):
                    raise ValueError(f"Custom field '{cfg.field_label}' is required.")
            else:
                attr_val = getattr(input, cfg.field_key, None)
                if attr_val is None or (isinstance(attr_val, str) and not str(attr_val).strip()):
                    raise ValueError(f"Field '{cfg.field_label}' is required.")

        from datetime import datetime
        def parse_date(d_str):
            if not d_str:
                return None
            try:
                return datetime.strptime(d_str[:10], "%Y-%m-%d").date()
            except Exception:
                return None

        teacher.employee_id = input.employee_id.strip()
        teacher.first_name = input.first_name.strip()
        teacher.last_name = input.last_name.strip()
        teacher.email = input.email.strip() if input.email else None
        teacher.phone_number = input.phone_number.strip() if input.phone_number else None
        teacher.designation = input.designation.strip() if input.designation else None
        teacher.department = input.department.strip() if input.department else None
        teacher.qualification = input.qualification.strip() if input.qualification else None
        teacher.gender = input.gender.strip() if input.gender else None
        if input.date_of_birth is not None:
            teacher.date_of_birth = parse_date(input.date_of_birth)
        if input.date_of_joining is not None:
            teacher.date_of_joining = parse_date(input.date_of_joining)
        teacher.blood_group = input.blood_group.strip() if input.blood_group else None
        teacher.emergency_contact = input.emergency_contact.strip() if input.emergency_contact else None
        teacher.address = input.address.strip() if input.address else None
        if input.status:
            teacher.status = input.status
        teacher.custom_fields_data = custom_dict
        teacher.save()
        _ensure_teacher_portal_user(
            teacher,
            input.portal_password,
            update_password=bool(input.portal_password and input.portal_password.strip()),
        )
        return teacher

    @strawberry.mutation(description="Creates or resets a Teacher Portal login account for a faculty member")
    def provision_teacher_portal_account(
        self,
        info: Info,
        teacher_id: strawberry.ID,
        password: Optional[str] = None,
    ) -> TeacherType:
        teacher = Teacher.objects.select_related("organization", "user").get(id=teacher_id)
        pwd = (password or "").strip() or "teacher123"
        _ensure_teacher_portal_user(teacher, portal_password=pwd, update_password=True)
        return teacher

    @strawberry.mutation(description="Delete a teacher")
    def delete_teacher(self, info: Info, id: strawberry.ID) -> bool:
        t = Teacher.objects.filter(id=id).first()
        if t:
            t.delete()
            return True
        return False

    @strawberry.mutation(description="Create a student with standard and dynamic custom fields")
    def create_student(
        self,
        info: Info,
        input: StudentInput,
    ) -> StudentType:
        user = get_user_from_info(info)
        org = None
        if input.organization_id:
            org = Organization.objects.filter(id=input.organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if not org:
            raise ValueError("Organization is required.")

        custom_dict = {}
        if input.custom_fields_json:
            try:
                custom_dict = json.loads(input.custom_fields_json)
            except Exception:
                custom_dict = {}

        # Validate required fields
        configs = FormFieldConfig.objects.filter(organization=org, form_type="STUDENT", is_visible=True, is_required=True)
        for cfg in configs:
            if cfg.is_custom:
                val = custom_dict.get(cfg.field_key)
                if val is None or (isinstance(val, str) and not str(val).strip()):
                    raise ValueError(f"Custom field '{cfg.field_label}' is required.")
            else:
                attr_val = getattr(input, cfg.field_key, None)
                if attr_val is None or (isinstance(attr_val, str) and not str(attr_val).strip()):
                    raise ValueError(f"Field '{cfg.field_label}' is required.")

        from datetime import datetime
        def parse_date(d_str):
            if not d_str:
                return None
            try:
                return datetime.strptime(d_str[:10], "%Y-%m-%d").date()
            except Exception:
                return None

        student = Student.objects.create(
            organization=org,
            admission_number=input.admission_number.strip(),
            first_name=input.first_name.strip(),
            last_name=input.last_name.strip(),
            email=input.email.strip() if input.email else None,
            phone_number=input.phone_number.strip() if input.phone_number else None,
            roll_number=input.roll_number.strip() if input.roll_number else None,
            grade_level=input.grade_level.strip() if input.grade_level else None,
            section=input.section.strip() if input.section else None,
            gender=input.gender.strip() if input.gender else None,
            date_of_birth=parse_date(input.date_of_birth),
            date_of_admission=parse_date(input.date_of_admission),
            blood_group=input.blood_group.strip() if input.blood_group else None,
            guardian_name=input.guardian_name.strip() if input.guardian_name else None,
            guardian_phone=input.guardian_phone.strip() if input.guardian_phone else None,
            guardian_relation=input.guardian_relation.strip() if input.guardian_relation else None,
            address=input.address.strip() if input.address else None,
            status=input.status or "ACTIVE",
            custom_fields_data=custom_dict,
        )
        _ensure_student_portal_user(student, input.portal_password)
        return student

    @strawberry.mutation(description="Update an existing student")
    def update_student(
        self,
        info: Info,
        id: strawberry.ID,
        input: StudentInput,
    ) -> StudentType:
        student = Student.objects.get(id=id)

        custom_dict = student.custom_fields_data or {}
        if input.custom_fields_json:
            try:
                custom_dict = json.loads(input.custom_fields_json)
            except Exception:
                pass

        configs = FormFieldConfig.objects.filter(organization=student.organization, form_type="STUDENT", is_visible=True, is_required=True)
        for cfg in configs:
            if cfg.is_custom:
                val = custom_dict.get(cfg.field_key)
                if val is None or (isinstance(val, str) and not str(val).strip()):
                    raise ValueError(f"Custom field '{cfg.field_label}' is required.")
            else:
                attr_val = getattr(input, cfg.field_key, None)
                if attr_val is None or (isinstance(attr_val, str) and not str(attr_val).strip()):
                    raise ValueError(f"Field '{cfg.field_label}' is required.")

        from datetime import datetime
        def parse_date(d_str):
            if not d_str:
                return None
            try:
                return datetime.strptime(d_str[:10], "%Y-%m-%d").date()
            except Exception:
                return None

        student.admission_number = input.admission_number.strip()
        student.first_name = input.first_name.strip()
        student.last_name = input.last_name.strip()
        student.email = input.email.strip() if input.email else None
        student.phone_number = input.phone_number.strip() if input.phone_number else None
        student.roll_number = input.roll_number.strip() if input.roll_number else None
        student.grade_level = input.grade_level.strip() if input.grade_level else None
        student.section = input.section.strip() if input.section else None
        student.gender = input.gender.strip() if input.gender else None
        if input.date_of_birth is not None:
            student.date_of_birth = parse_date(input.date_of_birth)
        if input.date_of_admission is not None:
            student.date_of_admission = parse_date(input.date_of_admission)
        student.blood_group = input.blood_group.strip() if input.blood_group else None
        student.guardian_name = input.guardian_name.strip() if input.guardian_name else None
        student.guardian_phone = input.guardian_phone.strip() if input.guardian_phone else None
        student.guardian_relation = input.guardian_relation.strip() if input.guardian_relation else None
        student.address = input.address.strip() if input.address else None
        if input.status:
            student.status = input.status
        student.custom_fields_data = custom_dict
        student.save()
        _ensure_student_portal_user(
            student,
            input.portal_password,
            update_password=bool(input.portal_password and input.portal_password.strip()),
        )
        return student

    @strawberry.mutation(description="Creates or resets a Student Portal login account for a scholar")
    def provision_student_portal_account(
        self,
        info: Info,
        student_id: strawberry.ID,
        password: Optional[str] = None,
    ) -> StudentType:
        student = Student.objects.select_related("organization", "user").get(id=student_id)
        pwd = (password or "").strip() or "student123"
        _ensure_student_portal_user(student, portal_password=pwd, update_password=True)
        return student

    @strawberry.mutation(description="Delete a student")
    def delete_student(self, info: Info, id: strawberry.ID) -> bool:
        s = Student.objects.filter(id=id).first()
        if s:
            s.delete()
            return True
        return False

    @strawberry.mutation(description="Create a new academic session")
    def create_academic_session(self, info: Info, input: AcademicSessionInput) -> AcademicSessionType:
        user = get_user_from_info(info)
        org = None
        if input.organization_id:
            org = Organization.objects.filter(id=input.organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if not org:
            raise ValueError("Organization is required.")

        name = input.name.strip()
        if not name:
            raise ValueError("Session name is required.")

        from datetime import datetime
        def parse_date(d_str):
            if not d_str:
                return None
            try:
                return datetime.strptime(d_str[:10], "%Y-%m-%d").date()
            except Exception:
                return None

        start_date = parse_date(input.start_date)
        end_date = parse_date(input.end_date)
        if start_date and end_date and start_date > end_date:
            raise ValueError("Start date cannot be after end date.")

        if AcademicSession.objects.filter(organization=org, name=name).exists():
            raise ValueError(f"An academic session with name '{name}' already exists.")

        session = AcademicSession.objects.create(
            organization=org,
            name=name,
            code=input.code.strip() if input.code else f"AY-{name}",
            start_date=start_date,
            end_date=end_date,
            status=(input.status or "ACTIVE").upper(),
            is_current=bool(input.is_current),
            is_archived=bool(input.is_archived),
            description=input.description.strip() if input.description else None,
        )
        return session

    @strawberry.mutation(description="Update an existing academic session")
    def update_academic_session(self, info: Info, id: strawberry.ID, input: AcademicSessionInput) -> AcademicSessionType:
        session = AcademicSession.objects.filter(id=id).first()
        if not session:
            raise ValueError("Academic session not found.")

        name = input.name.strip()
        if not name:
            raise ValueError("Session name cannot be empty.")

        from datetime import datetime
        def parse_date(d_str):
            if not d_str:
                return None
            try:
                return datetime.strptime(d_str[:10], "%Y-%m-%d").date()
            except Exception:
                return None

        start_date = parse_date(input.start_date)
        end_date = parse_date(input.end_date)
        if start_date and end_date and start_date > end_date:
            raise ValueError("Start date cannot be after end date.")

        session.name = name
        if input.code is not None:
            session.code = input.code.strip()
        session.start_date = start_date
        session.end_date = end_date
        if input.status:
            session.status = input.status.upper()
        if input.is_current is not None:
            session.is_current = input.is_current
        if input.is_archived is not None:
            session.is_archived = input.is_archived
        if input.description is not None:
            session.description = input.description.strip()

        session.save()
        return session

    @strawberry.mutation(description="Delete an academic session")
    def delete_academic_session(self, info: Info, id: strawberry.ID) -> bool:
        session = AcademicSession.objects.filter(id=id).first()
        if session:
            session.delete()
            return True
        return False

    @strawberry.mutation(description="Set an academic session as the current active session")
    def set_current_academic_session(self, info: Info, id: strawberry.ID) -> AcademicSessionType:
        session = AcademicSession.objects.filter(id=id).first()
        if not session:
            raise ValueError("Academic session not found.")
        session.is_current = True
        session.status = "ACTIVE"
        session.is_archived = False
        session.save()
        return session

    @strawberry.mutation(description="Toggle archive status of an academic session")
    def toggle_archive_academic_session(self, info: Info, id: strawberry.ID) -> AcademicSessionType:
        session = AcademicSession.objects.filter(id=id).first()
        if not session:
            raise ValueError("Academic session not found.")
        session.is_archived = not session.is_archived
        if session.is_archived:
            session.status = "ARCHIVED"
            session.is_current = False
        else:
            session.status = "ACTIVE"
        session.save()
        return session

    @strawberry.mutation(description="Create a new campus")
    def create_campus(self, info: Info, input: CampusInput) -> CampusType:
        user = get_user_from_info(info)
        org = None
        if input.organization_id:
            org = Organization.objects.filter(id=input.organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if not org:
            raise ValueError("Organization is required.")

        name = input.name.strip()
        code = input.code.strip()
        if not name:
            raise ValueError("Campus name is required.")
        if not code:
            raise ValueError("Campus code is required.")

        if Campus.objects.filter(organization=org, code__iexact=code).exists():
            raise ValueError(f"A campus with code '{code}' already exists for this organization.")

        campus = Campus.objects.create(
            organization=org,
            name=name,
            code=code,
            description=input.description.strip() if input.description else None,
            display_order=input.display_order if input.display_order is not None else 1,
            is_main=bool(input.is_main),
            is_active=input.is_active if input.is_active is not None else True,
            is_archived=bool(input.is_archived),
            address=input.address.strip() if input.address else None,
            phone=input.phone.strip() if input.phone else None,
            email=input.email.strip() if input.email else None,
        )
        return campus

    @strawberry.mutation(description="Update an existing campus")
    def update_campus(self, info: Info, id: strawberry.ID, input: CampusInput) -> CampusType:
        campus = Campus.objects.filter(id=id).first()
        if not campus:
            raise ValueError("Campus not found.")

        name = input.name.strip()
        code = input.code.strip()
        if not name:
            raise ValueError("Campus name cannot be empty.")
        if not code:
            raise ValueError("Campus code cannot be empty.")

        if Campus.objects.filter(organization=campus.organization, code__iexact=code).exclude(pk=campus.pk).exists():
            raise ValueError(f"Another campus with code '{code}' already exists.")

        campus.name = name
        campus.code = code
        if input.description is not None:
            campus.description = input.description.strip()
        if input.display_order is not None:
            campus.display_order = input.display_order
        if input.is_main is not None:
            campus.is_main = input.is_main
        if input.is_active is not None:
            campus.is_active = input.is_active
        if input.is_archived is not None:
            campus.is_archived = input.is_archived
        if input.address is not None:
            campus.address = input.address.strip()
        if input.phone is not None:
            campus.phone = input.phone.strip()
        if input.email is not None:
            campus.email = input.email.strip()

        campus.save()
        return campus

    @strawberry.mutation(description="Delete a campus")
    def delete_campus(self, info: Info, id: strawberry.ID) -> bool:
        campus = Campus.objects.filter(id=id).first()
        if campus:
            campus.delete()
            return True
        return False

    @strawberry.mutation(description="Toggle archive status of a campus")
    def toggle_archive_campus(self, info: Info, id: strawberry.ID) -> CampusType:
        campus = Campus.objects.filter(id=id).first()
        if not campus:
            raise ValueError("Campus not found.")
        campus.is_archived = not campus.is_archived
        if campus.is_archived:
            campus.is_active = False
        else:
            campus.is_active = True
        campus.save()
        return campus

    @strawberry.mutation(description="Create a new class / grade level")
    def create_class_level(self, info: Info, input: ClassLevelInput) -> ClassLevelType:
        user = get_user_from_info(info)
        org = None
        if input.organization_id:
            org = Organization.objects.filter(id=input.organization_id).first()
        elif user and user.organization:
            org = user.organization
        else:
            org = Organization.objects.first()

        if not org:
            raise ValueError("Organization is required.")

        name = input.name.strip()
        if not name:
            raise ValueError("Class name is required.")

        if ClassLevel.objects.filter(organization=org, name__iexact=name).exists():
            raise ValueError(f"A class with name '{name}' already exists for this organization.")

        status = (input.status or "ACTIVE").upper()
        is_archived = bool(input.is_archived) or status == "ARCHIVED"
        is_active = status == "ACTIVE" and not is_archived

        group_val = input.class_group
        if not group_val or group_val == "—":
            group_val = ClassLevel.auto_pick_group(name)
        elif group_val in ["Pre-primary", "Pre-Primary"]:
            group_val = "PRE_PRIMARY"
        elif group_val in ["Primary"]:
            group_val = "PRIMARY"
        elif group_val in ["Middle"]:
            group_val = "MIDDLE"
        elif group_val in ["High school", "High School"]:
            group_val = "HIGH_SCHOOL"
        elif group_val in ["Higher secondary", "Higher Secondary"]:
            group_val = "HIGHER_SECONDARY"

        short_name = input.short_name.strip() if input.short_name else None

        class_level = ClassLevel.objects.create(
            organization=org,
            name=name,
            short_name=short_name,
            code=input.code.strip() if input.code else short_name,
            class_group=group_val,
            display_order=input.display_order if input.display_order is not None else 1,
            order_index=input.display_order if input.display_order is not None else 1,
            status=status,
            is_active=is_active,
            is_archived=is_archived,
        )
        return class_level

    @strawberry.mutation(description="Update an existing class / grade level")
    def update_class_level(self, info: Info, id: strawberry.ID, input: ClassLevelInput) -> ClassLevelType:
        class_level = ClassLevel.objects.filter(id=id).first()
        if not class_level:
            raise ValueError("Class level not found.")

        name = input.name.strip()
        if not name:
            raise ValueError("Class name cannot be empty.")

        if ClassLevel.objects.filter(organization=class_level.organization, name__iexact=name).exclude(pk=class_level.pk).exists():
            raise ValueError(f"Another class with name '{name}' already exists.")

        class_level.name = name
        if input.short_name is not None:
            class_level.short_name = input.short_name.strip()
        if input.code is not None:
            class_level.code = input.code.strip()

        if input.class_group is not None:
            group_val = input.class_group
            if not group_val or group_val == "—":
                group_val = ClassLevel.auto_pick_group(name)
            elif group_val in ["Pre-primary", "Pre-Primary"]:
                group_val = "PRE_PRIMARY"
            elif group_val in ["Primary"]:
                group_val = "PRIMARY"
            elif group_val in ["Middle"]:
                group_val = "MIDDLE"
            elif group_val in ["High school", "High School"]:
                group_val = "HIGH_SCHOOL"
            elif group_val in ["Higher secondary", "Higher Secondary"]:
                group_val = "HIGHER_SECONDARY"
            class_level.class_group = group_val

        if input.display_order is not None:
            class_level.display_order = input.display_order
            class_level.order_index = input.display_order

        if input.status:
            class_level.status = input.status.upper()
            if class_level.status == "ARCHIVED":
                class_level.is_archived = True
                class_level.is_active = False
            elif class_level.status == "INACTIVE":
                class_level.is_active = False
                class_level.is_archived = False
            else:
                class_level.is_active = True
                class_level.is_archived = False

        if input.is_active is not None:
            class_level.is_active = input.is_active
        if input.is_archived is not None:
            class_level.is_archived = input.is_archived

        class_level.save()
        return class_level

    @strawberry.mutation(description="Delete a class level")
    def delete_class_level(self, info: Info, id: strawberry.ID) -> bool:
        class_level = ClassLevel.objects.filter(id=id).first()
        if class_level:
            class_level.delete()
            return True
        return False

    @strawberry.mutation(description="Toggle archive status of a class level")
    def toggle_archive_class_level(self, info: Info, id: strawberry.ID) -> ClassLevelType:
        class_level = ClassLevel.objects.filter(id=id).first()
        if not class_level:
            raise ValueError("Class level not found.")
        class_level.is_archived = not class_level.is_archived
        if class_level.is_archived:
            class_level.status = "ARCHIVED"
            class_level.is_active = False
        else:
            class_level.status = "ACTIVE"
            class_level.is_active = True
        class_level.save()
        return class_level

    @strawberry.mutation(description="Create a section for an organization")
    def create_section(self, info: Info, input: SectionInput) -> SectionType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            if first_org:
                org_id = first_org.id
            else:
                raise ValueError("Organization is required to create a section.")

        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError(f"Organization with ID {org_id} not found.")

        name = input.name.strip()
        if Section.objects.filter(organization=org, name__iexact=name).exists():
            raise ValueError(f"A section named '{name}' already exists in {org.name}.")

        cls_level = None
        if input.class_level_id:
            cls_level = ClassLevel.objects.filter(id=input.class_level_id, organization=org).first()

        status_val = (input.status or "ACTIVE").upper()
        is_active = input.is_active if input.is_active is not None else True
        is_archived = input.is_archived if input.is_archived is not None else False

        if status_val == "ARCHIVED":
            is_archived = True
            is_active = False
        elif status_val == "INACTIVE":
            is_active = False
            is_archived = False
        else:
            is_active = True
            is_archived = False

        section = Section.objects.create(
            organization=org,
            class_level=cls_level,
            name=name,
            display_order=input.display_order if input.display_order is not None else 1,
            status=status_val,
            capacity=input.capacity if input.capacity is not None else 40,
            is_active=is_active,
            is_archived=is_archived,
        )
        return section

    @strawberry.mutation(description="Update an existing section")
    def update_section(self, info: Info, id: strawberry.ID, input: SectionInput) -> SectionType:
        section = Section.objects.filter(id=id).first()
        if not section:
            raise ValueError("Section not found.")

        name = input.name.strip()
        if Section.objects.filter(organization=section.organization, name__iexact=name).exclude(pk=section.pk).exists():
            raise ValueError(f"Another section named '{name}' already exists.")

        section.name = name
        if input.display_order is not None:
            section.display_order = input.display_order
        if input.capacity is not None:
            section.capacity = input.capacity

        if input.status:
            section.status = input.status.upper()
            if section.status == "ARCHIVED":
                section.is_archived = True
                section.is_active = False
            elif section.status == "INACTIVE":
                section.is_active = False
                section.is_archived = False
            else:
                section.is_active = True
                section.is_archived = False

        if input.is_active is not None:
            section.is_active = input.is_active
        if input.is_archived is not None:
            section.is_archived = input.is_archived

        section.save()
        return section

    @strawberry.mutation(description="Delete a section")
    def delete_section(self, info: Info, id: strawberry.ID) -> bool:
        section = Section.objects.filter(id=id).first()
        if section:
            section.delete()
            return True
        return False

    @strawberry.mutation(description="Toggle archive status of a section")
    def toggle_archive_section(self, info: Info, id: strawberry.ID) -> SectionType:
        section = Section.objects.filter(id=id).first()
        if not section:
            raise ValueError("Section not found.")
        section.is_archived = not section.is_archived
        if section.is_archived:
            section.status = "ARCHIVED"
            section.is_active = False
        else:
            section.status = "ACTIVE"
            section.is_active = True
        section.save()
        return section

    @strawberry.mutation(description="Save class-section mappings for an organization, campus, session, and shift")
    def save_class_section_mappings(
        self,
        info: Info,
        input: SaveClassSectionMappingsInput,
    ) -> list[ClassSectionMappingType]:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            if first_org:
                org_id = first_org.id
            else:
                raise ValueError("Organization is required.")

        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError(f"Organization with ID {org_id} not found.")

        campus = Campus.objects.filter(id=input.campus_id, organization=org).first() if input.campus_id else Campus.objects.filter(organization=org).first()
        session = AcademicSession.objects.filter(id=input.academic_session_id, organization=org).first() if input.academic_session_id else AcademicSession.objects.filter(organization=org, is_current=True).first()
        shift = Shift.objects.filter(id=input.shift_id, organization=org).first() if input.shift_id else Shift.objects.filter(organization=org).first()

        for entry in input.mappings:
            class_level = ClassLevel.objects.filter(id=entry.class_level_id, organization=org).first()
            if not class_level:
                continue

            base_filter = {
                "organization": org,
                "class_level": class_level,
            }
            if campus:
                base_filter["campus"] = campus
            if session:
                base_filter["academic_session"] = session
            if shift:
                base_filter["shift"] = shift

            ClassSectionMapping.objects.filter(**base_filter).delete()

            for sec_id in entry.section_ids:
                section = Section.objects.filter(id=sec_id, organization=org).first()
                if section:
                    ClassSectionMapping.objects.create(
                        organization=org,
                        campus=campus,
                        academic_session=session,
                        shift=shift,
                        class_level=class_level,
                        section=section,
                        is_active=True,
                    )

        ret_filter = {"organization": org}
        if campus:
            ret_filter["campus"] = campus
        if session:
            ret_filter["academic_session"] = session
        if shift:
            ret_filter["shift"] = shift

        return list(
            ClassSectionMapping.objects.filter(**ret_filter).select_related(
                "organization", "campus", "academic_session", "shift", "class_level", "section"
            ).order_by("class_level__display_order", "section__display_order")
        )

    @strawberry.mutation(description="Remove all mappings for a specific class")
    def remove_class_section_mapping(
        self,
        info: Info,
        class_level_id: strawberry.ID,
        organization_id: Optional[strawberry.ID] = None,
        campus_id: Optional[strawberry.ID] = None,
        academic_session_id: Optional[strawberry.ID] = None,
        shift_id: Optional[strawberry.ID] = None,
    ) -> bool:
        user = get_user_from_info(info)
        org_id = organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id

        filters = {"class_level_id": class_level_id}
        if org_id:
            filters["organization_id"] = org_id
        if campus_id:
            filters["campus_id"] = campus_id
        if academic_session_id:
            filters["academic_session_id"] = academic_session_id
        if shift_id:
            filters["shift_id"] = shift_id

        ClassSectionMapping.objects.filter(**filters).delete()
        return True

    @strawberry.mutation(description="Update a Number Series configuration")
    def update_number_series(
        self,
        info: Info,
        id: strawberry.ID,
        input: NumberSeriesInput,
    ) -> NumberSeriesType:
        series = NumberSeries.objects.filter(id=id).first()
        if not series:
            raise ValueError("Number series not found.")

        if input.name is not None:
            series.name = input.name.strip()
        if input.prefix is not None:
            series.prefix = input.prefix.strip()
        if input.suffix is not None:
            series.suffix = input.suffix.strip()
        if input.padding_digits is not None:
            series.padding_digits = max(1, min(10, input.padding_digits))
        if input.reset_rule is not None:
            series.reset_rule = input.reset_rule
        if input.campus_code_preview is not None:
            series.campus_code_preview = input.campus_code_preview.strip()
        if input.session_preview is not None:
            series.session_preview = input.session_preview.strip()
        if input.include_campus is not None:
            series.include_campus = input.include_campus
        if input.include_session is not None:
            series.include_session = input.include_session
        if input.include_financial_year is not None:
            series.include_financial_year = input.include_financial_year
        if input.is_archived is not None:
            series.is_archived = input.is_archived
        if input.display_order is not None:
            series.display_order = input.display_order

        series.save()
        return series

    @strawberry.mutation(description="Toggle archive status of a Number Series")
    def toggle_archive_number_series(self, info: Info, id: strawberry.ID) -> NumberSeriesType:
        series = NumberSeries.objects.filter(id=id).first()
        if not series:
            raise ValueError("Number series not found.")
        series.is_archived = not series.is_archived
        series.save()
        return series

    @strawberry.mutation(description="Reset allocated sequence number counter to 0")
    def reset_number_series_sequence(self, info: Info, id: strawberry.ID) -> NumberSeriesType:
        series = NumberSeries.objects.filter(id=id).first()
        if not series:
            raise ValueError("Number series not found.")
        series.current_sequence = 0
        series.save()
        return series

    @strawberry.mutation(description="Create a new custom Number Series")
    def create_number_series(self, info: Info, input: NumberSeriesInput) -> NumberSeriesType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            if first_org:
                org_id = first_org.id
            else:
                raise ValueError("Organization is required.")

        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization not found.")

        name = (input.name or "New Series").strip()
        code = (input.code or name.lower().replace(" ", ".")).strip()

        if NumberSeries.objects.filter(organization=org, code=code).exists():
            raise ValueError(f"Series with code '{code}' already exists in {org.name}.")

        series = NumberSeries.objects.create(
            organization=org,
            name=name,
            code=code,
            prefix=input.prefix.strip() if input.prefix else "",
            suffix=input.suffix.strip() if input.suffix else "",
            padding_digits=input.padding_digits or 5,
            reset_rule=input.reset_rule or "NEVER",
            campus_code_preview=input.campus_code_preview or "MAIN",
            session_preview=input.session_preview or "2026-27",
            include_campus=input.include_campus or False,
            include_session=input.include_session or False,
            include_financial_year=input.include_financial_year or False,
            display_order=input.display_order or 99,
        )
        return series

    @strawberry.mutation(description="Create or update working days configuration for an academic session")
    def save_working_days_config(
        self,
        info: Info,
        input: WorkingDaysConfigInput,
    ) -> WorkingDaysConfigType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            if first_org:
                org_id = first_org.id
            else:
                raise ValueError("Organization is required.")

        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization not found.")

        session = AcademicSession.objects.filter(id=input.academic_session_id).first()
        if not session:
            raise ValueError("Academic session not found.")

        config = None
        if input.id:
            config = WorkingDaysConfig.objects.filter(id=input.id).first()
        if not config:
            config = WorkingDaysConfig.objects.filter(
                organization=org,
                academic_session=session,
            ).first()

        if not config:
            config = WorkingDaysConfig(
                organization=org,
                academic_session=session,
            )

        if input.saturday_rule is not None:
            config.saturday_rule = input.saturday_rule
        if input.monday_working is not None:
            config.monday_working = input.monday_working
        if input.monday_half_day is not None:
            config.monday_half_day = input.monday_half_day
        if input.monday_half_day_time is not None:
            config.monday_half_day_time = input.monday_half_day_time
        if input.tuesday_working is not None:
            config.tuesday_working = input.tuesday_working
        if input.tuesday_half_day is not None:
            config.tuesday_half_day = input.tuesday_half_day
        if input.tuesday_half_day_time is not None:
            config.tuesday_half_day_time = input.tuesday_half_day_time
        if input.wednesday_working is not None:
            config.wednesday_working = input.wednesday_working
        if input.wednesday_half_day is not None:
            config.wednesday_half_day = input.wednesday_half_day
        if input.wednesday_half_day_time is not None:
            config.wednesday_half_day_time = input.wednesday_half_day_time
        if input.thursday_working is not None:
            config.thursday_working = input.thursday_working
        if input.thursday_half_day is not None:
            config.thursday_half_day = input.thursday_half_day
        if input.thursday_half_day_time is not None:
            config.thursday_half_day_time = input.thursday_half_day_time
        if input.friday_working is not None:
            config.friday_working = input.friday_working
        if input.friday_half_day is not None:
            config.friday_half_day = input.friday_half_day
        if input.friday_half_day_time is not None:
            config.friday_half_day_time = input.friday_half_day_time
        if input.saturday_working is not None:
            config.saturday_working = input.saturday_working
        if input.saturday_half_day is not None:
            config.saturday_half_day = input.saturday_half_day
        if input.saturday_half_day_time is not None:
            config.saturday_half_day_time = input.saturday_half_day_time
        if input.sunday_working is not None:
            config.sunday_working = input.sunday_working
        if input.sunday_half_day is not None:
            config.sunday_half_day = input.sunday_half_day
        if input.sunday_half_day_time is not None:
            config.sunday_half_day_time = input.sunday_half_day_time
        if input.status is not None:
            config.status = input.status
        if input.is_archived is not None:
            config.is_archived = input.is_archived

        config.save()
        return config

    @strawberry.mutation(description="Toggle archive status of a Working Days Configuration")
    def toggle_archive_working_days_config(self, info: Info, id: strawberry.ID) -> WorkingDaysConfigType:
        config = WorkingDaysConfig.objects.filter(id=id).first()
        if not config:
            raise ValueError("Working days configuration not found.")
        config.is_archived = not config.is_archived
        config.save()
        return config

    @strawberry.mutation(description="Delete a Working Days Configuration")
    def delete_working_days_config(self, info: Info, id: strawberry.ID) -> bool:
        config = WorkingDaysConfig.objects.filter(id=id).first()
        if not config:
            raise ValueError("Working days configuration not found.")
        config.delete()
        return True

    @strawberry.mutation(description="Create or update a Holiday event")
    def save_holiday(
        self,
        info: Info,
        input: HolidayInput,
    ) -> HolidayType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            if first_org:
                org_id = first_org.id
            else:
                raise ValueError("Organization is required.")

        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization not found.")

        # Parse date
        from datetime import datetime
        try:
            if "/" in input.date:
                parsed_date = datetime.strptime(input.date, "%d/%m/%Y").date()
            else:
                parsed_date = datetime.strptime(input.date, "%Y-%m-%d").date()
        except Exception:
            from django.utils.dateparse import parse_date
            parsed_date = parse_date(input.date)
            if not parsed_date:
                raise ValueError(f"Invalid date format: {input.date}. Use YYYY-MM-DD or DD/MM/YYYY.")

        holiday = None
        if input.id:
            holiday = Holiday.objects.filter(id=input.id).first()
        if not holiday:
            holiday = Holiday(organization=org)

        holiday.organization = org
        holiday.name = input.name.strip()
        holiday.date = parsed_date
        if input.scope is not None:
            holiday.scope = input.scope.strip().upper()
        if input.is_recurring is not None:
            holiday.is_recurring = input.is_recurring
        if input.is_optional is not None:
            holiday.is_optional = input.is_optional
        if input.status is not None:
            holiday.status = input.status.strip().upper()
        if input.is_archived is not None:
            holiday.is_archived = input.is_archived
        if input.description is not None:
            holiday.description = input.description.strip()

        if input.academic_session_id:
            holiday.academic_session_id = input.academic_session_id
        if input.campus_id:
            holiday.campus_id = input.campus_id

        holiday.save()
        return holiday

    @strawberry.mutation(description="Toggle archive status of a Holiday")
    def toggle_archive_holiday(self, info: Info, id: strawberry.ID) -> HolidayType:
        holiday = Holiday.objects.filter(id=id).first()
        if not holiday:
            raise ValueError("Holiday not found.")
        holiday.is_archived = not holiday.is_archived
        holiday.save()
        return holiday

    @strawberry.mutation(description="Delete a Holiday")
    def delete_holiday(self, info: Info, id: strawberry.ID) -> bool:
        holiday = Holiday.objects.filter(id=id).first()
        if not holiday:
            raise ValueError("Holiday not found.")
        holiday.delete()
        return True

    @strawberry.mutation(description="Create or update a Calendar Event")
    def save_calendar_event(
        self,
        info: Info,
        input: CalendarEventInput,
    ) -> CalendarEventType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            if first_org:
                org_id = first_org.id
            else:
                raise ValueError("Organization is required.")

        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization not found.")

        from datetime import datetime
        from django.utils.dateparse import parse_date, parse_time

        def parse_any_date(val: str):
            if not val:
                return None
            try:
                if "/" in val:
                    return datetime.strptime(val, "%d/%m/%Y").date()
                return datetime.strptime(val, "%Y-%m-%d").date()
            except Exception:
                return parse_date(val)

        def parse_any_time(val: Optional[str]):
            if not val:
                return None
            val_clean = val.strip()
            try:
                if "AM" in val_clean.upper() or "PM" in val_clean.upper():
                    return datetime.strptime(val_clean.upper(), "%I:%M %p").time()
                if len(val_clean.split(":")) == 2:
                    return datetime.strptime(val_clean, "%H:%M").time()
                return datetime.strptime(val_clean, "%H:%M:%S").time()
            except Exception:
                return parse_time(val_clean)

        start_d = parse_any_date(input.start_date)
        if not start_d:
            raise ValueError(f"Invalid start date: {input.start_date}")

        end_d = parse_any_date(input.end_date) if input.end_date else start_d
        if not end_d:
            end_d = start_d

        if end_d < start_d:
            end_d = start_d

        event = None
        if input.id:
            event = CalendarEvent.objects.filter(id=input.id).first()
        if not event:
            event = CalendarEvent(organization=org)

        event.organization = org
        event.title = input.title.strip()
        event.description = input.description.strip() if input.description else ""
        if input.event_type:
            event.event_type = input.event_type.strip().upper()
        event.start_date = start_d
        event.end_date = end_d
        event.is_all_day = bool(input.is_all_day)

        if not event.is_all_day:
            event.start_time = parse_any_time(input.start_time)
            event.end_time = parse_any_time(input.end_time)
        else:
            event.start_time = None
            event.end_time = None

        if input.audience:
            event.audience = input.audience.strip().upper()
        if input.status:
            event.status = input.status.strip().upper()
        if input.is_archived is not None:
            event.is_archived = input.is_archived
        if input.location is not None:
            event.location = input.location.strip()

        if input.academic_session_id and input.academic_session_id != "ALL":
            event.academic_session_id = input.academic_session_id
        else:
            event.academic_session = None

        if input.campus_id and input.campus_id != "ALL":
            event.campus_id = input.campus_id
        else:
            event.campus = None

        if input.class_level_id and input.class_level_id != "ALL":
            event.class_level_id = input.class_level_id
        else:
            event.class_level = None

        if input.section_id and input.section_id != "ALL":
            event.section_id = input.section_id
        else:
            event.section = None

        event.save()
        return event

    @strawberry.mutation(description="Delete a Calendar Event")
    def delete_calendar_event(self, info: Info, id: strawberry.ID) -> bool:
        event = CalendarEvent.objects.filter(id=id).first()
        if not event:
            raise ValueError("Calendar event not found.")
        event.delete()
        return True

    @strawberry.mutation(description="Toggle publish status of a Calendar Event")
    def toggle_publish_calendar_event(self, info: Info, id: strawberry.ID) -> CalendarEventType:
        event = CalendarEvent.objects.filter(id=id).first()
        if not event:
            raise ValueError("Calendar event not found.")
        event.status = "DRAFT" if event.status == "PUBLISHED" else "PUBLISHED"
        event.save()
        return event

    @strawberry.mutation(description="Toggle archive status of a Calendar Event")
    def toggle_archive_calendar_event(self, info: Info, id: strawberry.ID) -> CalendarEventType:
        event = CalendarEvent.objects.filter(id=id).first()
        if not event:
            raise ValueError("Calendar event not found.")
        event.is_archived = not event.is_archived
        event.save()
        return event

    # ─── Shift Mutations ───────────────────────────────────────────────────────
    @strawberry.mutation(description="Create or update an Academic Shift")
    def save_shift(self, info: Info, input: ShiftInput) -> ShiftType:
        from datetime import datetime
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            org_id = first_org.id if first_org else None
        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization required.")

        def parse_t(val):
            if not val:
                return None
            v = val.strip()
            if not v:
                return None
            for fmt in ("%I:%M %p", "%I:%M%p", "%H:%M", "%H:%M:%S"):
                try:
                    return datetime.strptime(v, fmt).time()
                except ValueError:
                    pass
            return None

        if input.id:
            shift = Shift.objects.filter(id=input.id, organization=org).first()
            if not shift:
                raise ValueError("Shift not found.")
        else:
            shift = Shift(organization=org)

        shift.name = input.name.strip()
        if input.code is not None:
            shift.code = input.code.strip() if input.code else f"SHIFT-{shift.name.upper()}"
        elif not shift.code:
            shift.code = f"SHIFT-{shift.name.upper()}"

        if input.shift_type:
            shift.shift_type = input.shift_type.strip()
        if input.start_time is not None:
            shift.start_time = parse_t(input.start_time)
        if input.end_time is not None:
            shift.end_time = parse_t(input.end_time)
        if input.late_threshold is not None:
            shift.late_threshold = parse_t(input.late_threshold)
        if input.status:
            shift.status = input.status.strip().upper()
        if input.is_active is not None:
            shift.is_active = input.is_active
        if input.is_archived is not None:
            shift.is_archived = input.is_archived
        if input.display_order is not None:
            shift.display_order = input.display_order

        shift.save()
        return shift

    @strawberry.mutation(description="Delete an Academic Shift")
    def delete_shift(self, info: Info, id: strawberry.ID) -> bool:
        shift = Shift.objects.filter(id=id).first()
        if not shift:
            raise ValueError("Shift not found.")
        shift.delete()
        return True

    @strawberry.mutation(description="Toggle status of a Shift")
    def toggle_shift_status(self, info: Info, id: strawberry.ID) -> ShiftType:
        shift = Shift.objects.filter(id=id).first()
        if not shift:
            raise ValueError("Shift not found.")
        shift.status = "INACTIVE" if shift.status == "ACTIVE" else "ACTIVE"
        shift.save()
        return shift

    @strawberry.mutation(description="Toggle archive status of a Shift")
    def toggle_shift_archive(self, info: Info, id: strawberry.ID) -> ShiftType:
        shift = Shift.objects.filter(id=id).first()
        if not shift:
            raise ValueError("Shift not found.")
        shift.is_archived = not shift.is_archived
        shift.status = "ARCHIVED" if shift.is_archived else "ACTIVE"
        shift.save()
        return shift

    # ─── Room Mutations ────────────────────────────────────────────────────────
    @strawberry.mutation(description="Create or update a Room")
    def save_room(self, info: Info, input: RoomInput) -> RoomType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            org_id = first_org.id if first_org else None
        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization required.")

        if input.id:
            room = Room.objects.filter(id=input.id, organization=org).first()
            if not room:
                raise ValueError("Room not found.")
        else:
            room = Room(organization=org)

        room.number = input.number.strip()
        room.name = input.name.strip()
        if input.room_type:
            room.room_type = input.room_type.strip()
        if input.capacity is not None:
            room.capacity = input.capacity
        if input.status:
            room.status = input.status.strip().upper()
        if input.campus_id:
            room.campus_id = input.campus_id

        room.save()
        return room

    @strawberry.mutation(description="Delete a Room")
    def delete_room(self, info: Info, id: strawberry.ID) -> bool:
        room = Room.objects.filter(id=id).first()
        if not room:
            raise ValueError("Room not found.")
        room.delete()
        return True

    @strawberry.mutation(description="Toggle status of a Room")
    def toggle_room_status(self, info: Info, id: strawberry.ID) -> RoomType:
        room = Room.objects.filter(id=id).first()
        if not room:
            raise ValueError("Room not found.")
        room.status = "INACTIVE" if room.status == "ACTIVE" else "ACTIVE"
        room.save()
        return room

    # ─── House Mutations ───────────────────────────────────────────────────────
    @strawberry.mutation(description="Create or update a House")
    def save_house(self, info: Info, input: HouseInput) -> HouseType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            org_id = first_org.id if first_org else None
        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization required.")

        if input.id:
            house = House.objects.filter(id=input.id, organization=org).first()
            if not house:
                raise ValueError("House not found.")
        else:
            house = House(organization=org)

        house.name = input.name.strip()
        if input.color:
            house.color = input.color.strip()
        if input.mentor is not None:
            house.mentor = input.mentor.strip()
        if input.status:
            house.status = input.status.strip().upper()

        house.save()
        return house

    @strawberry.mutation(description="Delete a House")
    def delete_house(self, info: Info, id: strawberry.ID) -> bool:
        house = House.objects.filter(id=id).first()
        if not house:
            raise ValueError("House not found.")
        house.delete()
        return True

    @strawberry.mutation(description="Toggle status of a House")
    def toggle_house_status(self, info: Info, id: strawberry.ID) -> HouseType:
        house = House.objects.filter(id=id).first()
        if not house:
            raise ValueError("House not found.")
        house.status = "INACTIVE" if house.status == "ACTIVE" else "ACTIVE"
        house.save()
        return house

    @strawberry.mutation(description="Toggle archive status of a House")
    def toggle_house_archive(self, info: Info, id: strawberry.ID) -> HouseType:
        house = House.objects.filter(id=id).first()
        if not house:
            raise ValueError("House not found.")
        house.is_archived = not house.is_archived
        house.status = "ARCHIVED" if house.is_archived else "ACTIVE"
        house.save()
        return house

    # ─── Subject Category Mutations ───────────────────────────────────────────
    @strawberry.mutation(description="Create or update a Subject Category")
    def save_subject_category(self, info: Info, input: SubjectCategoryInput) -> SubjectCategoryType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            org_id = first_org.id if first_org else None
        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization required.")

        if input.id:
            cat = SubjectCategory.objects.filter(id=input.id, organization=org).first()
            if not cat:
                raise ValueError("Subject Category not found.")
        else:
            cat = SubjectCategory(organization=org)

        cat.name = input.name.strip()
        cat.code = input.code.strip()
        if input.description is not None:
            cat.description = input.description.strip()
        if input.display_order is not None:
            cat.display_order = input.display_order

        cat.save()
        return cat

    @strawberry.mutation(description="Delete a Subject Category")
    def delete_subject_category(self, info: Info, id: strawberry.ID) -> bool:
        cat = SubjectCategory.objects.filter(id=id).first()
        if not cat:
            raise ValueError("Subject category not found.")
        cat.delete()
        return True

    # ─── Subject Mutations ─────────────────────────────────────────────────────
    @strawberry.mutation(description="Create or update a Subject")
    def save_subject(self, info: Info, input: SubjectInput) -> SubjectType:
        user = get_user_from_info(info)
        org_id = input.organization_id
        if not org_id and user and user.organization and not user.is_superuser:
            org_id = user.organization.id
        if not org_id:
            first_org = Organization.objects.first()
            org_id = first_org.id if first_org else None
        org = Organization.objects.filter(id=org_id).first()
        if not org:
            raise ValueError("Organization required.")

        if input.id:
            subj = Subject.objects.filter(id=input.id, organization=org).first()
            if not subj:
                raise ValueError("Subject not found.")
        else:
            subj = Subject(organization=org)

        subj.code = input.code.strip()
        subj.name = input.name.strip()
        if input.short_name is not None:
            subj.short_name = input.short_name.strip()
        if input.category:
            subj.category = input.category.strip()
        if input.status:
            subj.status = input.status.strip().upper()
        if input.description is not None:
            subj.description = input.description.strip()
        if input.display_order is not None:
            subj.display_order = input.display_order

        subj.save()
        return subj

    @strawberry.mutation(description="Delete a Subject")
    def delete_subject(self, info: Info, id: strawberry.ID) -> bool:
        subj = Subject.objects.filter(id=id).first()
        if not subj:
            raise ValueError("Subject not found.")
        subj.delete()
        return True

    @strawberry.mutation(description="Toggle status of a Subject")
    def toggle_subject_status(self, info: Info, id: strawberry.ID) -> SubjectType:
        subj = Subject.objects.filter(id=id).first()
        if not subj:
            raise ValueError("Subject not found.")
        subj.status = "INACTIVE" if subj.status == "ACTIVE" else "ACTIVE"
        subj.save()
        return subj

    @strawberry.mutation(description="Toggle archive status of a Subject")
    def toggle_subject_archive(self, info: Info, id: strawberry.ID) -> SubjectType:
        subj = Subject.objects.filter(id=id).first()
        if not subj:
            raise ValueError("Subject not found.")
        subj.is_archived = not subj.is_archived
        subj.status = "ARCHIVED" if subj.is_archived else "ACTIVE"
        subj.save()
        return subj

    @strawberry.mutation(description="Save or update a SubjectMapping")
    def save_subject_mapping(self, info: Info, input: SubjectMappingInput) -> SubjectMappingType:
        user = get_user_from_info(info)
        org_id = input.organization_id or (user.organization.id if user and user.organization else None)
        if not org_id:
            raise ValueError("Organization is required.")

        if input.id:
            mapping = SubjectMapping.objects.filter(id=input.id).first()
            if not mapping:
                raise ValueError("SubjectMapping not found.")
        else:
            mapping = SubjectMapping(organization_id=org_id)

        mapping.academic_session_id = input.academic_session_id
        mapping.campus_id = input.campus_id
        mapping.class_level_id = input.class_level_id
        mapping.subject_id = input.subject_id
        mapping.shift_id = input.shift_id
        mapping.section_id = input.section_id
        mapping.teacher_id = input.teacher_id
        if input.weekly_periods is not None:
            mapping.weekly_periods = input.weekly_periods
        if input.category:
            mapping.category = input.category
        if input.include_in_exam is not None:
            mapping.include_in_exam = input.include_in_exam
        if input.assessment_type:
            mapping.assessment_type = input.assessment_type
        if input.is_extra is not None:
            mapping.is_extra = input.is_extra
        if input.is_active is not None:
            mapping.is_active = input.is_active

        mapping.save()
        return mapping

    @strawberry.mutation(description="Bulk save or update SubjectMappings")
    def bulk_save_subject_mappings(self, info: Info, mappings: list[SubjectMappingInput]) -> list[SubjectMappingType]:
        results = []
        for m_input in mappings:
            saved = self.save_subject_mapping(info, m_input)
            results.append(saved)
        return results

    @strawberry.mutation(description="Delete a SubjectMapping")
    def delete_subject_mapping(self, info: Info, id: strawberry.ID) -> bool:
        mapping = SubjectMapping.objects.filter(id=id).first()
        if not mapping:
            raise ValueError("SubjectMapping not found.")
        mapping.delete()
        return True

    @strawberry.mutation(description="Save or update CurriculumTemplate")
    def save_curriculum_template(self, info: Info, input: CurriculumTemplateInput) -> CurriculumTemplateType:
        user = get_user_from_info(info)
        org_id = input.organization_id or (user.organization.id if user and user.organization else None)
        if not org_id:
            raise ValueError("Organization is required.")

        if input.id:
            tmpl = CurriculumTemplate.objects.filter(id=input.id).first()
            if not tmpl:
                raise ValueError("CurriculumTemplate not found.")
        else:
            tmpl = CurriculumTemplate(organization_id=org_id)

        tmpl.code = input.code
        tmpl.name = input.name
        if input.board:
            tmpl.board = input.board
        if input.class_name:
            tmpl.class_name = input.class_name
        if input.class_level_id:
            tmpl.class_level_id = input.class_level_id
        if input.version:
            tmpl.version = input.version
        if input.description is not None:
            tmpl.description = input.description
        if input.status:
            tmpl.status = input.status
        tmpl.save()

        # Update subjects if provided
        if input.subjects is not None:
            tmpl.template_subjects.all().delete()
            for s_in in input.subjects:
                CurriculumTemplateSubject.objects.create(
                    template=tmpl,
                    subject_id=s_in.subject_id,
                    subject_code=s_in.subject_code,
                    subject_name=s_in.subject_name,
                    teacher_rule=s_in.teacher_rule or "Auto on apply",
                    weekly_periods=s_in.weekly_periods or 4,
                    category=s_in.category or "Core",
                    include_in_exam=s_in.include_in_exam if s_in.include_in_exam is not None else True,
                    assessment_type=s_in.assessment_type or "Theory",
                    order=s_in.order or 1,
                )

        return tmpl

    @strawberry.mutation(description="Delete a CurriculumTemplate")
    def delete_curriculum_template(self, info: Info, id: strawberry.ID) -> bool:
        tmpl = CurriculumTemplate.objects.filter(id=id).first()
        if not tmpl:
            raise ValueError("CurriculumTemplate not found.")
        tmpl.delete()
        return True

    @strawberry.mutation(description="Apply Curriculum Template to class sections to create Subject Mappings")
    def apply_curriculum_template(
        self,
        info: Info,
        template_id: strawberry.ID,
        academic_session_id: strawberry.ID,
        campus_id: strawberry.ID,
        class_level_id: strawberry.ID,
        section_ids: Optional[list[strawberry.ID]] = None,
    ) -> list[SubjectMappingType]:
        tmpl = CurriculumTemplate.objects.filter(id=template_id).prefetch_related("template_subjects").first()
        if not tmpl:
            raise ValueError("CurriculumTemplate not found.")

        created_mappings = []
        target_sections = section_ids if section_ids else [None]

        for s_id in target_sections:
            for s_item in tmpl.template_subjects.all():
                subject_obj = s_item.subject
                if not subject_obj:
                    subject_obj = Subject.objects.filter(
                        organization=tmpl.organization,
                        code__iexact=s_item.subject_code
                    ).first()
                if not subject_obj:
                    subject_obj = Subject.objects.create(
                        organization=tmpl.organization,
                        code=s_item.subject_code,
                        name=s_item.subject_name,
                        category=s_item.category,
                    )

                mapping, _ = SubjectMapping.objects.update_or_create(
                    organization=tmpl.organization,
                    academic_session_id=academic_session_id,
                    campus_id=campus_id,
                    class_level_id=class_level_id,
                    section_id=s_id,
                    subject=subject_obj,
                    defaults={
                        "weekly_periods": s_item.weekly_periods,
                        "category": s_item.category,
                        "include_in_exam": s_item.include_in_exam,
                        "assessment_type": s_item.assessment_type,
                        "is_active": True,
                    }
                )
                created_mappings.append(mapping)

        return created_mappings

    @strawberry.mutation(description="Save or update AcademicStream")
    def save_academic_stream(self, info: Info, input: AcademicStreamInput) -> AcademicStreamType:
        user = get_user_from_info(info)
        org_id = input.organization_id or (user.organization.id if user and user.organization else None)
        if not org_id:
            raise ValueError("Organization is required.")

        if input.id:
            stream = AcademicStream.objects.filter(id=input.id).first()
            if not stream:
                raise ValueError("AcademicStream not found.")
        else:
            stream = AcademicStream(organization_id=org_id)

        stream.code = input.code
        stream.name = input.name
        if input.description is not None:
            stream.description = input.description
        if input.display_order is not None:
            stream.display_order = input.display_order
        stream.save()
        return stream

    @strawberry.mutation(description="Delete an AcademicStream")
    def delete_academic_stream(self, info: Info, id: strawberry.ID) -> bool:
        stream = AcademicStream.objects.filter(id=id).first()
        if not stream:
            raise ValueError("AcademicStream not found.")
        stream.delete()
        return True

    @strawberry.mutation(description="Run Academic Promotion Wizard")
    def run_academic_promotion(self, info: Info, input: RunPromotionInput) -> PromotionResultType:
        user = get_user_from_info(info)
        org_id = input.organization_id or (user.organization.id if user and user.organization else None)
        if not org_id:
            raise ValueError("Organization is required.")

        from_sess = AcademicSession.objects.filter(id=input.from_session_id).first()
        to_sess = AcademicSession.objects.filter(id=input.to_session_id).first()
        if not from_sess or not to_sess:
            raise ValueError("Valid source and target academic sessions are required.")

        mappings_qs = SubjectMapping.objects.filter(
            organization_id=org_id,
            academic_session_id=from_sess.id,
            is_active=True,
        )

        promoted_count = 0
        if input.copy_subject_mapping:
            for sm in mappings_qs:
                SubjectMapping.objects.update_or_create(
                    organization_id=org_id,
                    academic_session=to_sess,
                    campus=sm.campus,
                    shift=sm.shift,
                    class_level=sm.class_level,
                    section=sm.section,
                    subject=sm.subject,
                    defaults={
                        "teacher": sm.teacher if input.copy_teachers else None,
                        "weekly_periods": sm.weekly_periods if input.copy_weekly_periods else 4,
                        "category": sm.category,
                        "include_in_exam": sm.include_in_exam if input.copy_assessment_rules else True,
                        "assessment_type": sm.assessment_type if input.copy_assessment_rules else "Theory",
                        "is_active": True,
                    }
                )
                promoted_count += 1

        summary = (
            f"Successfully promoted academic configuration from {from_sess.name} to {to_sess.name}. "
            f"Promoted {promoted_count} subject mappings."
        )

        log = PromotionLog.objects.create(
            organization_id=org_id,
            from_session=from_sess,
            to_session=to_sess,
            source_class=input.source_class or "All classes",
            target_class=input.target_class or "All classes",
            options_json={
                "copy_subject_mapping": input.copy_subject_mapping,
                "copy_teachers": input.copy_teachers,
                "copy_curriculum": input.copy_curriculum,
                "copy_weekly_periods": input.copy_weekly_periods,
                "copy_grading_rules": input.copy_grading_rules,
                "copy_assessment_rules": input.copy_assessment_rules,
            },
            status="SUCCESS",
            summary=summary,
            records_promoted=promoted_count,
        )

        return PromotionResultType(
            success=True,
            message=summary,
            records_promoted=promoted_count,
            log=log,
        )




    @strawberry.mutation(description="Save or update staff attendance for an employee")
    def save_staff_attendance(self, info: Info, input: StaffAttendanceInput) -> StaffAttendanceType:
        user = get_user_from_info(info)
        org_id = input.organization_id or (user.organization.id if user and user.organization else 1)
        from datetime import datetime
        d = datetime.strptime(input.date[:10], "%Y-%m-%d").date()
        t_in = datetime.strptime(input.in_time[:5], "%H:%M").time() if input.in_time else None
        t_out = datetime.strptime(input.out_time[:5], "%H:%M").time() if input.out_time else None

        rec, _ = StaffAttendance.objects.update_or_create(
            organization_id=org_id,
            teacher_id=input.teacher_id,
            date=d,
            defaults={
                "status": input.status.upper(),
                "in_time": t_in,
                "out_time": t_out,
                "shift_id": input.shift_id,
                "remarks": input.remarks or "",
            }
        )
        return rec

    @strawberry.mutation(description="Bulk save staff attendance")
    def bulk_save_staff_attendance(self, info: Info, records: list[StaffAttendanceInput]) -> list[StaffAttendanceType]:
        results = []
        for inp in records:
            results.append(self.save_staff_attendance(info, inp))
        return results

    @strawberry.mutation(description="Save or update student attendance")
    def save_student_attendance(self, info: Info, input: StudentAttendanceInput) -> StudentAttendanceType:
        user = get_user_from_info(info)
        org_id = input.organization_id or (user.organization.id if user and user.organization else 1)
        from datetime import datetime
        d = datetime.strptime(input.date[:10], "%Y-%m-%d").date()

        rec, _ = StudentAttendance.objects.update_or_create(
            organization_id=org_id,
            student_id=input.student_id,
            date=d,
            defaults={
                "class_level_id": input.class_level_id,
                "section_id": input.section_id,
                "status": input.status.upper(),
                "remarks": input.remarks or "",
            }
        )
        return rec

    @strawberry.mutation(description="Bulk save student attendance")
    def bulk_save_student_attendance(self, info: Info, records: list[StudentAttendanceInput]) -> list[StudentAttendanceType]:
        results = []
        for inp in records:
            results.append(self.save_student_attendance(info, inp))
        return results

    @strawberry.mutation(description="Submit a leave request")
    def save_leave_request(self, info: Info, input: LeaveRequestInput) -> LeaveRequestType:
        user = get_user_from_info(info)
        org_id = input.organization_id or (user.organization.id if user and user.organization else 1)
        from datetime import datetime
        f_d = datetime.strptime(input.from_date[:10], "%Y-%m-%d").date()
        t_d = datetime.strptime(input.to_date[:10], "%Y-%m-%d").date()

        rec = LeaveRequest.objects.create(
            organization_id=org_id,
            teacher_id=input.teacher_id,
            leave_type=input.leave_type.upper(),
            from_date=f_d,
            to_date=t_d,
            days_count=input.days_count or 1.0,
            reason=input.reason or "",
            status="PENDING",
        )
        return rec

    @strawberry.mutation(description="Approve or reject a leave request")
    def update_leave_status(
        self,
        info: Info,
        id: strawberry.ID,
        status: str,
        rejection_reason: Optional[str] = "",
    ) -> LeaveRequestType:
        rec = LeaveRequest.objects.get(id=id)
        rec.status = status.upper()
        if rejection_reason:
            rec.rejection_reason = rejection_reason
        rec.save()
        return rec


schema = strawberry.Schema(query=Query, mutation=Mutation)

