import json
from typing import Optional
import strawberry
from strawberry import auto
import strawberry_django
from .models import (
    Country, State, City, Organization, SystemMenu, MenuGroup,
    FormFieldConfig, Teacher, Student, AcademicSession, OrganizationMenuConfig
)


@strawberry_django.type(Country)
class CountryType:
    id: auto
    name: auto
    code: auto
    phone_code: auto
    currency_code: auto
    is_active: auto


@strawberry_django.type(State)
class StateType:
    id: auto
    name: auto
    code: auto
    country: Optional[CountryType]
    is_active: auto


@strawberry_django.type(City)
class CityType:
    id: auto
    name: auto
    code: auto
    state: Optional[StateType]
    is_active: auto


@strawberry_django.type(Organization)
class OrganizationType:
    id: auto
    name: auto
    code: auto
    org_type: auto
    tagline: auto
    established_year: auto
    affiliation_board: auto
    registration_number: auto
    affiliation_number: auto
    principal_or_director_name: auto
    principal_or_director_email: auto
    logo: auto
    website: auto
    phone: auto
    alternate_phone: auto
    email: auto
    address_line1: auto
    address_line2: auto
    country: Optional[CountryType]
    state: Optional[StateType]
    city: Optional[CityType]
    postal_code: auto
    address: auto
    tax_or_gst_number: auto
    pan_number: auto
    currency_code: auto
    timezone: auto
    is_active: auto
    created_at: auto
    updated_at: auto

    @strawberry.field(description="Assigned Menu Group for this organization")
    def menu_group_name(self) -> Optional[str]:
        return self.menu_group.name if self.menu_group_id else None

    @strawberry.field(description="ID of the assigned Menu Group")
    def menu_group_id_value(self) -> Optional[strawberry.ID]:
        return strawberry.ID(str(self.menu_group_id)) if self.menu_group_id else None

    @strawberry.field(description="Convenience string field for City name")
    def city_name(self) -> Optional[str]:
        return self.city.name if self.city else None

    @strawberry.field(description="Convenience string field for State name")
    def state_name(self) -> Optional[str]:
        return self.state.name if self.state else None

    @strawberry.field(description="Convenience string field for Country name")
    def country_name(self) -> Optional[str]:
        return self.country.name if self.country else None

    @strawberry.field(description="Total enrolled students in this organization")
    def student_count(self) -> int:
        from accounts.models import User
        return User.objects.filter(organization_id=self.id, role__name__icontains="Student").count()

    @strawberry.field(description="Total employed staff and faculty in this organization")
    def employee_count(self) -> int:
        from accounts.models import User
        return User.objects.filter(organization_id=self.id).exclude(role__name__icontains="Student").count()

    @strawberry.field(description="Total system menus accessible to this organization")
    def menu_count(self) -> int:
        return self.get_accessible_menus().count()


def _get_user_from_info(info: strawberry.types.Info):
    from accounts.jwt_utils import get_user_from_jwt
    request = getattr(info.context, "request", None) if info and info.context else None
    user = None
    if request:
        auth_header = getattr(request, "headers", {}).get("Authorization") or getattr(request, "META", {}).get("HTTP_AUTHORIZATION")
        if auth_header and auth_header.startswith("Bearer "):
            user = get_user_from_jwt(auth_header.split(" ", 1)[1].strip())
        if not user:
            u = getattr(request, "user", None)
            if u and getattr(u, "is_authenticated", False):
                user = u
    if not user and info and hasattr(info.context, "user"):
        u = getattr(info.context, "user", None)
        if u and getattr(u, "is_authenticated", False):
            user = u
    return user


def _get_org_menu_override(menu: SystemMenu, info: strawberry.types.Info) -> Optional[OrganizationMenuConfig]:
    user = _get_user_from_info(info)
    org_id = getattr(user, "organization_id", None) if user else None
    if not org_id:
        return None
    cache = getattr(info.context, "_org_menu_cfg_cache", None) if info and info.context else None
    if cache is None:
        cache = {
            c.menu_id: c
            for c in OrganizationMenuConfig.objects.filter(organization_id=org_id)
        }
        if info and info.context:
            setattr(info.context, "_org_menu_cfg_cache", cache)
    return cache.get(menu.id)


