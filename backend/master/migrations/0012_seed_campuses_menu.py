from django.db import migrations


def seed_campuses_menu_and_demo(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    Campus = apps.get_model("school_setup", "Campus")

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

    # 2. Campuses Child Menu
    campuses_menu, _ = SystemMenu.objects.get_or_create(
        permission_code="school.campuses.view",
        defaults={
            "title": "Campuses",
            "route": "/school-setup/campuses",
            "icon": "ri-community-line",
            "applicable_to": "SCHOOL",
            "parent": school_setup,
            "module_group": "Academic Structure",
            "order_index": 2,
            "is_hidden": False,
            "is_active": True,
        }
    )

    # 3. Associate with Organizations & MenuGroups
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    for org in target_orgs:
        school_setup.organizations.add(org)
        campuses_menu.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=school_setup,
                defaults={"order_index": 8}
            )
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=campuses_menu,
                defaults={"order_index": 10}
            )

    # 4. Grant Role Menu Permissions
    roles = Role.objects.filter(is_active=True)
    for role in roles:
        for menu in [school_setup, campuses_menu]:
            RoleMenuPermission.objects.get_or_create(
                role=role,
                menu=menu,
                defaults={
                    "can_view": True,
                    "can_create": True,
                    "can_edit": True,
                    "can_delete": True,
                    "can_export": True,
                }
            )

    # 5. Create default Main Campus for organizations
    for org in Organization.objects.all():
        Campus.objects.get_or_create(
            organization=org,
            code="MAIN",
            defaults={
                "name": "Main Campus",
                "description": "",
                "display_order": 1,
                "is_main": True,
                "is_active": True,
                "is_archived": False,
            }
        )


def rollback_campuses_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code="school.campuses.view").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0011_seed_school_setup_menu"),
        ("school_setup", "0002_alter_campus_options_campus_description_and_more"),
    ]

    operations = [
        migrations.RunPython(seed_campuses_menu_and_demo, rollback_campuses_menu),
    ]
