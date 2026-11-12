from django.core.management.base import BaseCommand
from master.models import Organization, OrganizationType, SystemMenu, MenuAudience, Country, State, City
from accounts.models import User, Role, RoleMenuPermission

class Command(BaseCommand):
    help = "Seed initial Organizations, System Menus, Roles, and RoleMenuPermissions for School ERP"

    def handle(self, *args, **options):
        self.stdout.write("Seeding Geographic Masters...")
        india, _ = Country.objects.get_or_create(code="IN", defaults={"name": "India", "phone_code": "+91", "currency_code": "INR"})
        delhi_state, _ = State.objects.get_or_create(country=india, name="Delhi", defaults={"code": "DL"})
        delhi_city, _ = City.objects.get_or_create(state=delhi_state, name="New Delhi", defaults={"code": "DEL"})

        karnataka_state, _ = State.objects.get_or_create(country=india, name="Karnataka", defaults={"code": "KA"})
        bengaluru_city, _ = City.objects.get_or_create(state=karnataka_state, name="Bengaluru", defaults={"code": "BLR"})

        self.stdout.write("Seeding Organizations...")
        school_org, _ = Organization.objects.get_or_create(
            code="SCH-001",
            defaults={
                "name": "Delhi Public School",
                "org_type": OrganizationType.SCHOOL,
                "tagline": "Service Before Self • K-12 Excellence",
                "established_year": 1998,
                "affiliation_board": "CBSE",
                "affiliation_number": "CBSE-DEL-9912",
                "principal_or_director_name": "Dr. R. K. Sharma",
                "principal_or_director_email": "principal@dpsdelhi.edu",
                "phone": "+91 11 2789 4500",
                "email": "contact@dpsdelhi.edu",
                "country": india,
                "state": delhi_state,
                "city": delhi_city,
                "currency_code": "INR",
                "timezone": "Asia/Kolkata",
                "is_active": True,
            }
        )

        institute_org, _ = Organization.objects.get_or_create(
            code="INST-002",
            defaults={
                "name": "Apex Institute of Advanced Technologies",
                "org_type": OrganizationType.INSTITUTE,
                "tagline": "Empowering Future Engineers & AI Researchers",
                "established_year": 2012,
                "affiliation_board": "AICTE / State Technical University",
                "affiliation_number": "AICTE-ENGG-8821",
                "principal_or_director_name": "Prof. Singhania",
                "principal_or_director_email": "director@apexiat.edu",
                "phone": "+91 80 4120 7700",
                "email": "info@apexiat.edu",
                "country": india,
                "state": karnataka_state,
                "city": bengaluru_city,
                "currency_code": "INR",
                "timezone": "Asia/Kolkata",
                "is_active": True,
            }
        )

        self.stdout.write("Seeding Master System Menus...")
        # Super Admin / Global Menus (Controlled by Django Dashboard)
        m_admin_dash, _ = SystemMenu.objects.get_or_create(
            permission_code="admin.dashboard.view",
            defaults={
                "title": "Control Center",
                "route": "/",
                "icon": "dashboard",
                "applicable_to": MenuAudience.ALL,
                "module_group": "System Administration",
                "order_index": 1,
                "badge_text": "DJANGO",
                "badge_color": "indigo",
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_orgs, _ = SystemMenu.objects.get_or_create(
            permission_code="master.orgs.view",
            defaults={
                "title": "Institutions Directory",
                "route": "/",
                "icon": "building",
                "applicable_to": MenuAudience.ALL,
                "module_group": "System Administration",
                "order_index": 2,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_menus_master, _ = SystemMenu.objects.get_or_create(
            permission_code="master.menus.view",
            defaults={
                "title": "System Menus Master",
                "route": "/",
                "icon": "shield",
                "applicable_to": MenuAudience.ALL,
                "module_group": "System Administration",
                "order_index": 3,
                "badge_text": "CORE",
                "badge_color": "purple",
                "is_hidden": False,
                "is_active": True,
            }
        )

        # School Modules (Controlled by School Admin)
        m_sch_dash, _ = SystemMenu.objects.get_or_create(
            permission_code="school.dashboard.view",
            defaults={
                "title": "School Overview",
                "route": "/",
                "icon": "dashboard",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Academics",
                "order_index": 1,
                "badge_text": "K-12",
                "badge_color": "sky",
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_classes, _ = SystemMenu.objects.get_or_create(
            permission_code="school.classes.view",
            defaults={
                "title": "Classes & Sections",
                "route": "/",
                "icon": "school",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Academics",
                "order_index": 2,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_students, _ = SystemMenu.objects.get_or_create(
            permission_code="school.students.view",
            defaults={
                "title": "Student Enrollment",
                "route": "/",
                "icon": "graduation-cap",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Academics",
                "order_index": 3,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_teachers, _ = SystemMenu.objects.get_or_create(
            permission_code="school.teachers.view",
            defaults={
                "title": "Faculty & Staff",
                "route": "/",
                "icon": "briefcase",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Academics",
                "order_index": 4,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_attendance, _ = SystemMenu.objects.get_or_create(
            permission_code="school.attendance.view",
            defaults={
                "title": "Attendance Register",
                "route": "/",
                "icon": "calendar",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Academics",
                "order_index": 5,
                "badge_text": "DAILY",
                "badge_color": "emerald",
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_exams, _ = SystemMenu.objects.get_or_create(
            permission_code="school.exams.view",
            defaults={
                "title": "Examinations & Marks",
                "route": "/",
                "icon": "award",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Academics",
                "order_index": 6,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_roles, _ = SystemMenu.objects.get_or_create(
            permission_code="school.roles.view",
            defaults={
                "title": "Staff Roles & Access",
                "route": "/",
                "icon": "lock",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Governance",
                "order_index": 7,
                "badge_text": "ADMIN",
                "badge_color": "amber",
                "is_hidden": False,
                "is_active": True,
            }
        m_sch_setup, _ = SystemMenu.objects.get_or_create(
            permission_code="school.setup.view",
            defaults={
                "title": "School Setup",
                "route": "/school-setup",
                "icon": "ri-store-2-line",
                "applicable_to": MenuAudience.SCHOOL,
                "module_group": "School Setup",
                "order_index": 8,
                "badge_text": "CONFIG",
                "badge_color": "sky",
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_academic_sessions, _ = SystemMenu.objects.get_or_create(
            permission_code="school.academic_sessions.view",
            defaults={
                "title": "Academic Sessions",
                "route": "/school-setup/academic-sessions",
                "icon": "ri-calendar-event-line",
                "applicable_to": MenuAudience.SCHOOL,
                "parent": m_sch_setup,
                "module_group": "School Setup",
                "order_index": 1,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_sch_campuses, _ = SystemMenu.objects.get_or_create(
            permission_code="school.campuses.view",
            defaults={
                "title": "Campuses",
                "route": "/school-setup/campuses",
                "icon": "ri-community-line",
                "applicable_to": MenuAudience.SCHOOL,
                "parent": m_sch_setup,
                "module_group": "Academic Structure",
                "order_index": 2,
                "is_hidden": False,
                "is_active": True,
            }
        )

        # Institute Modules (Controlled by Institute Admin)
        m_inst_dash, _ = SystemMenu.objects.get_or_create(
            permission_code="institute.dashboard.view",
            defaults={
                "title": "Campus Dashboard",
                "route": "/",
                "icon": "dashboard",
                "applicable_to": MenuAudience.INSTITUTE,
                "module_group": "Institute Academics",
                "order_index": 1,
                "badge_text": "HIGHER ED",
                "badge_color": "purple",
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_inst_batches, _ = SystemMenu.objects.get_or_create(
            permission_code="institute.batches.view",
            defaults={
                "title": "Batches & Semesters",
                "route": "/",
                "icon": "building",
                "applicable_to": MenuAudience.INSTITUTE,
                "module_group": "Institute Academics",
                "order_index": 2,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_inst_students, _ = SystemMenu.objects.get_or_create(
            permission_code="institute.students.view",
            defaults={
                "title": "Enrolled Scholars",
                "route": "/",
                "icon": "graduation-cap",
                "applicable_to": MenuAudience.INSTITUTE,
                "module_group": "Institute Academics",
                "order_index": 3,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_inst_professors, _ = SystemMenu.objects.get_or_create(
            permission_code="institute.professors.view",
            defaults={
                "title": "Professors & Labs",
                "route": "/",
                "icon": "briefcase",
                "applicable_to": MenuAudience.INSTITUTE,
                "module_group": "Institute Academics",
                "order_index": 4,
                "is_hidden": False,
                "is_active": True,
            }
        )
        m_inst_roles, _ = SystemMenu.objects.get_or_create(
            permission_code="institute.roles.view",
            defaults={
                "title": "Campus Roles & Permissions",
                "route": "/",
                "icon": "lock",
                "applicable_to": MenuAudience.INSTITUTE,
                "module_group": "Institute Governance",
                "order_index": 5,
                "badge_text": "ADMIN",
                "badge_color": "amber",
                "is_hidden": False,
                "is_active": True,
            }
        )

        self.stdout.write("Linking Menus to Organizations...")
        school_menus = [
            m_admin_dash, m_orgs, m_menus_master, m_sch_dash, m_sch_classes,
            m_sch_students, m_sch_teachers, m_sch_attendance, m_sch_exams,
            m_sch_roles, m_sch_setup, m_sch_academic_sessions, m_sch_campuses,
        ]
        for m in school_menus:
            m.organizations.add(school_org)

        if school_org.menu_group:
            from master.models import MenuGroupMenu
            MenuGroupMenu.objects.get_or_create(menu_group=school_org.menu_group, system_menu=m_sch_setup, defaults={"order_index": 8})
            MenuGroupMenu.objects.get_or_create(menu_group=school_org.menu_group, system_menu=m_sch_academic_sessions, defaults={"order_index": 9})
            MenuGroupMenu.objects.get_or_create(menu_group=school_org.menu_group, system_menu=m_sch_campuses, defaults={"order_index": 10})

        institute_menus = [m_admin_dash, m_orgs, m_menus_master, m_inst_dash, m_inst_batches, m_inst_students, m_inst_professors, m_inst_roles]
        for m in institute_menus:
            m.organizations.add(institute_org)

        company_org = Organization.objects.filter(code="COMP-003").first()
        if company_org:
            for m in [m_admin_dash, m_orgs, m_menus_master]:
                m.organizations.add(company_org)

        self.stdout.write("Seeding Roles for School...")

        role_teacher, _ = Role.objects.get_or_create(
            organization=school_org,
            name="Teacher",
            defaults={"description": "Subject Faculty with Attendance & Grade marking access", "is_system_role": False}
        )
        role_student, _ = Role.objects.get_or_create(
            organization=school_org,
            name="Student",
            defaults={"description": "Enrolled student with view access to exams & attendance", "is_system_role": False}
        )

        self.stdout.write("Assigning Granular Role Permissions (Controlled by School Admin)...")
        # Teacher permissions
        RoleMenuPermission.objects.update_or_create(
            role=role_teacher,
            menu=m_sch_dash,
            defaults={"can_view": True, "can_create": False, "can_edit": False, "can_delete": False, "can_export": False}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_teacher,
            menu=m_sch_classes,
            defaults={"can_view": True, "can_create": False, "can_edit": False, "can_delete": False, "can_export": True}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_teacher,
            menu=m_sch_attendance,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_teacher,
            menu=m_sch_exams,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_teacher,
            menu=m_sch_setup,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_teacher,
            menu=m_sch_academic_sessions,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )

        # Student permissions
        RoleMenuPermission.objects.update_or_create(
            role=role_student,
            menu=m_sch_dash,
            defaults={"can_view": True, "can_create": False, "can_edit": False, "can_delete": False, "can_export": False}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_student,
            menu=m_sch_attendance,
            defaults={"can_view": True, "can_create": False, "can_edit": False, "can_delete": False, "can_export": False}
        )
        self.stdout.write("Seeding Roles for Institute...")
        role_professor, _ = Role.objects.get_or_create(
            organization=institute_org,
            name="Professor",
            defaults={"description": "University Faculty with Course & Grading access", "is_system_role": False}
        )
        role_scholar, _ = Role.objects.get_or_create(
            organization=institute_org,
            name="Scholar Student",
            defaults={"description": "Undergraduate/Postgraduate scholar with portal view access", "is_system_role": False}
        )

        RoleMenuPermission.objects.update_or_create(
            role=role_professor,
            menu=m_inst_dash,
            defaults={"can_view": True, "can_create": False, "can_edit": False, "can_delete": False, "can_export": False}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_professor,
            menu=m_inst_professors,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_professor,
            menu=m_inst_batches,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": False, "can_export": True}
        )

        RoleMenuPermission.objects.update_or_create(
            role=role_scholar,
            menu=m_inst_dash,
            defaults={"can_view": True, "can_create": False, "can_edit": False, "can_delete": False, "can_export": False}
        )
        RoleMenuPermission.objects.update_or_create(
            role=role_scholar,
            menu=m_inst_students,
            defaults={"can_view": True, "can_create": False, "can_edit": False, "can_delete": False, "can_export": False}
        )

        self.stdout.write("Seeding Third Organization (Company / Corporate Academy)...")
        company_org, _ = Organization.objects.get_or_create(
            code="COMP-003",
            defaults={
                "name": "Nexus Enterprise Academy",
                "org_type": OrganizationType.COMPANY,
                "tagline": "Corporate Workforce Upskilling & Leadership Programs",
                "established_year": 2018,
                "affiliation_board": "ISO 9001 / Global Corporate Guild",
                "principal_or_director_name": "Vikram Malhotra",
                "principal_or_director_email": "director@nexusacademy.com",
                "phone": "+91 22 6123 9000",
                "email": "contact@nexusacademy.com",
                "country": india,
                "state": delhi_state,
                "city": delhi_city,
                "currency_code": "INR",
                "timezone": "Asia/Kolkata",
                "is_active": True,
            }
        )
        role_trainer, _ = Role.objects.get_or_create(
            organization=company_org,
            name="Corporate Trainer",
            defaults={"description": "Enterprise Trainer & Evaluation Coach", "is_system_role": False}
        )
        role_trainee, _ = Role.objects.get_or_create(
            organization=company_org,
            name="Trainee Student",
            defaults={"description": "Corporate Trainee enrolled in skill tracks", "is_system_role": False}
        )

        self.stdout.write("Creating / Updating Multi-Tenant Users...")
        # 1. Superuser / Django Admin
        admin_user, _ = User.objects.get_or_create(username="admin", defaults={"email": "admin@schoolerp.io", "first_name": "System", "last_name": "SuperAdmin"})
        admin_user.set_password("admin123")
        admin_user.is_superuser = True
        admin_user.is_staff = True
        admin_user.organization = None
        admin_user.role = None
        admin_user.save()

        # 2. Organization 1 (SCH-001: Delhi Public School)
        sch_admin, _ = User.objects.get_or_create(
            username="school.admin",
            defaults={
                "email": "principal@dpsdelhi.edu",
                "first_name": "Dr. Nitish",
                "last_name": "Sharma",
                "organization": school_org,
                "is_org_admin": True,
                "is_staff": True,
            }
        )
        sch_admin.set_password("admin123")
        sch_admin.organization = school_org
        sch_admin.is_org_admin = True
        sch_admin.save()

        teacher_user, _ = User.objects.get_or_create(
            username="teacher.patel",
            defaults={
                "email": "priya.patel@dpsdelhi.edu",
                "first_name": "Priya",
                "last_name": "Patel",
                "organization": school_org,
                "role": role_teacher,
                "is_org_admin": False,
            }
        )
        teacher_user.set_password("teacher123")
        teacher_user.organization = school_org
        teacher_user.role = role_teacher
        teacher_user.save()

        teacher_khan, _ = User.objects.get_or_create(
            username="teacher.khan",
            defaults={
                "email": "aamir.khan@dpsdelhi.edu",
                "first_name": "Aamir",
                "last_name": "Khan",
                "organization": school_org,
                "role": role_teacher,
                "is_org_admin": False,
            }
        )
        teacher_khan.set_password("teacher123")
        teacher_khan.organization = school_org
        teacher_khan.role = role_teacher
        teacher_khan.save()

        student_user, _ = User.objects.get_or_create(
            username="student.verma",
            defaults={
                "email": "arjun.verma@student.edu",
                "first_name": "Arjun",
                "last_name": "Verma",
                "organization": school_org,
                "role": role_student,
                "is_org_admin": False,
            }
        )
        student_user.set_password("student123")
        student_user.organization = school_org
        student_user.role = role_student
        student_user.save()

        student_gupta, _ = User.objects.get_or_create(
            username="student.gupta",
            defaults={
                "email": "ananya.gupta@student.edu",
                "first_name": "Ananya",
                "last_name": "Gupta",
                "organization": school_org,
                "role": role_student,
                "is_org_admin": False,
            }
        )
        student_gupta.set_password("student123")
        student_gupta.organization = school_org
        student_gupta.role = role_student
        student_gupta.save()

        # 3. Organization 2 (INST-002: Apex Institute of Advanced Technologies)
        inst_admin, _ = User.objects.get_or_create(
            username="institute.admin",
            defaults={
                "email": "director@apexiat.edu",
                "first_name": "Prof. Rajesh",
                "last_name": "Singhania",
                "organization": institute_org,
                "is_org_admin": True,
                "is_staff": True,
            }
        )
        inst_admin.set_password("admin123")
        inst_admin.organization = institute_org
        inst_admin.is_org_admin = True
        inst_admin.save()

        prof_sharma, _ = User.objects.get_or_create(
            username="prof.sharma",
            defaults={
                "email": "vikram.sharma@apexiat.edu",
                "first_name": "Dr. Vikram",
                "last_name": "Sharma",
                "organization": institute_org,
                "role": role_professor,
                "is_org_admin": False,
            }
        )
        prof_sharma.set_password("teacher123")
        prof_sharma.organization = institute_org
        prof_sharma.role = role_professor
        prof_sharma.save()

        prof_roy, _ = User.objects.get_or_create(
            username="prof.roy",
            defaults={
                "email": "sunita.roy@apexiat.edu",
                "first_name": "Dr. Sunita",
                "last_name": "Roy",
                "organization": institute_org,
                "role": role_professor,
                "is_org_admin": False,
            }
        )
        prof_roy.set_password("teacher123")
        prof_roy.organization = institute_org
        prof_roy.role = role_professor
        prof_roy.save()

        student_reddy, _ = User.objects.get_or_create(
            username="student.reddy",
            defaults={
                "email": "kiran.reddy@student.apexiat.edu",
                "first_name": "Kiran",
                "last_name": "Reddy",
                "organization": institute_org,
                "role": role_scholar,
                "is_org_admin": False,
            }
        )
        student_reddy.set_password("student123")
        student_reddy.organization = institute_org
        student_reddy.role = role_scholar
        student_reddy.save()

        student_das, _ = User.objects.get_or_create(
            username="student.das",
            defaults={
                "email": "rohan.das@student.apexiat.edu",
                "first_name": "Rohan",
                "last_name": "Das",
                "organization": institute_org,
                "role": role_scholar,
                "is_org_admin": False,
            }
        )
        student_das.set_password("student123")
        student_das.organization = institute_org
        student_das.role = role_scholar
        student_das.save()

        # 4. Organization 3 (COMP-003: Nexus Enterprise Academy)
        comp_admin, _ = User.objects.get_or_create(
            username="nexus.admin",
            defaults={
                "email": "vikram.m@nexusacademy.com",
                "first_name": "Vikram",
                "last_name": "Malhotra",
                "organization": company_org,
                "is_org_admin": True,
                "is_staff": True,
            }
        )
        comp_admin.set_password("admin123")
        comp_admin.organization = company_org
        comp_admin.is_org_admin = True
        comp_admin.save()

        trainer_singh, _ = User.objects.get_or_create(
            username="trainer.singh",
            defaults={
                "email": "kavita.singh@nexusacademy.com",
                "first_name": "Kavita",
                "last_name": "Singh",
                "organization": company_org,
                "role": role_trainer,
                "is_org_admin": False,
            }
        )
        trainer_singh.set_password("teacher123")
        trainer_singh.organization = company_org
        trainer_singh.role = role_trainer
        trainer_singh.save()

        trainee_joshi, _ = User.objects.get_or_create(
            username="trainee.joshi",
            defaults={
                "email": "aakash.joshi@trainee.nexus.com",
                "first_name": "Aakash",
                "last_name": "Joshi",
                "organization": company_org,
                "role": role_trainee,
                "is_org_admin": False,
            }
        )
        trainee_joshi.set_password("student123")
        trainee_joshi.organization = company_org
        trainee_joshi.role = role_trainee
        trainee_joshi.save()

        self.stdout.write(self.style.SUCCESS("Successfully seeded multi-tenant database with DPS, Apex Institute, and Nexus Academy!"))