def _resolve_visible_menu_children(menu: SystemMenu, info: strawberry.types.Info) -> list["SystemMenuType"]:
    """Return active, non-hidden child menus filtered by the authenticated user's access."""
    user = _get_user_from_info(info)

    qs = menu.children.filter(is_active=True, is_hidden=False)
    if user and not user.is_superuser:
        code = menu.permission_code or ""
        if code.startswith("student_portal."):
            child_portal = "STUDENT"
        elif code.startswith("teacher_portal."):
            child_portal = "TEACHER"
        else:
            child_portal = None
        acc_cache = getattr(info.context, "_accessible_menu_ids_cache", None) if info and info.context else None
        if acc_cache is None:
            acc_cache = {}
            if info and info.context:
                setattr(info.context, "_accessible_menu_ids_cache", acc_cache)
        cache_key = (user.id, child_portal)
        if cache_key not in acc_cache:
            acc_cache[cache_key] = set(user.get_accessible_menus(portal=child_portal).values_list("id", flat=True))
        qs = qs.filter(id__in=acc_cache[cache_key])
    items = list(qs)
    if user and getattr(user, "organization_id", None):
        cfg_map = {
            c.menu_id: c
            for c in OrganizationMenuConfig.objects.filter(organization_id=user.organization_id)
        }
        items.sort(key=lambda m: (cfg_map[m.id].custom_order if (m.id in cfg_map and cfg_map[m.id].custom_order is not None) else m.order_index, m.id))
    else:
        items.sort(key=lambda m: (m.order_index, m.id))
    return items


@strawberry_django.type(SystemMenu)
class SystemMenuType:
    id: auto
    route: auto
    icon: auto
    applicable_to: auto
    permission_code: auto
    module_group: auto
    badge_text: auto
    badge_color: auto
    is_hidden: auto
    is_active: auto
    role: auto

    @strawberry.field(description="Menu title (supports company-specific custom title override)")
    def title(self, info: strawberry.types.Info) -> str:
        cfg = _get_org_menu_override(self, info)
        if cfg and cfg.custom_title:
            return cfg.custom_title
        return self.title

    @strawberry.field(description="Effective display order index for this organization")
    def order_index(self, info: strawberry.types.Info) -> int:
        cfg = _get_org_menu_override(self, info)
        if cfg and cfg.custom_order is not None:
            return cfg.custom_order
        return self.order_index

    @strawberry.field(description="Active visible nested child items")
    def children(self, info: strawberry.types.Info) -> list["SystemMenuType"]:
        return _resolve_visible_menu_children(self, info)

    @strawberry.field(description="Alias for title matching frontend MenuItem format")
    def label(self, info: strawberry.types.Info) -> str:
        cfg = _get_org_menu_override(self, info)
        if cfg and cfg.custom_title:
            return cfg.custom_title
        return self.title

    @strawberry.field(description="Alias for route matching frontend MenuItem format")
    def link(self) -> str:
        return self.route or ""

    @strawberry.field(description="Alias for parent_id matching frontend MenuItem format (0 if root)")
    def prent_id(self) -> int:
        return self.parent_id or 0

    @strawberry.field(description="Parent menu ID (None if top-level menu)")
    def parent_id(self) -> Optional[strawberry.ID]:
        return strawberry.ID(str(self.parent_id)) if self.parent_id else None

    @strawberry.field(description="Alias for permission_code matching frontend MenuItem format")
    def permission(self) -> str:
        return self.permission_code or ""

    @strawberry.field(description="Default expansion state for sidebar accordion")
    def expanded(self) -> bool:
        return False

    @strawberry.field(description="Active nested child items matching MenuItem.subItems")
    def sub_items(self, info: strawberry.types.Info) -> list["SystemMenuType"]:
        return _resolve_visible_menu_children(self, info)

    @strawberry.field(description="Total organizations assigned to this menu")
    def organization_count(self) -> int:
        return self.organizations.count()

    @strawberry.field(description="List of organization IDs assigned to this menu")
    def organization_ids(self) -> list[strawberry.ID]:
        return [strawberry.ID(str(o.id)) for o in self.organizations.all()]


