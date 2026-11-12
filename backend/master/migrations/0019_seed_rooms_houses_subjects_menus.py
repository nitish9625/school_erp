from django.db import migrations


def seed_new_menus_and_data(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    Room = apps.get_model("school_setup", "Room")
    House = apps.get_model("school_setup", "House")
    SubjectCategory = apps.get_model("school_setup", "SubjectCategory")
    Subject = apps.get_model("school_setup", "Subject")

    # 1. School Setup Parent Menu
    school_setup = SystemMenu.objects.filter(permission_code="school.setup.view").first()

    menus_to_seed = [
        {
            "code": "school.rooms.view",
            "title": "Rooms",
            "route": "/school-setup/rooms",
            "icon": "ri-door-line",
            "order": 11,
        },
        {
            "code": "school.houses.view",
            "title": "Houses",
            "route": "/school-setup/houses",
            "icon": "ri-community-line",
            "order": 12,
        },
        {
            "code": "school.subject_categories.view",
            "title": "Subject Categories",
            "route": "/school-setup/subject-categories",
            "icon": "ri-folders-line",
            "order": 13,
        },
        {
            "code": "school.subjects.view",
            "title": "Subjects",
            "route": "/school-setup/subjects",
            "icon": "ri-book-open-line",
            "order": 14,
        },
    ]

    created_menus = []
    for m_data in menus_to_seed:
        menu = SystemMenu.objects.filter(permission_code=m_data["code"]).first()
        if menu:
            menu.title = m_data["title"]
            menu.route = m_data["route"]
            menu.icon = m_data["icon"]
            menu.parent = school_setup
            menu.module_group = "Academic Structure"
            menu.order_index = m_data["order"]
            menu.is_hidden = False
            menu.is_active = True
            menu.save()
        else:
            menu = SystemMenu.objects.create(
                permission_code=m_data["code"],
                title=m_data["title"],
                route=m_data["route"],
                icon=m_data["icon"],
                applicable_to="SCHOOL",
                parent=school_setup,
                module_group="Academic Structure",
                order_index=m_data["order"],
                is_hidden=False,
                is_active=True,
            )
        created_menus.append(menu)

    # 2. Associate with Organizations, MenuGroups, and Roles
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    roles = Role.objects.filter(is_active=True)

    for org in target_orgs:
        for menu in created_menus:
            menu.organizations.add(org)
            if org.menu_group:
                MenuGroupMenu.objects.get_or_create(
                    menu_group=org.menu_group,
                    system_menu=menu,
                    defaults={"order_index": menu.order_index + 10}
                )

        # Seed Subject Categories
        cats = [
            ("Core", "core", "Core curriculum foundational subjects essential for academic progress.", 1),
            ("Elective", "elective", "Elective specialization courses chosen according to student streams.", 2),
            ("Co-curricular", "co_curricular", "Developmental extracurricular activities, physical education, and arts.", 3),
            ("Language", "language", "First, second, and third language acquisition studies.", 4),
        ]
        for c_name, c_code, c_desc, c_ord in cats:
            SubjectCategory.objects.get_or_create(
                organization=org,
                code=c_code,
                defaults={
                    "name": c_name,
                    "description": c_desc,
                    "display_order": c_ord,
                    "is_active": True,
                }
            )

        # Seed Subject (Eng - English matching Screenshot 5)
        Subject.objects.get_or_create(
            organization=org,
            code="Eng",
            defaults={
                "name": "English",
                "short_name": "Eng",
                "category": "Core",
                "status": "ACTIVE",
                "description": "Comprehensive English language, comprehension, and literature studies.",
                "display_order": 1,
                "is_active": True,
                "is_archived": False,
            }
        )

    for role in roles:
        for menu in created_menus:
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


def rollback_new_menus(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    codes = [
        "school.rooms.view",
        "school.houses.view",
        "school.subject_categories.view",
        "school.subjects.view",
    ]
    SystemMenu.objects.filter(permission_code__in=codes).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0018_seed_shifts_menu"),
        ("school_setup", "0010_house_room_subject_subjectcategory"),
    ]

    operations = [
        migrations.RunPython(seed_new_menus_and_data, rollback_new_menus),
    ]

