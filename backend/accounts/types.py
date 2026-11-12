import strawberry
from strawberry import auto
import strawberry_django
from master.types import OrganizationType, SystemMenuType
from .models import Role, RoleMenuPermission, User


@strawberry_django.type(RoleMenuPermission)
class RoleMenuPermissionType:
    id: auto
    menu: SystemMenuType
    can_view: auto
    can_create: auto
    can_edit: auto
    can_delete: auto
    can_export: auto


@strawberry.type(description="Single permission item")
class PermissionItemType:
    id: strawberry.ID
    name: str
    codename: str


@strawberry.type(description="Grouped permissions by module category")
class PermissionCategoryType:
    category: str
    permissions: list[PermissionItemType]


@strawberry_django.type(Role)
class RoleType:
    id: auto
    name: auto
    description: auto
    is_system_role: auto
    is_active: auto
    organization: OrganizationType | None
    menu_permissions: list[RoleMenuPermissionType]

    @strawberry.field(description="Tenant-scoped role badge/identifier, e.g. '5_HR'")
    def group_code(self) -> str:
        return self.group_code

    @strawberry.field(description="Total users assigned to this role")
    def members_count(self) -> int:
        return self.users.count()

    @strawberry.field(description="Total permissions assigned to this role")
    def permissions_count(self) -> int:
        return self.permissions.count()

    @strawberry.field(description="Assigned permission codenames for this role")
    def permissions_list(self) -> list[str]:
        return list(self.permissions.values_list("codename", flat=True))



@strawberry.type(description="Action permissions matrix item for Angular guards and template directives")
class UserPermissionItemType:
    menu_id: strawberry.ID
    title: str
    route: str | None
    icon: str | None
    module_group: str
    permission_code: str
    can_view: bool
    can_create: bool
    can_edit: bool
    can_delete: bool
    can_export: bool


@strawberry_django.type(User)
class UserType:
    id: auto
    username: auto
    email: auto
    first_name: auto
    last_name: auto
    is_org_admin: auto
    is_staff: auto
    is_superuser: auto
    phone_number: auto
    profile_image: auto
    organization: OrganizationType | None
    role: RoleType | None

    @strawberry.field
    def full_name(self) -> str:
        name = f"{self.first_name} {self.last_name}".strip()
        return name if name else self.username

    @strawberry.field
    def is_student(self) -> bool:
        return bool(self.role and "student" in self.role.name.lower())

    @strawberry.field
    def is_employee(self) -> bool:
        if self.is_superuser:
            return False
        return not bool(self.role and "student" in self.role.name.lower())
