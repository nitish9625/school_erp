from django.db import migrations
from datetime import time


def seed_shifts_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    Shift = apps.get_model("school_setup", "Shift")

    # 1. School Setup Parent Menu
    school_setup = SystemMenu.objects.filter(permission_code="school.setup.view").first()
    if not school_setup:
        school_setup = SystemMenu.objects.create(
            permission_code="school.setup.view",
            title="School Setup",
            route="/school-setup",
            icon="ri-store-2-line",
            applicable_to="SCHOOL",
            module_group="School Setup",
            order_index=8,
            badge_text="CONFIG",
            badge_color="sky",
            is_hidden=False,
            is_active=True,
        )

    # 2. Shifts Child Menu
    shifts_menu = SystemMenu.objects.filter(permission_code="school.shifts.view").first()
    if shifts_menu:
        shifts_menu.title = "Shifts"
        shifts_menu.route = "/school-setup/shifts"
        shifts_menu.icon = "ri-time-line"
        shifts_menu.applicable_to = "SCHOOL"
        shifts_menu.parent = school_setup
        shifts_menu.module_group = "Academic Structure"
        shifts_menu.order_index = 10
        shifts_menu.is_hidden = False
        shifts_menu.is_active = True
        shifts_menu.save()
    else:
        shifts_menu = SystemMenu.objects.create(
            permission_code="school.shifts.view",
            title="Shifts",
            route="/school-setup/shifts",
            icon="ri-time-line",
            applicable_to="SCHOOL",
            parent=school_setup,
            module_group="Academic Structure",
            order_index=10,
            is_hidden=False,
            is_active=True,
        )

    # 3. Associate with Organizations & MenuGroups
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    for org in target_orgs:
        school_setup.organizations.add(org)
        shifts_menu.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=shifts_menu,
                defaults={"order_index": 16}
            )

        # Ensure demo shift matching screenshot for organization
        shift_1 = Shift.objects.filter(organization=org, name__in=["1", "Shift - 1"]).first()
        if shift_1:
            shift_1.name = "Shift - 1"
            shift_1.shift_type = "Morning"
            shift_1.start_time = time(7, 30)
            shift_1.end_time = time(13, 30)
            shift_1.late_threshold = time(7, 45)
            shift_1.status = "ACTIVE"
            shift_1.is_active = True
            shift_1.is_archived = False
            shift_1.save()
        else:
            Shift.objects.create(
                organization=org,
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

    # 4. Grant Role Menu Permissions
    roles = Role.objects.filter(is_active=True)
    for role in roles:
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=shifts_menu,
            defaults={
                "can_view": True,
                "can_create": True,
                "can_edit": True,
                "can_delete": True,
                "can_export": True,
            }
        )


def rollback_shifts_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code="school.shifts.view").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0017_seed_academic_calendar_menu"),
        ("school_setup", "0009_shift_is_archived_shift_late_threshold_and_more"),
    ]

    operations = [
        migrations.RunPython(seed_shifts_menu, rollback_shifts_menu),
    ]

