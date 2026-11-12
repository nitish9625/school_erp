from django.db import migrations


def seed_holidays_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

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

    # 2. Holidays Child Menu
    holidays_menu = SystemMenu.objects.filter(permission_code="school.holidays.view").first()
    if holidays_menu:
        holidays_menu.title = "Holidays"
        holidays_menu.route = "/school-setup/holidays"
        holidays_menu.icon = "ri-star-line"
        holidays_menu.applicable_to = "SCHOOL"
        holidays_menu.parent = school_setup
        holidays_menu.module_group = "Academic Structure"
        holidays_menu.order_index = 8
        holidays_menu.is_hidden = False
        holidays_menu.is_active = True
        holidays_menu.save()
    else:
        holidays_menu = SystemMenu.objects.create(
            permission_code="school.holidays.view",
            title="Holidays",
            route="/school-setup/holidays",
            icon="ri-star-line",
            applicable_to="SCHOOL",
            parent=school_setup,
            module_group="Academic Structure",
            order_index=8,
            is_hidden=False,
            is_active=True,
        )

    # 3. Associate with Organizations & MenuGroups
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    for org in target_orgs:
        school_setup.organizations.add(org)
        holidays_menu.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=holidays_menu,
                defaults={"order_index": 14}
            )

    # 4. Grant Role Menu Permissions
    roles = Role.objects.filter(is_active=True)
    for role in roles:
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=holidays_menu,
            defaults={
                "can_view": True,
                "can_create": True,
                "can_edit": True,
                "can_delete": True,
                "can_export": True,
            }
        )


def rollback_holidays_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code="school.holidays.view").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0015_seed_working_days_menu"),
        ("school_setup", "0007_holiday"),
    ]

    operations = [
        migrations.RunPython(seed_holidays_menu, rollback_holidays_menu),
    ]
