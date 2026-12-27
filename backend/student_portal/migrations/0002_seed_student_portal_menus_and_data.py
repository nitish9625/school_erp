from datetime import date, timedelta
from django.db import migrations
from django.utils import timezone


def seed_student_portal_menus_and_data(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    Organization = apps.get_model("master", "Organization")
    MenuGroup = apps.get_model("master", "MenuGroup")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Student = apps.get_model("master", "Student")
    User = apps.get_model("accounts", "User")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    StudentTimetableSlot = apps.get_model("student_portal", "StudentTimetableSlot")
    HomeworkAssignment = apps.get_model("student_portal", "HomeworkAssignment")
    HomeworkSubmission = apps.get_model("student_portal", "HomeworkSubmission")
    StudentLeaveRequest = apps.get_model("student_portal", "StudentLeaveRequest")
    ExamResult = apps.get_model("student_portal", "ExamResult")
    StudentFeeInvoice = apps.get_model("student_portal", "StudentFeeInvoice")
    CampusNotice = apps.get_model("student_portal", "CampusNotice")
    StudentServiceProfile = apps.get_model("student_portal", "StudentServiceProfile")

    # 1. Seed Dynamic Student Portal Menu Hierarchy (all codes prefixed with student_portal.)
    student_menus = [
        {
            "code": "student_portal.dashboard.view",
            "title": "Student Dashboard",
            "route": "/dashboard",
            "icon": "ri-dashboard-3-line",
            "order": 1,
            "children": [],
        },
        {
            "code": "student_portal.profile.view",
            "title": "My Profile & ID Card",
            "route": "/profile",
            "icon": "ri-id-card-line",
            "order": 2,
            "children": [],
        },
        {
            "code": "student_portal.academics.view",
            "title": "Academics",
            "route": "/timetable",
            "icon": "ri-book-open-line",
            "order": 3,
            "children": [
                {"code": "student_portal.timetable.view", "title": "Class Timetable", "route": "/timetable", "icon": "ri-calendar-2-line", "order": 1},
                {"code": "student_portal.bell_schedule.view", "title": "Bell Schedule", "route": "/bell-schedule", "icon": "ri-time-line", "order": 2},
                {"code": "student_portal.homework.view", "title": "Homework & Tasks", "route": "/homework", "icon": "ri-task-line", "order": 3},
                {"code": "student_portal.syllabus.view", "title": "Syllabus & Books", "route": "/syllabus", "icon": "ri-book-mark-line", "order": 4},
            ],
        },
        {
            "code": "student_portal.attendance_group.view",
            "title": "Attendance & Leave",
            "route": "/attendance",
            "icon": "ri-calendar-check-line",
            "order": 4,
            "children": [
                {"code": "student_portal.attendance.view", "title": "My Attendance", "route": "/attendance", "icon": "ri-calendar-event-line", "order": 1},
                {"code": "student_portal.leave.view", "title": "Apply Leave", "route": "/leave", "icon": "ri-calendar-close-line", "order": 2},
            ],
        },
        {
            "code": "student_portal.exams_group.view",
            "title": "Examinations & Marks",
            "route": "/exams",
            "icon": "ri-award-line",
            "order": 5,
            "children": [
                {"code": "student_portal.exams.view", "title": "Exam Datesheet", "route": "/exams", "icon": "ri-file-list-2-line", "order": 1},
                {"code": "student_portal.report_card.view", "title": "Report Card & Marks", "route": "/report-card", "icon": "ri-bar-chart-grouped-line", "order": 2},
            ],
        },
        {
            "code": "student_portal.fees.view",
            "title": "Fees & Receipts",
            "route": "/fees",
            "icon": "ri-bank-card-line",
            "order": 6,
            "children": [],
        },
        {
            "code": "student_portal.services_group.view",
            "title": "Campus Services",
            "route": "/services",
            "icon": "ri-service-line",
            "order": 7,
            "children": [
                {"code": "student_portal.transport.view", "title": "Transport Route", "route": "/transport", "icon": "ri-bus-line", "order": 1},
                {"code": "student_portal.library.view", "title": "Library Books", "route": "/library", "icon": "ri-book-2-line", "order": 2},
                {"code": "student_portal.hostel.view", "title": "Hostel Details", "route": "/hostel", "icon": "ri-hotel-line", "order": 3},
            ],
        },
        {
            "code": "student_portal.notices_group.view",
            "title": "Notices & Calendar",
            "route": "/notices",
            "icon": "ri-megaphone-line",
            "order": 8,
            "children": [
                {"code": "student_portal.notices.view", "title": "Notice Board", "route": "/notices", "icon": "ri-notification-3-line", "order": 1},
                {"code": "student_portal.calendar.view", "title": "Academic Calendar", "route": "/calendar", "icon": "ri-calendar-todo-line", "order": 2},
                {"code": "student_portal.holidays.view", "title": "Holidays List", "route": "/holidays", "icon": "ri-star-line", "order": 3},
            ],
        },
    ]

    all_sp_menus = []
    for item in student_menus:
        parent = SystemMenu.objects.filter(permission_code=item["code"]).first()
        if not parent:
            parent = SystemMenu.objects.create(
                permission_code=item["code"],
                title=item["title"],
                route=item["route"],
                icon=item["icon"],
                applicable_to="ALL",
                module_group="Student Portal",
                order_index=item["order"],
                is_hidden=False,
                is_active=True,
            )
        else:
            parent.title = item["title"]
            parent.route = item["route"]
            parent.icon = item["icon"]
            parent.module_group = "Student Portal"
            parent.order_index = item["order"]
            parent.is_hidden = False
            parent.is_active = True
            parent.save()
        all_sp_menus.append(parent)

        for c in item.get("children", []):
            child = SystemMenu.objects.filter(permission_code=c["code"]).first()
            if not child:
                child = SystemMenu.objects.create(
                    permission_code=c["code"],
                    title=c["title"],
                    route=c["route"],
                    icon=c["icon"],
                    applicable_to="ALL",
                    parent=parent,
                    module_group="Student Portal",
                    order_index=c["order"],
                    is_hidden=False,
                    is_active=True,
                )
            else:
                child.title = c["title"]
                child.route = c["route"]
                child.icon = c["icon"]
                child.parent = parent
                child.module_group = "Student Portal"
                child.order_index = c["order"]
                child.is_hidden = False
                child.is_active = True
                child.save()
            all_sp_menus.append(child)

    # Link to Organizations & MenuGroups
    orgs = list(Organization.objects.all())
    for org in orgs:
        org.menus.add(*all_sp_menus)
    for grp in MenuGroup.objects.filter(is_active=True):
        existing_ids = set(MenuGroupMenu.objects.filter(menu_group=grp).values_list("system_menu_id", flat=True))
        to_create = [
            MenuGroupMenu(menu_group=grp, system_menu=m, order_index=m.order_index)
            for m in all_sp_menus
            if m.id not in existing_ids
        ]
        if to_create:
            MenuGroupMenu.objects.bulk_create(to_create, ignore_conflicts=True)

    # 2. Enforce RBAC: Student roles get Student Portal permissions ONLY (not Staff/Admin menus)
    student_roles = list(Role.objects.filter(name__icontains="Student"))
    sp_ids = {m.id for m in all_sp_menus}
    interactive_create_codes = {"student_portal.homework.view", "student_portal.leave.view"}
    interactive_edit_codes = {"student_portal.profile.view", "student_portal.homework.view"}
    exportable_codes = {"student_portal.report_card.view", "student_portal.fees.view", "student_portal.profile.view"}

    for role in student_roles:
        # Restrict non-student-portal menus for Student roles
        RoleMenuPermission.objects.filter(role=role).exclude(menu_id__in=sp_ids).update(
            can_view=False, can_create=False, can_edit=False, can_delete=False, can_export=False
        )
        for m in all_sp_menus:
            RoleMenuPermission.objects.update_or_create(
                role=role,
                menu=m,
                defaults={
                    "can_view": True,
                    "can_create": m.permission_code in interactive_create_codes,
                    "can_edit": m.permission_code in interactive_edit_codes,
                    "can_delete": False,
                    "can_export": m.permission_code in exportable_codes,
                },
            )

    # 3. Provision & Link Student profiles + rich operational data for all orgs and student accounts
    today = date.today()
    student_users = list(User.objects.filter(role__name__icontains="Student"))

    for su in student_users:
        org = su.organization or (orgs[0] if orgs else None)
        if not org:
            continue
        adm = f"ADM-{org.id}-{su.id:03d}"
        st = Student.objects.filter(user=su).first()
        if not st:
            st = Student.objects.create(
                organization=org,
                user=su,
                admission_number=adm,
                roll_number=f"{10 + su.id}",
                first_name=su.first_name or su.username.split(".")[0].title(),
                last_name=su.last_name or "Scholar",
                email=su.email or f"{su.username}@school.edu",
                phone_number=su.phone_number or "+91 98110 45102",
                grade_level="Grade 10",
                section="A",
                gender="Male" if su.id % 2 == 0 else "Female",
                date_of_birth=date(2010, 5, 14),
                date_of_admission=date(2024, 4, 1),
                blood_group="O+",
                guardian_name=f"Mr. Rajesh {su.last_name or 'Guardian'}",
                guardian_phone="+91 98110 99881",
                guardian_relation="Father",
                address="B-42, Vasant Vihar, New Delhi",
                status="ACTIVE",
                custom_fields_data={
                    "house": "Blue Sapphire",
                    "stream": "Science & Mathematics",
                    "medical_allergies": "None",
                },
            )

        # Seed Student Service Profile
        StudentServiceProfile.objects.get_or_create(
            student=st,
            defaults={
                "organization": org,
                "transport_route": "Route R-04 (Vasant Vihar - Main Campus)",
                "bus_number": "DL-1PC-4092",
                "driver_name": "Rameshwar Yadav",
                "driver_phone": "+91 98104 22310",
                "pickup_stop": "Vasant Vihar Block C Gate",
                "pickup_time": "07:25 AM",
                "is_hosteler": False,
                "hostel_name": "Day Scholar (Transport Enrolled)",
                "library_card_number": f"LIB-{org.id}-{st.id:04d}",
                "issued_books_json": [
                    {
                        "title": "NCERT Physics Part 1 — Class X",
                        "author": "NCERT Editorial Board",
                        "isbn": "978-81-7450-631-3",
                        "issue_date": str(today - timedelta(days=9)),
                        "due_date": str(today + timedelta(days=5)),
                        "status": "Issued",
                    },
                    {
                        "title": "Higher Algebra & Problem Solving",
                        "author": "H.S. Hall & S.R. Knight",
                        "isbn": "978-93-5094-001-2",
                        "issue_date": str(today - timedelta(days=14)),
                        "due_date": str(today + timedelta(days=1)),
                        "status": "Due Soon",
                    },
                ],
            },
        )

        # Seed Exam Results + Upcoming Datesheet
        if not ExamResult.objects.filter(student=st).exists():
            exam_rows = [
                ("Mid-Term Assessment 2026-27", "MATH-10", "Mathematics", today - timedelta(days=30), 100.0, 94.0, "A+", "Outstanding problem solving", "Hall A-1", True),
                ("Mid-Term Assessment 2026-27", "SCI-10", "Science & Lab", today - timedelta(days=28), 100.0, 89.0, "A", "Strong practical work", "Lab-2", True),
                ("Mid-Term Assessment 2026-27", "ENG-10", "English Literature", today - timedelta(days=26), 100.0, 91.0, "A+", "Excellent essay clarity", "Hall A-1", True),
                ("Mid-Term Assessment 2026-27", "CS-10", "Computer Science", today - timedelta(days=24), 100.0, 96.0, "A+", "Top score in Python & SQL", "Comp Lab", True),
                ("Mid-Term Assessment 2026-27", "SST-10", "Social Studies", today - timedelta(days=22), 100.0, 84.0, "A", "Good historical analysis", "Hall A-2", True),
                ("Final Pre-Board 2026-27", "MATH-10", "Mathematics", today + timedelta(days=12), 100.0, None, "", "09:30 AM - 12:30 PM", "Exam Hall 1", True),
                ("Final Pre-Board 2026-27", "SCI-10", "Science & Lab", today + timedelta(days=15), 100.0, None, "", "09:30 AM - 12:30 PM", "Exam Hall 1", True),
                ("Final Pre-Board 2026-27", "ENG-10", "English Literature", today + timedelta(days=18), 100.0, None, "", "09:30 AM - 12:30 PM", "Exam Hall 2", True),
            ]
            for e_name, scode, sname, edate, maxm, obtm, grd, rem, rno, pub in exam_rows:
                ExamResult.objects.create(
                    organization=org,
                    student=st,
                    exam_name=e_name,
                    subject_code=scode,
                    subject_name=sname,
                    exam_date=edate,
                    max_marks=maxm,
                    marks_obtained=obtm,
                    grade=grd,
                    remarks=rem,
                    room_number=rno,
                    is_published=pub,
                )

        # Seed Fee Invoices
        if not StudentFeeInvoice.objects.filter(student=st).exists():
            StudentFeeInvoice.objects.create(
                organization=org,
                student=st,
                invoice_number=f"INV-{org.id}{st.id}-Q1",
                title="Quarter 1 Tuition & Lab Fee (Apr–Jun)",
                fee_category="Tuition",
                amount=18500.0,
                paid_amount=18500.0,
                due_date=today - timedelta(days=90),
                status="PAID",
                payment_mode="UPI",
                receipt_number=f"RCPT-{org.id}-{st.id:03d}01",
                paid_at=timezone.now() - timedelta(days=92),
            )
            StudentFeeInvoice.objects.create(
                organization=org,
                student=st,
                invoice_number=f"INV-{org.id}{st.id}-Q2",
                title="Quarter 2 Tuition & Smart Class Fee (Jul–Sep)",
                fee_category="Tuition",
                amount=18500.0,
                paid_amount=18500.0,
                due_date=today - timedelta(days=35),
                status="PAID",
                payment_mode="Net Banking",
                receipt_number=f"RCPT-{org.id}-{st.id:03d}02",
                paid_at=timezone.now() - timedelta(days=37),
            )
            StudentFeeInvoice.objects.create(
                organization=org,
                student=st,
                invoice_number=f"INV-{org.id}{st.id}-Q3",
                title="Quarter 3 Tuition & Exam Fee (Oct–Dec)",
                fee_category="Tuition",
                amount=19200.0,
                paid_amount=0.0,
                due_date=today + timedelta(days=10),
                status="PENDING",
            )
            StudentFeeInvoice.objects.create(
                organization=org,
                student=st,
                invoice_number=f"INV-{org.id}{st.id}-TRN",
                title="Annual Bus Transport & Activity Charge",
                fee_category="Transport",
                amount=4800.0,
                paid_amount=0.0,
                due_date=today + timedelta(days=15),
                status="PENDING",
            )

        # Seed Student Leave Request
        if not StudentLeaveRequest.objects.filter(student=st).exists():
            StudentLeaveRequest.objects.create(
                organization=org,
                student=st,
                leave_type="SICK",
                from_date=today - timedelta(days=12),
                to_date=today - timedelta(days=11),
                days_count=2.0,
                reason="Mild seasonal fever — doctor advised 2 days rest.",
                status="APPROVED",
                reviewer_remarks="Approved by Class Teacher. Get well soon.",
            )

    # 4. Seed Per-Organization Timetable, Homework & Notices
    for org in orgs:
        if not StudentTimetableSlot.objects.filter(organization=org).exists():
            days = ["MON", "TUE", "WED", "THU", "FRI", "SAT"]
            schedule_matrix = [
                (1, "08:00 AM", "08:45 AM", False, [("Mathematics", "MATH", "Mr. R. Patel", "R-101"), ("Physics", "PHY", "Ms. S. Khan", "Lab-1"), ("Mathematics", "MATH", "Mr. R. Patel", "R-101"), ("Computer Science", "CS", "Mr. A. Verma", "Comp-1"), ("Mathematics", "MATH", "Mr. R. Patel", "R-101"), ("Club Activity", "ACT", "Ms. N. Rao", "Hall")]),
                (2, "08:45 AM", "09:30 AM", False, [("English Lit.", "ENG", "Ms. N. Rao", "R-101"), ("Mathematics", "MATH", "Mr. R. Patel", "R-101"), ("Chemistry", "CHE", "Dr. M. Iyer", "Lab-2"), ("English Lit.", "ENG", "Ms. N. Rao", "R-101"), ("Physics", "PHY", "Ms. S. Khan", "Lab-1"), ("Mathematics", "MATH", "Mr. R. Patel", "R-101")]),
                (3, "09:30 AM", "10:15 AM", False, [("Science Lab", "SCI", "Ms. S. Khan", "Lab-1"), ("Social Studies", "SST", "Mr. D. Nair", "R-101"), ("English Lit.", "ENG", "Ms. N. Rao", "R-101"), ("Mathematics", "MATH", "Mr. R. Patel", "R-101"), ("Social Studies", "SST", "Mr. D. Nair", "R-101"), ("Sports / PT", "PT", "Coach K.", "Ground")]),
                (4, "10:15 AM", "10:40 AM", True, [("Morning Recess Break", "BRK", "", "Cafeteria")] * 6),
                (5, "10:40 AM", "11:25 AM", False, [("Computer Science", "CS", "Mr. A. Verma", "Comp-1"), ("English Lit.", "ENG", "Ms. N. Rao", "R-101"), ("Social Studies", "SST", "Mr. D. Nair", "R-101"), ("Biology / Lab", "BIO", "Ms. P. Das", "Lab-3"), ("English Lit.", "ENG", "Ms. N. Rao", "R-101"), ("Library Hour", "LIB", "Mrs. R. Sen", "Library")]),
                (6, "11:25 AM", "12:10 PM", False, [("Hindi / II Lang", "HIN", "Mrs. K. Joshi", "R-101"), ("Computer Science", "CS", "Mr. A. Verma", "Comp-1"), ("Hindi / II Lang", "HIN", "Mrs. K. Joshi", "R-101"), ("Social Studies", "SST", "Mr. D. Nair", "R-101"), ("Computer Science", "CS", "Mr. A. Verma", "Comp-1"), ("Mentoring Circle", "MNT", "Class Teacher", "R-101")]),
            ]
            for p_num, st_t, en_t, is_brk, per_day in schedule_matrix:
                for d_idx, day_code in enumerate(days):
                    sub_name, sub_code, t_name, rm = per_day[d_idx]
                    StudentTimetableSlot.objects.create(
                        organization=org,
                        grade_level="Grade 10",
                        section="A",
                        day_of_week=day_code,
                        period_number=p_num,
                        start_time=st_t,
                        end_time=en_t,
                        subject_name=sub_name,
                        subject_code=sub_code,
                        teacher_name=t_name,
                        room_number=rm,
                        is_break=is_brk,
                    )

        if not HomeworkAssignment.objects.filter(organization=org).exists():
            hw1 = HomeworkAssignment.objects.create(
                organization=org,
                grade_level="Grade 10",
                section="A",
                subject_name="Mathematics",
                title="Quadratic Equations — Exercise 4.3 Problem Set",
                description="Solve questions 1 to 10 showing complete discriminant steps and graphical verification.",
                teacher_name="Mr. R. Patel",
                due_date=today + timedelta(days=3),
                max_marks=25,
                status="ACTIVE",
            )
            HomeworkAssignment.objects.create(
                organization=org,
                grade_level="Grade 10",
                section="A",
                subject_name="Physics",
                title="Ray Optics Lab Diagram & Refraction Numericals",
                description="Draw labeled concave mirror & convex lens ray diagrams and complete numerical sheet #2.",
                teacher_name="Ms. S. Khan",
                due_date=today + timedelta(days=5),
                max_marks=20,
                status="ACTIVE",
            )
            HomeworkAssignment.objects.create(
                organization=org,
                grade_level="Grade 10",
                section="A",
                subject_name="Computer Science",
                title="Python & SQL Student Database Mini-Query Lab",
                description="Write 5 SQL aggregate queries and attach sample output screenshots.",
                teacher_name="Mr. A. Verma",
                due_date=today + timedelta(days=2),
                max_marks=30,
                status="ACTIVE",
            )
            # Mark hw1 submitted/graded for first student in org for realism
            first_st = Student.objects.filter(organization=org).first()
            if first_st:
                HomeworkSubmission.objects.get_or_create(
                    assignment=hw1,
                    student=first_st,
                    defaults={
                        "submitted_text": "Completed all 10 quadratic root derivations and attached plot summary.",
                        "status": "GRADED",
                        "marks_obtained": 23.0,
                        "teacher_feedback": "Very neat derivation steps!",
                    },
                )

        if not CampusNotice.objects.filter(organization=org).exists():
            CampusNotice.objects.create(
                organization=org,
                title="Final Pre-Board Examination Datesheet Released (2026-27)",
                content="Students are advised to check their Examination Datesheet under the Examinations & Marks tab. Reporting time is 09:00 AM with valid Student ID Card.",
                category="EXAM",
                target_audience="STUDENT",
                published_by="Controller of Examinations",
                is_pinned=True,
                is_active=True,
            )
            CampusNotice.objects.create(
                organization=org,
                title="Annual Science & Robotics Exhibition Registration Open",
                content="Submit team project abstracts to your Science teacher before Friday. Top 3 teams represent the school at the Inter-School Innovation Fair.",
                category="EVENT",
                target_audience="STUDENT",
                published_by="Principal's Office",
                is_pinned=True,
                is_active=True,
            )
            CampusNotice.objects.create(
                organization=org,
                title="Winter Uniform & Gate Timing Advisory",
                content="From Monday onward, full winter blazer uniform is mandatory during morning assembly. Campus gates close promptly at 07:55 AM.",
                category="GENERAL",
                target_audience="ALL",
                published_by="School Administration",
                is_pinned=False,
                is_active=True,
            )


class Migration(migrations.Migration):

    dependencies = [
        ("student_portal", "0001_initial"),
        ("master", "0024_seed_implementation_menu_and_sessions"),
        ("accounts", "0003_role_is_active_role_permissions"),
    ]

    operations = [
        migrations.RunPython(seed_student_portal_menus_and_data, migrations.RunPython.noop),
    ]
