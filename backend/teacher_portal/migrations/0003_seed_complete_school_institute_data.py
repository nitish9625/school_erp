from django.db import migrations


def seed_complete_portals(apps, schema_editor):
    from datetime import date

    SystemMenu = apps.get_model("master", "SystemMenu")
    Organization = apps.get_model("master", "Organization")
    MenuGroup = apps.get_model("master", "MenuGroup")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Teacher = apps.get_model("master", "Teacher")
    Student = apps.get_model("master", "Student")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    Subject = apps.get_model("school_setup", "Subject")
    Holiday = apps.get_model("school_setup", "Holiday")
    CalendarEvent = apps.get_model("school_setup", "CalendarEvent")
    StudyMaterial = apps.get_model("teacher_portal", "StudyMaterial")
    LessonPlan = apps.get_model("teacher_portal", "LessonPlan")
    PortalMessage = apps.get_model("teacher_portal", "PortalMessage")
    DocumentRequest = apps.get_model("teacher_portal", "DocumentRequest")
    TeacherPayslip = apps.get_model("teacher_portal", "TeacherPayslip")

    # 1. Seed new dynamic menu entries for Student Portal & Teacher Portal
    def upsert_menu(code, title, route, icon, module_group, order, parent_code=None):
        parent = SystemMenu.objects.filter(permission_code=parent_code).first() if parent_code else None
        m = SystemMenu.objects.filter(permission_code=code).first()
        if not m:
            m = SystemMenu.objects.create(
                permission_code=code,
                title=title,
                route=route,
                icon=icon,
                applicable_to="ALL",
                parent=parent,
                module_group=module_group,
                order_index=order,
                is_hidden=False,
                is_active=True,
            )
        else:
            m.title = title
            m.route = route
            m.icon = icon
            m.parent = parent
            m.module_group = module_group
            m.order_index = order
            m.is_hidden = False
            m.is_active = True
            m.save()
        return m

    new_sp_menus = [
        upsert_menu("student_portal.study_materials.view", "Study Materials & Notes", "/study-materials", "ri-folder-download-line", "Student Portal", 1035, "student_portal.academics.view"),
        upsert_menu("student_portal.documents.view", "Admit Card & Certificates", "/documents", "ri-file-paper-2-line", "Student Portal", 1055, None),
        upsert_menu("student_portal.messages.view", "Ask Doubt & Mentorship", "/messages", "ri-chat-3-line", "Student Portal", 1074, "student_portal.notices_group.view"),
    ]

    new_tp_menus = [
        upsert_menu("teacher_portal.study_materials.view", "Study Materials", "/study-materials", "ri-folder-upload-line", "Teacher Portal", 2024, "teacher_portal.classes_group.view"),
        upsert_menu("teacher_portal.lesson_plans.view", "Lesson Plans & Syllabus", "/lesson-plans", "ri-list-check-3", "Teacher Portal", 2025, "teacher_portal.classes_group.view"),
        upsert_menu("teacher_portal.my_payroll.view", "My Payroll & Slips", "/my-payroll", "ri-bank-card-2-line", "Teacher Portal", 2045, None),
        upsert_menu("teacher_portal.messages.view", "Student Doubts Inbox", "/messages", "ri-chat-quote-line", "Teacher Portal", 2064, "teacher_portal.notices_group.view"),
    ]

    all_new_menus = new_sp_menus + new_tp_menus
    orgs = list(Organization.objects.all())
    for org in orgs:
        org.menus.add(*all_new_menus)
    for grp in MenuGroup.objects.filter(is_active=True):
        existing_ids = set(MenuGroupMenu.objects.filter(menu_group=grp).values_list("system_menu_id", flat=True))
        to_add = [
            MenuGroupMenu(menu_group=grp, system_menu=m, order_index=m.order_index)
            for m in all_new_menus
            if m.id not in existing_ids
        ]
        if to_add:
            MenuGroupMenu.objects.bulk_create(to_add, ignore_conflicts=True)

    # RBAC permissions for Student roles vs Faculty roles
    for srole in Role.objects.filter(name__icontains="Student"):
        for m in new_sp_menus:
            RoleMenuPermission.objects.update_or_create(
                role=srole,
                menu=m,
                defaults={
                    "can_view": True,
                    "can_create": m.permission_code in {"student_portal.documents.view", "student_portal.messages.view"},
                    "can_edit": m.permission_code in {"student_portal.messages.view"},
                    "can_delete": False,
                    "can_export": m.permission_code == "student_portal.documents.view",
                },
            )
        for m in new_tp_menus:
            RoleMenuPermission.objects.update_or_create(
                role=srole,
                menu=m,
                defaults={"can_view": False, "can_create": False, "can_edit": False, "can_delete": False, "can_export": False},
            )

    for frole in Role.objects.exclude(name__icontains="Student"):
        for m in new_tp_menus:
            RoleMenuPermission.objects.update_or_create(
                role=frole,
                menu=m,
                defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True},
            )

    # 2. Seed rich School + Institute + Academy curriculum, calendar, holidays, materials, lesson plans, messages, payslips
    today = date.today()
    for org in orgs:
        org_type = (org.org_type or "SCHOOL").upper()

        if org_type == "INSTITUTE":
            subj_defs = [
                ("CS-301", "Data Structures & Algorithms", "DSA", "Core"),
                ("AI-303", "Machine Learning & Neural Nets", "ML", "Core"),
                ("EC-302", "VLSI & Embedded Systems", "VLSI", "Core"),
                ("CS-304", "Operating Systems & Kernels", "OS", "Core"),
                ("HS-305", "Engineering Ethics & IPR", "Ethics", "Elective"),
            ]
            cohort = ("B.Tech Sem 5", "CS-A")
            event_defs = [
                ("End-Semester Practical Viva", "EXAM", 6, "End-semester lab viva & project demonstrations for all batches"),
                ("Apex TechFest & Hackathon 2026", "WORKSHOP", 14, "36-hour campus AI & Robotics hackathon in Main Auditorium"),
                ("Faculty Academic Senate Meet", "MEETING", 20, "Curriculum review and NAAC accreditation prep"),
            ]
            mat_defs = [
                ("Data Structures & Algorithms", "NOTES", "Graph Traversals, Dijkstra & Dynamic Programming Notes", "Complete lecture handout covering BFS/DFS topological sort & shortest paths.", "https://docs.python.org/3/"),
                ("Machine Learning & Neural Nets", "SLIDES", "Backpropagation & Gradient Descent Deck", "Lecture slides with matrix calculus derivations and optimizer comparison.", "https://scikit-learn.org/"),
                ("VLSI & Embedded Systems", "LAB_MANUAL", "Verilog HDL Synthesis Lab Manual", "Step-by-step FPGA synthesis experiments 1 through 8.", "https://iverilog.fandom.com/"),
            ]
            lp_defs = [
                ("Data Structures & Algorithms", 1, "Asymptotic Analysis & Trees", "Big-O, AVL rotations, B-Trees", 100, "COMPLETED"),
                ("Data Structures & Algorithms", 2, "Graph Algorithms & Dynamic Programming", "BFS, DFS, Bellman-Ford, Knapsack", 70, "IN_PROGRESS"),
                ("Machine Learning & Neural Nets", 1, "Supervised Regression & Classification", "Linear/Logistic regression, SVM kernels", 100, "COMPLETED"),
                ("Machine Learning & Neural Nets", 2, "Deep Neural Networks & CNNs", "Conv layers, batch norm, ResNets", 45, "IN_PROGRESS"),
            ]
        elif org_type == "COMPANY":
            subj_defs = [
                ("FS-101", "Full Stack Angular & Django", "FullStack", "Core"),
                ("CL-102", "Cloud Architecture & Docker", "Cloud", "Core"),
                ("PM-103", "Agile Sprint Delivery", "Agile", "Elective"),
                ("DS-104", "Applied Data Analytics", "Analytics", "Core"),
            ]
            cohort = ("Enterprise Batch 2026", "A")
            event_defs = [
                ("Capstone Architecture Review", "EXAM", 8, "Final system design jury evaluation"),
                ("Cloud Security Workshop", "WORKSHOP", 15, "Zero-trust IAM & container hardening lab"),
            ]
            mat_defs = [
                ("Full Stack Angular & Django", "NOTES", "Signals, Standalone Components & GraphQL Playbook", "Production patterns for Angular 21 + Strawberry GraphQL.", "https://angular.dev/"),
                ("Cloud Architecture & Docker", "LAB_MANUAL", "Kubernetes Pod & Ingress Lab Guide", "Hands-on YAML exercises for staging deployments.", "https://kubernetes.io/"),
            ]
            lp_defs = [
                ("Full Stack Angular & Django", 1, "Angular Signals & Reactive State", "Computed signals, RxJS interop, guards", 100, "COMPLETED"),
                ("Cloud Architecture & Docker", 1, "Multi-Stage Docker Builds", "Alpine images, healthchecks, compose", 60, "IN_PROGRESS"),
            ]
        else:
            subj_defs = [
                ("MATH-10", "Mathematics", "Math", "Core"),
                ("SCI-10", "Science & Lab", "Science", "Core"),
                ("ENG-10", "English Literature", "English", "Language"),
                ("CS-10", "Computer Science", "CS", "Core"),
                ("SST-10", "Social Studies", "SST", "Core"),
            ]
            cohort = ("Grade 10", "A")
            event_defs = [
                ("Parent-Teacher Consultation (PTM)", "PTM", 5, "Term 1 progress review with class teachers & parents"),
                ("Pre-Board Assessment Series", "EXAM", 12, "Board-pattern descriptive examinations across core subjects"),
                ("Annual Science & Innovation Exhibition", "ACTIVITY", 19, "Working STEM models showcased by Grades 6 to 12"),
            ]
            mat_defs = [
                ("Mathematics", "NOTES", "Quadratic Equations & Arithmetic Progressions Formula Sheet", "Board exam solved examples and NCERT Exemplar derivations.", "https://ncert.nic.in/"),
                ("Science & Lab", "SLIDES", "Chemical Reactions, Acids & Optics Revision Slides", "Visual diagrams of ray optics and balancing equations.", "https://ncert.nic.in/"),
                ("Computer Science", "QUESTION_BANK", "Python File Handling & SQL Sample Paper 2026-27", "50 high-yield competency questions with marking scheme.", "https://docs.python.org/3/"),
            ]
            lp_defs = [
                ("Mathematics", 1, "Real Numbers & Polynomials", "Euclid lemma, zeroes & factor theorem", 100, "COMPLETED"),
                ("Mathematics", 2, "Quadratic Equations & Trigonometry", "Discriminant, heights & distances", 75, "IN_PROGRESS"),
                ("Science & Lab", 1, "Chemical Reactions & Metals", "Redox, reactivity series & corrosion", 100, "COMPLETED"),
                ("Science & Lab", 2, "Light — Reflection & Refraction", "Spherical mirrors, Snell's law, power of lens", 50, "IN_PROGRESS"),
            ]

        for idx, (code, name, short, cat) in enumerate(subj_defs, 1):
            Subject.objects.get_or_create(
                organization=org,
                code=code,
                defaults={"name": name, "short_name": short, "category": cat, "display_order": idx, "status": "ACTIVE"},
            )

        holidays_data = [
            ("Republic Day", date(2026, 1, 26), "NATIONAL", "National holiday — campus closed"),
            ("Holi Festival", date(2026, 3, 4), "SCHOOL", "Festival of colors"),
            ("Independence Day", date(2026, 8, 15), "NATIONAL", "Flag hoisting ceremony followed by holiday"),
            ("Gandhi Jayanti", date(2026, 10, 2), "NATIONAL", "National holiday"),
            ("Winter Vacation Break", date(2026, 12, 31), "SCHOOL", "Scheduled year-end break"),
        ]
        for h_name, h_date, h_scope, h_desc in holidays_data:
            Holiday.objects.get_or_create(
                organization=org,
                name=h_name,
                date=h_date,
                defaults={"scope": h_scope, "description": h_desc, "status": "ACTIVE"},
            )

        for ev_title, ev_type, offset_days, ev_desc in event_defs:
            ev_d = date.fromordinal(today.toordinal() + offset_days)
            CalendarEvent.objects.get_or_create(
                organization=org,
                title=ev_title,
                start_date=ev_d,
                defaults={
                    "end_date": ev_d,
                    "event_type": ev_type,
                    "description": ev_desc,
                    "audience": "ALL_SCHOOL",
                    "status": "PUBLISHED",
                    "is_all_day": True,
                },
            )

        teacher = Teacher.objects.filter(organization=org).first()
        teacher_name = f"{teacher.first_name} {teacher.last_name}".strip() if teacher else "Faculty Mentor"

        for subj, title, m_type_or_t, desc_or_url in []:
            pass

        for subj, m_type, title, desc, url in mat_defs:
            StudyMaterial.objects.get_or_create(
                organization=org,
                title=title,
                defaults={
                    "grade_level": cohort[0],
                    "section": cohort[1],
                    "subject_name": subj,
                    "description": desc,
                    "material_type": m_type,
                    "resource_url": url,
                    "uploaded_by": teacher_name,
                    "is_published": True,
                },
            )

        for subj, u_no, u_title, topics, pct, st_val in lp_defs:
            LessonPlan.objects.get_or_create(
                organization=org,
                subject_name=subj,
                unit_number=u_no,
                defaults={
                    "grade_level": cohort[0],
                    "section": cohort[1],
                    "unit_title": u_title,
                    "topics_summary": topics,
                    "target_date": date.fromordinal(today.toordinal() + u_no * 10),
                    "completion_pct": pct,
                    "status": st_val,
                    "teacher_name": teacher_name,
                },
            )

        # Student Doubts & Document Requests
        for student in Student.objects.filter(organization=org)[:2]:
            student_name = f"{student.first_name} {student.last_name}".strip()
            if not PortalMessage.objects.filter(organization=org, student=student).exists():
                PortalMessage.objects.create(
                    organization=org,
                    student=student,
                    teacher=teacher,
                    sender_name=student_name,
                    sender_role="STUDENT",
                    recipient_name=teacher_name,
                    subject="Clarification on Term Assessment Syllabus",
                    message_body="Could you confirm which chapters/units carry maximum weightage for the upcoming assessment?",
                    reply_body="Focus on Units 1 & 2 along with all solved Question Bank problems shared in Study Materials.",
                    replied_by=teacher_name,
                    status="REPLIED",
                )
            if not DocumentRequest.objects.filter(organization=org, student=student).exists():
                DocumentRequest.objects.create(
                    organization=org,
                    student=student,
                    doc_type="BONAFIDE",
                    purpose="Scholarship / Education Bank Account Verification",
                    status="ISSUED",
                    issue_code=f"CERT-{org.id}-{student.id:04d}",
                    remarks="Verified and digitally signed by Administration",
                )

        # Monthly Payslips for all Teachers / Professors in this org
        payslip_months = [
            ("December 2026", date(2026, 12, 24), "PAID"),
            ("November 2026", date(2026, 11, 30), "PAID"),
            ("October 2026", date(2026, 10, 31), "PAID"),
        ]
        for t in Teacher.objects.filter(organization=org):
            base = 65000.0 if org_type == "INSTITUTE" else (72000.0 if org_type == "COMPANY" else 48000.0)
            hra = round(base * 0.30, 0)
            spec = 8500.0
            pf = 3600.0
            tds = round(base * 0.08, 0)
            net = base + hra + spec - pf - tds
            for idx, (m_label, p_date, p_stat) in enumerate(payslip_months, 1):
                TeacherPayslip.objects.get_or_create(
                    organization=org,
                    teacher=t,
                    month_label=m_label,
                    defaults={
                        "payslip_number": f"PAY-{org.id}-{t.id:03d}-26{13-idx:02d}",
                        "pay_date": p_date,
                        "basic_salary": base,
                        "hra_allowance": hra,
                        "special_allowance": spec,
                        "pf_deduction": pf,
                        "tds_deduction": tds,
                        "net_pay": net,
                        "payment_status": p_stat,
                    },
                )


def reverse_seed(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(
        permission_code__in=[
            "student_portal.study_materials.view",
            "student_portal.documents.view",
            "student_portal.messages.view",
            "teacher_portal.study_materials.view",
            "teacher_portal.lesson_plans.view",
            "teacher_portal.my_payroll.view",
            "teacher_portal.messages.view",
        ]
    ).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("teacher_portal", "0002_initial"),
    ]

    operations = [
        migrations.RunPython(seed_complete_portals, reverse_code=reverse_seed),
    ]
