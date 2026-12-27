from django.db import migrations


def seed_all_system_menus(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    menus_hierarchy = [
        # 1. Dashboard
        {
            "code": "dashboard.view",
            "title": "Dashboard",
            "route": "/dashboard",
            "icon": "ri-dashboard-line",
            "order": 1,
            "badge": None,
            "children": [],
        },
        # 2. Gate Desk
        {
            "code": "gate.desk.view",
            "title": "Gate Desk",
            "route": "/gate",
            "icon": "ri-shield-user-line",
            "order": 2,
            "badge": None,
            "children": [],
        },
        # 3. Academics
        {
            "code": "academics.view",
            "title": "Academics",
            "route": "/admissions",
            "icon": "ri-book-open-line",
            "order": 3,
            "badge": None,
            "children": [
                {"code": "academics.admissions.view", "title": "Admissions", "route": "/admissions", "icon": "ri-user-add-line", "order": 1, "badge": None},
                {"code": "academics.students.view", "title": "Students", "route": "/students", "icon": "ri-team-line", "order": 2, "badge": None},
                {"code": "academics.timetable.view", "title": "Timetable", "route": "/timetable", "icon": "ri-calendar-2-line", "order": 3, "badge": None},
                {"code": "academics.bell_schedules.view", "title": "Bell Schedule", "route": "/bell-schedules", "icon": "ri-time-line", "order": 4, "badge": None},
                {"code": "academics.homework.view", "title": "Homework", "route": "/homework", "icon": "ri-task-line", "order": 5, "badge": None},
                {"code": "academics.syllabus.view", "title": "Syllabus", "route": "/syllabus", "icon": "ri-file-list-2-line", "order": 6, "badge": None},
                {"code": "academics.book_list.view", "title": "Book List", "route": "/book-list", "icon": "ri-book-mark-line", "order": 7, "badge": None},
                {"code": "academics.examinations.view", "title": "Examination", "route": "/examinations", "icon": "ri-award-line", "order": 8, "badge": None},
            ],
        },
        # 4. Administration (Already seeded in 0021, ensure order is 4)
        {
            "code": "school.administration.view",
            "title": "Administration",
            "route": "/employees",
            "icon": "ri-admin-line",
            "order": 4,
            "badge": None,
            "children": [
                {"code": "school.employees.view", "title": "Employees", "route": "/employees", "icon": "ri-user-line", "order": 1, "badge": None},
                {"code": "school.staff_attendance.view", "title": "Staff Attendance", "route": "/staff-attendance", "icon": "ri-calendar-check-line", "order": 2, "badge": None},
                {"code": "school.student_attendance.view", "title": "Student Attendance", "route": "/student-attendance", "icon": "ri-calendar-event-line", "order": 3, "badge": None},
                {"code": "school.payroll.view", "title": "Payroll", "route": "/payroll", "icon": "ri-money-dollar-box-line", "order": 4, "badge": "Upgrade"},
                {"code": "school.leave.view", "title": "Leave", "route": "/leave", "icon": "ri-calendar-close-line", "order": 5, "badge": None},
                {"code": "school.hiring.view", "title": "Hiring", "route": "/hiring", "icon": "ri-user-search-line", "order": 6, "badge": "Add-on"},
                {"code": "school.website.view", "title": "Website", "route": "/website", "icon": "ri-global-line", "order": 7, "badge": "Add-on"},
            ],
        },
        # 5. Finance
        {
            "code": "finance.view",
            "title": "Finance",
            "route": "/finance",
            "icon": "ri-bank-card-line",
            "order": 5,
            "badge": None,
            "children": [
                {"code": "finance.overview.view", "title": "Overview", "route": "/finance", "icon": "ri-pie-chart-line", "order": 1, "badge": None},
                {"code": "finance.fees.view", "title": "Fees", "route": "/finance", "icon": "ri-hand-coin-line", "order": 2, "badge": None},
            ],
        },
        # 6. Services
        {
            "code": "services.view",
            "title": "Services",
            "route": "/services",
            "icon": "ri-service-line",
            "order": 6,
            "badge": None,
            "children": [
                {"code": "services.transport.view", "title": "Transport", "route": "/transport", "icon": "ri-bus-line", "order": 1, "badge": None},
                {"code": "services.library.view", "title": "Library", "route": "/library", "icon": "ri-book-2-line", "order": 2, "badge": None},
                {"code": "services.hostel.view", "title": "Hostel", "route": "/hostel", "icon": "ri-hotel-line", "order": 3, "badge": None},
                {"code": "services.inventory.view", "title": "Inventory", "route": "/inventory", "icon": "ri-archive-line", "order": 4, "badge": None},
            ],
        },
        # 7. Preschool
        {
            "code": "preschool.view",
            "title": "Preschool",
            "route": "/preschool",
            "icon": "ri-bear-smile-line",
            "order": 7,
            "badge": "Upgrade",
            "children": [],
        },
        # 8. Reports
        {
            "code": "reports.view",
            "title": "Reports",
            "route": "/reports",
            "icon": "ri-file-chart-line",
            "order": 8,
            "badge": None,
            "children": [],
        },
        # 9. Communication
        {
            "code": "communication.view",
            "title": "Communication",
            "route": "/communication",
            "icon": "ri-chat-3-line",
            "order": 9,
            "badge": None,
            "children": [
                {"code": "communication.notices.view", "title": "Notice Board", "route": "/communication", "icon": "ri-megaphone-line", "order": 1, "badge": None},
                {"code": "communication.broadcast.view", "title": "Broadcast Center", "route": "/communication", "icon": "ri-mail-send-line", "order": 2, "badge": None},
            ],
        },
        # 10. Template Designers
        {
            "code": "template_designers.view",
            "title": "Template Designers",
            "route": "/template-designers",
            "icon": "ri-quill-pen-line",
            "order": 11,
            "badge": None,
            "children": [
                {"code": "designers.id_cards.view", "title": "ID Cards", "route": "/template-designers/id-cards", "icon": "ri-id-card-line", "order": 1, "badge": None},
                {"code": "designers.certificates.view", "title": "Certificates", "route": "/template-designers/certificates", "icon": "ri-award-line", "order": 2, "badge": None},
                {"code": "designers.report_cards.view", "title": "Report Cards", "route": "/template-designers/report-cards", "icon": "ri-file-list-3-line", "order": 3, "badge": None},
                {"code": "designers.birthday_cards.view", "title": "Birthday Cards", "route": "/template-designers/birthday-cards", "icon": "ri-cake-2-line", "order": 4, "badge": None},
                {"code": "designers.forms.view", "title": "Forms (Dynamic)", "route": "/form-setup", "icon": "ri-sound-module-line", "order": 5, "badge": None},
            ],
        },
        # 11. Settings
        {
            "code": "settings.view",
            "title": "Settings",
            "route": "/settings",
            "icon": "ri-tools-line",
            "order": 12,
            "badge": None,
            "children": [
                {"code": "settings.general.view", "title": "General Settings", "route": "/settings", "icon": "ri-settings-line", "order": 1, "badge": None},
                {"code": "settings.profile.view", "title": "School Profile", "route": "/organization", "icon": "ri-building-line", "order": 2, "badge": None},
                {"code": "settings.audit.view", "title": "Audit Center", "route": "/audit-center", "icon": "ri-shield-keyhole-line", "order": 3, "badge": None},
                {"code": "settings.roles.view", "title": "Users & Roles", "route": "/group", "icon": "ri-group-line", "order": 4, "badge": None},
            ],
        },
    ]

    all_created_menus = []

    for item in menus_hierarchy:
        parent_menu = SystemMenu.objects.filter(permission_code=item["code"]).first()
        if not parent_menu:
            parent_menu = SystemMenu.objects.create(
                permission_code=item["code"],
                title=item["title"],
                route=item["route"],
                icon=item["icon"],
                applicable_to="ALL",
                module_group=item["title"],
                order_index=item["order"],
                badge_text=item.get("badge"),
                is_hidden=False,
                is_active=True,
            )
        else:
            parent_menu.title = item["title"]
            parent_menu.route = item["route"]
            parent_menu.icon = item["icon"]
            parent_menu.order_index = item["order"]
            parent_menu.badge_text = item.get("badge")
            parent_menu.is_hidden = False
            parent_menu.is_active = True
            parent_menu.save()

        all_created_menus.append(parent_menu)

        for child_def in item.get("children", []):
            child_menu = SystemMenu.objects.filter(permission_code=child_def["code"]).first()
            if not child_menu:
                child_menu = SystemMenu.objects.create(
                    permission_code=child_def["code"],
                    title=child_def["title"],
                    route=child_def["route"],
                    icon=child_def["icon"],
                    applicable_to="ALL",
                    parent=parent_menu,
                    module_group=item["title"],
                    order_index=child_def["order"],
                    badge_text=child_def.get("badge"),
                    is_hidden=False,
                    is_active=True,
                )
            else:
                child_menu.title = child_def["title"]
                child_menu.route = child_def["route"]
                child_menu.icon = child_def["icon"]
                child_menu.parent = parent_menu
                child_menu.module_group = item["title"]
                child_menu.order_index = child_def["order"]
                child_menu.badge_text = child_def.get("badge")
                child_menu.is_hidden = False
                child_menu.is_active = True
                child_menu.save()

            all_created_menus.append(child_menu)

    # Associate with Organizations, MenuGroups, and Role permissions
    orgs = Organization.objects.all()
    roles = Role.objects.filter(is_active=True)

    for org in orgs:
        for m in all_created_menus:
            m.organizations.add(org)
            if org.menu_group:
                MenuGroupMenu.objects.get_or_create(
                    menu_group=org.menu_group,
                    system_menu=m,
                    defaults={"order_index": m.order_index},
                )

    for role in roles:
        for m in all_created_menus:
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
        ("master", "0021_seed_administration_menus"),
    ]

    operations = [
        migrations.RunPython(seed_all_system_menus, migrations.RunPython.noop),
    ]
