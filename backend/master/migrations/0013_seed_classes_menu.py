from django.db import migrations


def seed_classes_menu_and_demo(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    ClassLevel = apps.get_model("school_setup", "ClassLevel")
    Section = apps.get_model("school_setup", "Section")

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

    # 2. Classes Child Menu
    classes_menu = SystemMenu.objects.filter(permission_code="school.classes.view").first()
    if classes_menu:
        classes_menu.title = "Classes"
        classes_menu.route = "/school-setup/classes"
        classes_menu.icon = "ri-book-open-line"
        classes_menu.applicable_to = "SCHOOL"
        classes_menu.parent = school_setup
        classes_menu.module_group = "Academic Structure"
        classes_menu.order_index = 3
        classes_menu.is_hidden = False
        classes_menu.is_active = True
        classes_menu.save()
    else:
        classes_menu = SystemMenu.objects.create(
            permission_code="school.classes.view",
            title="Classes",
            route="/school-setup/classes",
            icon="ri-book-open-line",
            applicable_to="SCHOOL",
            parent=school_setup,
            module_group="Academic Structure",
            order_index=3,
            is_hidden=False,
            is_active=True,
        )

    # 3. Associate with Organizations & MenuGroups
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    for org in target_orgs:
        school_setup.organizations.add(org)
        classes_menu.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=classes_menu,
                defaults={"order_index": 11}
            )

    # 4. Grant Role Menu Permissions
    roles = Role.objects.filter(is_active=True)
    for role in roles:
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=classes_menu,
            defaults={
                "can_view": True,
                "can_create": True,
                "can_edit": True,
                "can_delete": True,
                "can_export": True,
            }
        )

    # 5. Create default Class 1 and Section A for organizations
    for org in Organization.objects.all():
        cls, _ = ClassLevel.objects.get_or_create(
            organization=org,
            name="Class 1",
            defaults={
                "short_name": "1",
                "code": "1",
                "class_group": "PRIMARY",
                "display_order": 1,
                "order_index": 1,
                "status": "ACTIVE",
                "is_active": True,
                "is_archived": False,
            }
        )
        Section.objects.get_or_create(
            organization=org,
            class_level=cls,
            name="A",
            defaults={
                "capacity": 40,
                "is_active": True,
            }
        )


def rollback_classes_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code="school.classes.view").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0012_seed_campuses_menu"),
        ("school_setup", "0003_alter_classlevel_options_classlevel_class_group_and_more"),
    ]

    operations = [
        migrations.RunPython(seed_classes_menu_and_demo, rollback_classes_menu),
    ]
