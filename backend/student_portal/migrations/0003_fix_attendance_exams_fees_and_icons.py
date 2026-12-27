from datetime import date, timedelta
from django.db import migrations


def fix_portal_data_and_icons(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    Organization = apps.get_model("master", "Organization")
    Student = apps.get_model("master", "Student")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    ClassLevel = apps.get_model("school_setup", "ClassLevel")
    Section = apps.get_model("school_setup", "Section")
    StudentAttendance = apps.get_model("school_setup", "StudentAttendance")
    ExamResult = apps.get_model("student_portal", "ExamResult")
    StudentTimetableSlot = apps.get_model("student_portal", "StudentTimetableSlot")

    # 1. Fix missing/legacy icons in SystemMenu
    SystemMenu.objects.filter(permission_code="school.classes.view").update(icon="ri-graduation-cap-line")
    SystemMenu.objects.filter(icon="ri-book-mark-line").update(icon="ri-book-read-line")
    SystemMenu.objects.filter(icon="school").update(icon="ri-graduation-cap-line")

    # 2. Grant can_edit=True on student_portal.fees.view for Student roles so Pay Now works
    fees_menu = SystemMenu.objects.filter(permission_code="student_portal.fees.view").first()
    if fees_menu:
        for srole in Role.objects.filter(name__icontains="Student"):
            RoleMenuPermission.objects.filter(role=srole, menu=fees_menu).update(can_edit=True)

    # 3. Upcoming exams with blank marks must NOT be marked as is_published=True
    ExamResult.objects.filter(marks_obtained__isnull=True).update(is_published=False)

    # 4. Align INST-002 and COMP-003 timetable slots with their cohorts & faculty
    inst = Organization.objects.filter(code="INST-002").first()
    if inst:
        StudentTimetableSlot.objects.filter(organization=inst).update(
            grade_level="B.Tech Sem 5",
            section="CS-A",
        )
        StudentTimetableSlot.objects.filter(organization=inst, is_break=False, period_number__in=[1, 3, 5]).update(
            teacher_name="Dr. Vikram Sharma"
        )
        StudentTimetableSlot.objects.filter(organization=inst, is_break=False, period_number__in=[2, 6]).update(
            teacher_name="Dr. Sunita Roy"
        )
        Student.objects.filter(organization=inst).update(grade_level="B.Tech Sem 5", section="CS-A")

    comp = Organization.objects.filter(code="COMP-003").first()
    if comp:
        StudentTimetableSlot.objects.filter(organization=comp).update(
            grade_level="Enterprise Batch 2026",
            section="A",
        )
        StudentTimetableSlot.objects.filter(organization=comp, is_break=False).update(
            teacher_name="Kavita Singh"
        )
        Student.objects.filter(organization=comp).update(grade_level="Enterprise Batch 2026", section="A")

    # 5. Seed real StudentAttendance records for all active students so /attendance matches /dashboard 100%
    today = date.today()
    for st in Student.objects.select_related("organization").all():
        org = st.organization
        if not org or StudentAttendance.objects.filter(student=st).exists():
            continue

        clean_grade = (st.grade_level or "Grade 10").strip()
        alt_grade = clean_grade.replace("Grade ", "Class ") if clean_grade.startswith("Grade ") else clean_grade.replace("Class ", "Grade ")
        cls = (
            ClassLevel.objects.filter(organization=org, name__iexact=clean_grade).first()
            or ClassLevel.objects.filter(organization=org, name__iexact=alt_grade).first()
            or ClassLevel.objects.filter(organization=org).first()
        )
        if not cls:
            cls = ClassLevel.objects.create(organization=org, name=clean_grade, numeric_order=10)

        clean_sec = (st.section or "A").strip()
        sec = (
            Section.objects.filter(organization=org, class_level=cls, name__iexact=clean_sec).first()
            or Section.objects.filter(organization=org, name__iexact=clean_sec).first()
            or Section.objects.filter(organization=org).first()
        )
        if not sec:
            sec = Section.objects.create(organization=org, class_level=cls, name=clean_sec)

        rows = []
        created_days = 0
        offset = 1
        while created_days < 12 and offset < 30:
            d = today - timedelta(days=offset)
            offset += 1
            if d.weekday() == 6:
                continue
            created_days += 1
            status_val = "PRESENT"
            remarks = "Present in lecture"
            if created_days == 4:
                status_val = "HALF_DAY"
                remarks = "Approved medical checkup half-day"
            elif created_days == 9:
                status_val = "ABSENT"
                remarks = "Informed family leave"
            rows.append(
                StudentAttendance(
                    organization=org,
                    student=st,
                    class_level=cls,
                    section=sec,
                    date=d,
                    status=status_val,
                    remarks=remarks,
                )
            )
        StudentAttendance.objects.bulk_create(rows, ignore_conflicts=True)


class Migration(migrations.Migration):
    dependencies = [
        ("student_portal", "0002_seed_student_portal_menus_and_data"),
        ("school_setup", "0012_leaverequest_staffattendance_studentattendance"),
    ]

    operations = [
        migrations.RunPython(fix_portal_data_and_icons, migrations.RunPython.noop),
    ]
