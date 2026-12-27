from django.db import migrations


def seed_company_wise_portal_menus(apps, schema_editor):
    Organization = apps.get_model("master", "Organization")
    SystemMenu = apps.get_model("master", "SystemMenu")
    OrganizationMenuConfig = apps.get_model("master", "OrganizationMenuConfig")

    menu_by_code = {m.permission_code: m for m in SystemMenu.objects.all()}

    # Company/Organization-type tailored configs for Student & Teacher portals
    for org in Organization.objects.all():
        otype = (org.org_type or "SCHOOL").upper()

        if otype == "INSTITUTE":
            configs = [
                # Student Portal customizations for Institute
                ("student_portal.dashboard.view", True, "Scholar Dashboard"),
                ("student_portal.profile.view", True, "Scholar Profile & ID Card"),
                ("student_portal.timetable.view", True, "Lecture Timetable"),
                ("student_portal.bell_schedule.view", False, ""),  # Institutes don't use school bells
                ("student_portal.homework.view", True, "Assignments & Labs"),
                ("student_portal.syllabus.view", True, "Course Curriculum & Books"),
                ("student_portal.documents.view", True, "Hall Ticket & Transcripts"),
                ("student_portal.transport.view", False, ""),  # Disabled for residential campus example
                ("student_portal.hostel.view", True, "Campus Hostel & Mess"),
                # Teacher Portal customizations for Institute
                ("teacher_portal.dashboard.view", True, "Faculty Dashboard"),
                ("teacher_portal.my_classes.view", True, "Batches & Scholar Roster"),
                ("teacher_portal.timetable.view", True, "Lecture Schedule"),
                ("teacher_portal.homework.view", True, "Lab & Assignment Grading"),
                ("teacher_portal.my_leave.view", True, "Apply Faculty Leave"),
            ]
        elif otype == "COMPANY":
            configs = [
                # Corporate L&D Academy customizations
                ("student_portal.dashboard.view", True, "Trainee Dashboard"),
                ("student_portal.profile.view", True, "Trainee Profile & Badge"),
                ("student_portal.timetable.view", True, "Cohort Session Schedule"),
                ("student_portal.bell_schedule.view", False, ""),
                ("student_portal.homework.view", True, "Lab Tasks & Projects"),
                ("student_portal.syllabus.view", True, "Training Modules"),
                ("student_portal.exams.view", True, "Certification Schedule"),
                ("student_portal.report_card.view", True, "Assessment Scores"),
                ("student_portal.documents.view", True, "Completion Certificates"),
                ("student_portal.services_group.view", True, "Library & Resources"),
                ("student_portal.transport.view", False, ""),
                ("student_portal.hostel.view", False, ""),
                ("teacher_portal.dashboard.view", True, "Trainer Dashboard"),
                ("teacher_portal.my_classes.view", True, "Cohorts & Trainees"),
                ("teacher_portal.timetable.view", True, "Training Schedule"),
                ("teacher_portal.homework.view", True, "Project Evaluation"),
                ("teacher_portal.my_payroll.view", True, "Trainer Payroll & Slips"),
            ]
        else:
            # Standard K-12 Day School (SCH-001)
            configs = [
                ("student_portal.dashboard.view", True, "Student Dashboard"),
                ("student_portal.hostel.view", False, ""),  # Day school example (hostel hidden by default)
                ("student_portal.bell_schedule.view", True, "Bell Schedule"),
                ("student_portal.transport.view", True, "School Bus Route"),
                ("teacher_portal.dashboard.view", True, "Teacher Dashboard"),
            ]

        for code, enabled, custom_title in configs:
            m = menu_by_code.get(code)
            if m:
                OrganizationMenuConfig.objects.update_or_create(
                    organization=org,
                    menu=m,
                    defaults={"is_enabled": enabled, "custom_title": custom_title},
                )


def reverse_seed(apps, schema_editor):
    OrganizationMenuConfig = apps.get_model("master", "OrganizationMenuConfig")
    OrganizationMenuConfig.objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [
        ("master", "0026_organizationmenuconfig"),
        ("teacher_portal", "0003_seed_complete_school_institute_data"),
    ]

    operations = [
        migrations.RunPython(seed_company_wise_portal_menus, reverse_code=reverse_seed),
    ]
