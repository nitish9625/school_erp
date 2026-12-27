from django.contrib.auth.models import AbstractUser
from django.db import models
from master.models import Organization, SystemMenu, MenuAudience


class Role(models.Model):
    """
    Custom roles created per organization (or default system roles).
    Each role contains a specific set of allowed SystemMenus with granular CRUD flags.
    """
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="roles",
        null=True,
        blank=True,
        help_text="Null for global system roles; tenant-specific otherwise",
    )
    name = models.CharField(max_length=100, help_text="e.g. Teacher, Accountant, Principal")
    description = models.TextField(blank=True, null=True)
    is_system_role = models.BooleanField(
        default=False,
        help_text="System admin roles cannot be deleted",
    )
    menus = models.ManyToManyField(
        SystemMenu,
        through="RoleMenuPermission",
        related_name="roles",
        blank=True,
    )
    permissions = models.ManyToManyField(
        "auth.Permission",
        blank=True,
        related_name="custom_roles",
        help_text="Standard Django permissions assigned to this role",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("organization", "name")
        ordering = ["name"]

    def __str__(self):
        org = self.organization.name if self.organization else "Global"
        return f"{self.name} ({org})"

    @property
    def group_code(self) -> str:
        """Formatted role code scoped to tenant organization, e.g. '5_HR'."""
        if self.organization_id:
            return f"{self.organization_id}_{self.name}"
        return self.name


class RoleMenuPermission(models.Model):
    """
    Granular action-level permissions for a specific Role and SystemMenu.
    Controls View, Create, Edit, Delete, and Export permissions for each module.
    """
    role = models.ForeignKey(
        Role,
        on_delete=models.CASCADE,
        related_name="menu_permissions",
    )
    menu = models.ForeignKey(
        SystemMenu,
        on_delete=models.CASCADE,
        related_name="role_permissions",
    )
    can_view = models.BooleanField(
        default=True,
        help_text="Read access / can view this page and list records",
    )
    can_create = models.BooleanField(
        default=False,
        help_text="Add / Create new records",
    )
    can_edit = models.BooleanField(
        default=False,
        help_text="Edit / Modify existing records",
    )
    can_delete = models.BooleanField(
        default=False,
        help_text="Delete / Remove records",
    )
    can_export = models.BooleanField(
        default=False,
        help_text="Export data to CSV/Excel/PDF/Print",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("role", "menu")
        ordering = ["menu__order_index"]

    def __str__(self):
        perms = []
        if self.can_view: perms.append("View")
        if self.can_create: perms.append("Create")
        if self.can_edit: perms.append("Edit")
        if self.can_delete: perms.append("Delete")
        if self.can_export: perms.append("Export")
        return f"{self.role.name} -> {self.menu.title} [{', '.join(perms) if perms else 'No Access'}]"


class User(AbstractUser):
    """
    Tenant-aware User.
    Users belong to an Organization and hold a specific Role.
    """
    organization = models.ForeignKey(
        Organization,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="members",
    )
    role = models.ForeignKey(
        Role,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="users",
    )
    is_org_admin = models.BooleanField(
        default=False,
        help_text="Designates whether this user has complete admin control over their school/institute",
    )
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    profile_image = models.CharField(max_length=255, blank=True, null=True)

    def has_permission(self, permission_code: str, action: str = "view") -> bool:
        """
        Validates if user has permission for a specific module and action.
        action can be: 'view', 'create', 'edit', 'delete', 'export'.
        """
        if self.is_superuser:
            return True

        if not self.organization:
            return False

        if self.is_org_admin:
            return True

        if not self.role:
            return False

        # 1. Check direct Django permissions on Role (e.g. 'view_groupcompany', 'add_attendancepolicy')
        if self.role.permissions.filter(codename=permission_code).exists():
            return True

        # 2. Check granular RoleMenuPermission
        org_menus = self.organization.get_accessible_menus()
        target_menu = org_menus.filter(permission_code=permission_code, is_active=True).first()
        if not target_menu:
            return False

        action_field = f"can_{action}"
        filter_kwargs = {
            "role": self.role,
            "menu": target_menu,
            action_field: True,
        }
        return RoleMenuPermission.objects.filter(**filter_kwargs).exists()

    def get_accessible_menus(self, portal: str | None = None):
        """
        Returns menus where user has can_view=True:
        - When portal == 'STUDENT' (or Student user): returns active student_portal.* menus.
        - When portal == 'TEACHER': returns active teacher_portal.* menus (blocked for Student roles).
        - Otherwise (Staff ERP): excludes student_portal.* and teacher_portal.* menus.
        """
        target_portal = (portal or "").upper().strip()
        is_student_user = bool(self.role and "student" in (self.role.name or "").lower() and not self.is_org_admin and not self.is_superuser)

        def _scope_portal(qs):
            if is_student_user:
                if target_portal == "TEACHER":
                    return qs.none()
                return qs.filter(permission_code__startswith="student_portal.")
            if target_portal == "STUDENT":
                return qs.filter(permission_code__startswith="student_portal.")
            if target_portal == "TEACHER":
                return qs.filter(permission_code__startswith="teacher_portal.")
            return qs.exclude(permission_code__startswith="student_portal.").exclude(permission_code__startswith="teacher_portal.")

        if self.is_superuser:
            return _scope_portal(SystemMenu.objects.filter(is_active=True, is_hidden=False))

        if not self.organization:
            return SystemMenu.objects.none()

        base_qs = _scope_portal(self.organization.get_accessible_menus().filter(is_hidden=False))

        if self.is_org_admin:
            return base_qs

        if self.role:
            viewable_menu_ids = list(
                self.role.menu_permissions.filter(can_view=True).values_list("menu_id", flat=True)
            )
            perm_codenames = list(self.role.permissions.values_list("codename", flat=True))
            if perm_codenames:
                perm_menu_ids = list(
                    SystemMenu.objects.filter(permission_code__in=perm_codenames).values_list("id", flat=True)
                )
                viewable_menu_ids = list(set(viewable_menu_ids) | set(perm_menu_ids))

            parent_ids = list(
                SystemMenu.objects.filter(id__in=viewable_menu_ids, parent__isnull=False).values_list("parent_id", flat=True)
            )
            all_ids = set(viewable_menu_ids) | set(parent_ids)
            return base_qs.filter(id__in=all_ids)

        return SystemMenu.objects.none()

