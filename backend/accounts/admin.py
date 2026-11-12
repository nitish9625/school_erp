from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from unfold.admin import ModelAdmin, TabularInline
from unfold.forms import AdminPasswordChangeForm, UserChangeForm, UserCreationForm
from .models import Role, RoleMenuPermission, User


class RoleMenuPermissionInline(TabularInline):
    model = RoleMenuPermission
    extra = 0
    fields = ("menu", "can_view", "can_create", "can_edit", "can_delete", "can_export")
    autocomplete_fields = ("menu",)


@admin.register(Role)
class RoleAdmin(ModelAdmin):
    list_display = ("name", "organization", "is_system_role", "created_at")
    list_filter = ("organization", "is_system_role")
    search_fields = ("name", "organization__name")
    inlines = [RoleMenuPermissionInline]


@admin.register(RoleMenuPermission)
class RoleMenuPermissionAdmin(ModelAdmin):
    list_display = ("role", "menu", "can_view", "can_create", "can_edit", "can_delete", "can_export")
    list_filter = ("role__organization", "role", "can_view", "can_create", "can_edit", "can_delete", "can_export")
    search_fields = ("role__name", "menu__title", "menu__permission_code")


@admin.register(User)
class UserAdmin(BaseUserAdmin, ModelAdmin):
    form = UserChangeForm
    add_form = UserCreationForm
    change_password_form = AdminPasswordChangeForm
    list_display = ("username", "email", "organization", "role", "is_org_admin", "is_staff", "is_active")
    list_filter = ("organization", "role", "is_org_admin", "is_staff", "is_active")
    search_fields = ("username", "email", "first_name", "last_name", "organization__name")

    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "Organization & Role",
            {
                "fields": ("organization", "role", "is_org_admin", "phone_number", "profile_image"),
            },
        ),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        (
            "Organization & Role",
            {
                "fields": ("organization", "role", "is_org_admin", "phone_number", "profile_image"),
            },
        ),
    )
