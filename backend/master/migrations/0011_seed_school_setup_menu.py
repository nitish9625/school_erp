from django.db import migrations


def create_school_setup_menus(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroup = apps.get_model("master", "MenuGroup")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    # 1. School Setup Parent Menu
    school_setup, _ = SystemMenu.objects.get_or_create(
        permission_code="school.setup.view",
        defaults={
            "title": "School Setup",
            "route": "/school-setup",
            "icon": "ri-store-2-line",
            "applicable_to": "SCHOOL",
            "module_group": "School Setup",
            "order_index": 8,
            "badge_text": "CONFIG",
            "badge_color": "sky",
            "is_hidden": False,
            "is_active": True,
        }
    )

    # 2. Academic Sessions Child Menu
    academic_sessions, _ = SystemMenu.objects.get_or_create(
        permission_code="school.academic_sessions.view",
        defaults={
            "title": "Academic Sessions",
            "route": "/school-setup/academic-sessions",
            "icon": "ri-calendar-event-line",
            "applicable_to": "SCHOOL",
            "parent": school_setup,
            "module_group": "School Setup",
            "order_index": 1,
            "is_hidden": False,
            "is_active": True,
        }
    )

    # 3. Associate with School Organizations & MenuGroups
    school_orgs = Organization.objects.filter(org_type="SCHOOL")
    for org in school_orgs:
        school_setup.organizations.add(org)
        academic_sessions.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=school_setup,
                defaults={"order_index": 8}
            )
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=academic_sessions,
                defaults={"order_index": 9}
            )

    # Ensure any MenuGroup containing school organizations also has these menus
    for mg in MenuGroup.objects.all():
        if mg.organizations.filter(org_type="SCHOOL").exists():
            MenuGroupMenu.objects.get_or_create(
                menu_group=mg,
                system_menu=school_setup,
                defaults={"order_index": 8}
            )
            MenuGroupMenu.objects.get_or_create(
                menu_group=mg,
                system_menu=academic_sessions,
                defaults={"order_index": 9}
            )

    # 4. Grant RoleMenuPermissions to school roles
    for role in Role.objects.filter(organization__org_type="SCHOOL"):
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=school_setup,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=academic_sessions,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )


def remove_school_setup_menus(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code__in=["school.setup.view", "school.academic_sessions.view"]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('master', '0010_delete_academicsession'),
        ('accounts', '0003_role_is_active_role_permissions'),
    ]

    operations = [
        migrations.RunPython(create_school_setup_menus, remove_school_setup_menus),
    ]