@strawberry_django.type(MenuGroup)
class MenuGroupType:
    id: auto
    name: auto
    description: auto
    is_active: auto
    created_at: auto
    updated_at: auto

    @strawberry.field(description="Number of menus in this group")
    def menu_count(self) -> int:
        return self.menu_group_menus.count()

    @strawberry.field(description="Number of organizations using this group")
    def org_count(self) -> int:
        return self.organizations.count()

    @strawberry.field(description="List of menus in this group")
    def menus(self) -> list[SystemMenuType]:
        return list(
            SystemMenu.objects.filter(
                in_menu_groups__menu_group=self,
                is_active=True,
            ).distinct().order_by("module_group", "order_index")
        )

    @strawberry.field(description="Organization IDs assigned to this group")
    def organization_ids(self) -> list[strawberry.ID]:
        return [strawberry.ID(str(o.id)) for o in self.organizations.all()]

    @strawberry.field(description="Organization names assigned to this group")
    def organization_names(self) -> list[str]:
        return [o.name for o in self.organizations.all()]


@strawberry_django.type(FormFieldConfig)
class FormFieldConfigType:
    id: auto
    form_type: auto
    field_key: auto
    field_label: auto
    field_type: auto
    is_custom: auto
    is_required: auto
    is_visible: auto
    placeholder: auto
    help_text: auto
    default_value: auto
    order_index: auto
    is_active: auto

    @strawberry.field(description="Options list for select dropdown")
    def options(self) -> list[str]:
        if isinstance(self.options, list):
            return [str(opt) for opt in self.options]
        return []

    @strawberry.field(description="Options as comma separated string")
    def options_string(self) -> str:
        if isinstance(self.options, list):
            return ", ".join(str(opt) for opt in self.options)
        return ""


@strawberry_django.type(Teacher)
class TeacherType:
    id: auto
    employee_id: auto
    first_name: auto
    last_name: auto
    email: auto
    phone_number: auto
    designation: auto
    department: auto
    qualification: auto
    gender: auto
    date_of_birth: auto
    date_of_joining: auto
    blood_group: auto
    emergency_contact: auto
    address: auto
    status: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def full_name(self) -> str:
        return self.full_name

    @strawberry.field
    def custom_fields_json(self) -> str:
        return json.dumps(self.custom_fields_data or {})

    @strawberry.field(description="Student Portal login username linked to this scholar")
    def portal_username(self) -> Optional[str]:
        return self.user.username if self.user_id else None

    @strawberry.field(description="Whether this student has an active Portal user account")
    def has_portal_account(self) -> bool:
        return bool(self.user_id)


@strawberry_django.type(Student)
class StudentType:
    id: auto
    admission_number: auto
    roll_number: auto
    first_name: auto
    last_name: auto
    email: auto
    phone_number: auto
    grade_level: auto
    section: auto
    gender: auto
    date_of_birth: auto
    date_of_admission: auto
    blood_group: auto
    guardian_name: auto
    guardian_phone: auto
    guardian_relation: auto
    address: auto
    status: auto
    organization: Optional[OrganizationType]
    created_at: auto
    updated_at: auto

    @strawberry.field
    def full_name(self) -> str:
        return self.full_name

    @strawberry.field
    def custom_fields_json(self) -> str:
        return json.dumps(self.custom_fields_data or {})

    @strawberry.field(description="Student Portal login username linked to this scholar")
    def portal_username(self) -> Optional[str]:
        return self.user.username if self.user_id else None

    @strawberry.field(description="Whether this student has an active Portal user account")
    def has_portal_account(self) -> bool:
        return bool(self.user_id)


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
