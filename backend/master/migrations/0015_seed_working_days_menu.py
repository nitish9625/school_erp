from django.db import migrations


def seed_working_days_menu(apps, schema_editor):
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

    # 2. Working Days Child Menu
    working_days_menu = SystemMenu.objects.filter(permission_code="school.working_days.view").first()
    if working_days_menu:
        working_days_menu.title = "Working Days"
        working_days_menu.route = "/school-setup/working-days"
        working_days_menu.icon = "ri-calendar-event-line"
        working_days_menu.applicable_to = "SCHOOL"
        working_days_menu.parent = school_setup
        working_days_menu.module_group = "Academic Structure"
        working_days_menu.order_index = 7
        working_days_menu.is_hidden = False
        working_days_menu.is_active = True
        working_days_menu.save()
    else:
        working_days_menu = SystemMenu.objects.create(
            permission_code="school.working_days.view",
            title="Working Days",
            route="/school-setup/working-days",
            icon="ri-calendar-event-line",
            applicable_to="SCHOOL",
            parent=school_setup,
            module_group="Academic Structure",
            order_index=7,
            is_hidden=False,
            is_active=True,
        )

    # 3. Associate with Organizations & MenuGroups
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    for org in target_orgs:
        school_setup.organizations.add(org)
        working_days_menu.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=working_days_menu,
                defaults={"order_index": 13}
            )

    # 4. Grant Role Menu Permissions
    roles = Role.objects.filter(is_active=True)
    for role in roles:
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=working_days_menu,
            defaults={
                "can_view": True,
                "can_create": True,
                "can_edit": True,
                "can_delete": True,
                "can_export": True,
            }
        )


def rollback_working_days_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code="school.working_days.view").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0014_seed_number_series_menu"),
        ("school_setup", "0006_workingdaysconfig"),
    ]

    operations = [
        migrations.RunPython(seed_working_days_menu, rollback_working_days_menu),
    ]
