from django.db import migrations


def seed_administration_menus(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    # 1. Top-Level Administration Parent Menu
    admin_parent = SystemMenu.objects.filter(permission_code="school.administration.view").first()
    if not admin_parent:
        admin_parent = SystemMenu.objects.create(
            permission_code="school.administration.view",
            title="Administration",
            route="/employees",
            icon="ri-admin-line",
            applicable_to="ALL",
            module_group="Administration",
            order_index=4,
            is_hidden=False,
            is_active=True,
        )
    else:
        admin_parent.title = "Administration"
        admin_parent.route = "/employees"
        admin_parent.icon = "ri-admin-line"
        admin_parent.order_index = 4
        admin_parent.module_group = "Administration"
        admin_parent.is_hidden = False
        admin_parent.is_active = True
        admin_parent.save()

    # 2. Submenus under Administration
    submenus_def = [
        {
            "code": "school.employees.view",
            "title": "Employees",
            "route": "/employees",
            "icon": "ri-user-line",
            "order": 1,
            "badge": None,
        },
        {
            "code": "school.staff_attendance.view",
            "title": "Staff Attendance",
            "route": "/staff-attendance",
            "icon": "ri-calendar-check-line",
            "order": 2,
            "badge": None,
        },
        {
            "code": "school.student_attendance.view",
            "title": "Student Attendance",
            "route": "/student-attendance",
            "icon": "ri-calendar-event-line",
            "order": 3,
            "badge": None,
        },
        {
            "code": "school.payroll.view",
            "title": "Payroll",
            "route": "/payroll",
            "icon": "ri-money-dollar-box-line",
            "order": 4,
            "badge": "Upgrade",
        },
        {
            "code": "school.leave.view",
            "title": "Leave",
            "route": "/leave",
            "icon": "ri-calendar-close-line",
            "order": 5,
            "badge": None,
        },
        {
            "code": "school.hiring.view",
            "title": "Hiring",
            "route": "/hiring",
            "icon": "ri-user-search-line",
            "order": 6,
            "badge": "Add-on",
        },
        {
            "code": "school.website.view",
            "title": "Website",
            "route": "/website",
            "icon": "ri-global-line",
            "order": 7,
            "badge": "Add-on",
        },
    ]

    all_admin_menus = [admin_parent]
    for s in submenus_def:
        menu = SystemMenu.objects.filter(permission_code=s["code"]).first()
        if menu:
            menu.title = s["title"]
            menu.route = s["route"]
            menu.icon = s["icon"]
            menu.parent = admin_parent
            menu.module_group = "Administration"
            menu.order_index = s["order"]
            menu.badge_text = s["badge"]
            menu.is_hidden = False
            menu.is_active = True
            menu.save()
        else:
            menu = SystemMenu.objects.create(
                permission_code=s["code"],
                title=s["title"],
                route=s["route"],
                icon=s["icon"],
                applicable_to="ALL",
                parent=admin_parent,
                module_group="Administration",
                order_index=s["order"],
                badge_text=s["badge"],
                is_hidden=False,
                is_active=True,
            )
        all_admin_menus.append(menu)

    # 3. Associate with Organizations, MenuGroups, and Role permissions
    orgs = Organization.objects.all()
    roles = Role.objects.filter(is_active=True)

    for org in orgs:
        for m in all_admin_menus:
            m.organizations.add(org)
            if org.menu_group:
                MenuGroupMenu.objects.get_or_create(
                    menu_group=org.menu_group,
                    system_menu=m,
                    defaults={"order_index": m.order_index},
                )

    for role in roles:
        for m in all_admin_menus:
            RoleMenuPermission.objects.get_or_create(
                role=role,
                menu=m,
                defaults={
                    "can_view": True,
                    "can_create": True,
                    "can_edit": True,
                    "can_delete": True,
                    "can_export": True,
                },
            )


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0020_seed_all_school_setup_menus"),
    ]

    operations = [
        migrations.RunPython(seed_administration_menus, migrations.RunPython.noop),
    ]
