from django.db import migrations


def seed_teacher_portal(apps, schema_editor):
    from datetime import date, time, timedelta

    SystemMenu = apps.get_model("master", "SystemMenu")
    Organization = apps.get_model("master", "Organization")
    MenuGroup = apps.get_model("master", "MenuGroup")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Teacher = apps.get_model("master", "Teacher")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    User = apps.get_model("accounts", "User")
    StaffAttendance = apps.get_model("school_setup", "StaffAttendance")
    LeaveRequest = apps.get_model("school_setup", "LeaveRequest")
    StudentTimetableSlot = apps.get_model("student_portal", "StudentTimetableSlot")

    menu_tree = [
        {
            "code": "teacher_portal.dashboard.view",
            "title": "Teacher Dashboard",
            "route": "/dashboard",
            "icon": "ri-dashboard-3-line",
            "order": 200,
            "children": [],
        },
        {
            "code": "teacher_portal.profile.view",
            "title": "My Profile & Staff ID",
            "route": "/profile",
            "icon": "ri-id-card-line",
            "order": 201,
            "children": [],
        },
        {
            "code": "teacher_portal.classes_group.view",
            "title": "Teaching & Classes",
            "route": "/my-classes",
            "icon": "ri-presentation-line",
            "order": 202,
            "children": [
                {"code": "teacher_portal.my_classes.view", "title": "My Classes & Roster", "route": "/my-classes", "icon": "ri-group-line", "order": 2021},
                {"code": "teacher_portal.timetable.view", "title": "Teaching Timetable", "route": "/timetable", "icon": "ri-calendar-2-line", "order": 2022},
                {"code": "teacher_portal.homework.view", "title": "Homework & Grading", "route": "/homework", "icon": "ri-task-line", "order": 2023},
            ],
        },
        {
            "code": "teacher_portal.attendance_group.view",
            "title": "Attendance & Approvals",
            "route": "/student-attendance",
            "icon": "ri-calendar-check-line",
            "order": 203,
            "children": [
                {"code": "teacher_portal.student_attendance.view", "title": "Student Attendance", "route": "/student-attendance", "icon": "ri-user-follow-line", "order": 2031},
                {"code": "teacher_portal.student_leaves.view", "title": "Student Leave Requests", "route": "/student-leaves", "icon": "ri-survey-line", "order": 2032},
                {"code": "teacher_portal.my_attendance.view", "title": "My Staff Attendance", "route": "/my-attendance", "icon": "ri-calendar-event-line", "order": 2033},
            ],
        },
        {
            "code": "teacher_portal.my_leave.view",
            "title": "Apply Faculty Leave",
            "route": "/my-leave",
            "icon": "ri-calendar-close-line",
            "order": 204,
            "children": [],
        },
        {
            "code": "teacher_portal.exams_group.view",
            "title": "Examinations & Marks",
            "route": "/marks-entry",
            "icon": "ri-award-line",
            "order": 205,
            "children": [
                {"code": "teacher_portal.marks_entry.view", "title": "Marks Entry & Publish", "route": "/marks-entry", "icon": "ri-edit-box-line", "order": 2051},
                {"code": "teacher_portal.exam_results.view", "title": "Class Results Summary", "route": "/exam-results", "icon": "ri-bar-chart-grouped-line", "order": 2052},
            ],
        },
        {
            "code": "teacher_portal.notices_group.view",
            "title": "Notices & Calendar",
            "route": "/notices",
            "icon": "ri-megaphone-line",
            "order": 206,
            "children": [
                {"code": "teacher_portal.notices.view", "title": "Notice Board & Circulars", "route": "/notices", "icon": "ri-notification-3-line", "order": 2061},
                {"code": "teacher_portal.calendar.view", "title": "Academic Calendar", "route": "/calendar", "icon": "ri-calendar-todo-line", "order": 2062},
                {"code": "teacher_portal.holidays.view", "title": "Holidays List", "route": "/holidays", "icon": "ri-star-line", "order": 2063},
            ],
        },
    ]

    all_tp_menus = []
    for item in menu_tree:
        parent = SystemMenu.objects.filter(permission_code=item["code"]).first()
        if not parent:
            parent = SystemMenu.objects.create(
                permission_code=item["code"],
                title=item["title"],
                route=item["route"],
                icon=item["icon"],
                applicable_to="ALL",
                parent=None,
                module_group="Teacher Portal",
                order_index=item["order"],
                is_hidden=False,
                is_active=True,
            )
        else:
            parent.title = item["title"]
            parent.route = item["route"]
            parent.icon = item["icon"]
            parent.parent = None
            parent.module_group = "Teacher Portal"
            parent.order_index = item["order"]
            parent.is_hidden = False
            parent.is_active = True
            parent.save()
        all_tp_menus.append(parent)

        for c in item["children"]:
            child = SystemMenu.objects.filter(permission_code=c["code"]).first()
            if not child:
                child = SystemMenu.objects.create(
                    permission_code=c["code"],
                    title=c["title"],
                    route=c["route"],
                    icon=c["icon"],
                    applicable_to="ALL",
                    parent=parent,
                    module_group="Teacher Portal",
                    order_index=c["order"],
                    is_hidden=False,
                    is_active=True,
                )
            else:
                child.title = c["title"]
                child.route = c["route"]
                child.icon = c["icon"]
                child.parent = parent
                child.module_group = "Teacher Portal"
                child.order_index = c["order"]
                child.is_hidden = False
                child.is_active = True
                child.save()
            all_tp_menus.append(child)

    orgs = list(Organization.objects.all())
    for org in orgs:
        org.menus.add(*all_tp_menus)
    for grp in MenuGroup.objects.filter(is_active=True):
        existing_ids = set(MenuGroupMenu.objects.filter(menu_group=grp).values_list("system_menu_id", flat=True))
        to_create = [
            MenuGroupMenu(menu_group=grp, system_menu=m, order_index=m.order_index)
            for m in all_tp_menus
            if m.id not in existing_ids
        ]
        if to_create:
            MenuGroupMenu.objects.bulk_create(to_create, ignore_conflicts=True)

    # Grant teacher_portal.* permissions ONLY to non-student roles
    faculty_roles = list(Role.objects.exclude(name__icontains="Student"))
    for role in faculty_roles:
        for m in all_tp_menus:
            RoleMenuPermission.objects.update_or_create(
                role=role,
                menu=m,
                defaults={
                    "can_view": True,
                    "can_create": True,
                    "can_edit": True,
                    "can_delete": False,
                    "can_export": True,
                },
            )

    # Ensure Student roles never receive teacher_portal.*
    student_roles = list(Role.objects.filter(name__icontains="Student"))
    tp_ids = [m.id for m in all_tp_menus]
    for srole in student_roles:
        RoleMenuPermission.objects.filter(role=srole, menu_id__in=tp_ids).update(
            can_view=False, can_create=False, can_edit=False, can_delete=False, can_export=False
        )

    # Provision / link Teacher profiles + seed staff attendance & faculty leave requests
    today = date.today()
    faculty_users = list(
        User.objects.select_related("role", "organization")
        .exclude(role__name__icontains="Student")
        .exclude(username="admin")
    )

    sample_meta = {
        "teacher.patel": ("PGT Mathematics", "Mathematics", "M.Sc. Mathematics, B.Ed.", "Grade 10 - A"),
        "teacher.khan": ("Senior Physics Faculty", "Science", "M.Sc. Physics, B.Ed.", "Grade 10 - A"),
        "prof.sharma": ("Professor & Academic Lead", "Computer Science", "Ph.D. Computer Science", "AI & ML Cohort"),
        "prof.roy": ("Associate Professor", "Electronics", "M.Tech VLSI", "Embedded Cohort"),
        "trainer.singh": ("Lead Corporate Trainer", "L&D Engineering", "MBA, PMP", "Full Stack Batch"),
        "school.admin": ("Principal", "Administration", "M.Ed., Ph.D.", "All Campus"),
    }

    for fu in faculty_users:
        org = fu.organization or (orgs[0] if orgs else None)
        if not org:
            continue
        meta = sample_meta.get(fu.username, (fu.role.name if fu.role else "Faculty", "Academics", "Post Graduate, B.Ed.", "Grade 10 - A"))
        emp_id = f"FAC-{org.id}-{fu.id:03d}"
        teacher = Teacher.objects.filter(user=fu).first()
        if not teacher and fu.email:
            teacher = Teacher.objects.filter(organization=org, email__iexact=fu.email).first()
        if not teacher:
            teacher, _ = Teacher.objects.get_or_create(
                organization=org,
                employee_id=emp_id,
                defaults={
                    "user": fu,
                    "first_name": fu.first_name or fu.username.split(".")[0].title(),
                    "last_name": fu.last_name or "Faculty",
                    "email": fu.email or f"{fu.username}@school.edu",
                    "phone_number": fu.phone_number or "+91 98110 22011",
                    "designation": meta[0],
                    "department": meta[1],
                    "qualification": meta[2],
                    "gender": "Female" if "patel" in fu.username or "roy" in fu.username or "singh" in fu.username else "Male",
                    "date_of_birth": date(1989, 8, 22),
                    "date_of_joining": date(2021, 7, 1),
                    "blood_group": "O+",
                    "emergency_contact": "+91 98110 77880",
                    "address": "Faculty Enclave, Sector 14, New Delhi",
                    "status": "ACTIVE",
                    "custom_fields_data": {
                        "class_teacher_of": meta[3],
                        "staff_room": "Block B - Staff Lounge 2",
                    },
                },
            )
        elif not teacher.user_id:
            teacher.user = fu
            teacher.save(update_fields=["user"])

        # Seed 5 recent StaffAttendance logs
        for offset in range(1, 6):
            d = today - timedelta(days=offset)
            if d.weekday() == 6:
                continue
            StaffAttendance.objects.get_or_create(
                organization=org,
                teacher=teacher,
                date=d,
                defaults={
                    "status": "PRESENT",
                    "in_time": time(7, 52),
                    "out_time": time(14, 35),
                    "remarks": "Biometric punch verified",
                },
            )

        # Seed 1 sample LeaveRequest
        if not LeaveRequest.objects.filter(organization=org, teacher=teacher).exists():
            LeaveRequest.objects.create(
                organization=org,
                teacher=teacher,
                leave_type="CASUAL",
                from_date=today - timedelta(days=14),
                to_date=today - timedelta(days=14),
                days_count=1.0,
                reason="Personal family errand",
                status="APPROVED",
            )

    # Also ensure timetable entries mention Patel / Khan for DPS SCH-001 so schedule filter matches directly
    dps = Organization.objects.filter(code="SCH-001").first()
    if dps:
        StudentTimetableSlot.objects.filter(organization=dps, teacher_name="Mr. R. Patel").update(
            teacher_name="Ms. Priya Patel"
        )
        StudentTimetableSlot.objects.filter(organization=dps, teacher_name="Ms. S. Khan").update(
            teacher_name="Mr. Aamir Khan"
        )


def reverse_seed(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code__startswith="teacher_portal.").delete()


class Migration(migrations.Migration):
    dependencies = [
        ("student_portal", "0002_seed_student_portal_menus_and_data"),
        ("school_setup", "0012_leaverequest_staffattendance_studentattendance"),
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_teacher_portal, reverse_code=reverse_seed),
    ]
