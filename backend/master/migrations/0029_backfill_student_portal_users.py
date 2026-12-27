from django.contrib.auth.hashers import make_password
from django.db import migrations


def backfill_student_portal_users(apps, schema_editor):
    Student = apps.get_model("master", "Student")
    SystemMenu = apps.get_model("master", "SystemMenu")
    User = apps.get_model("accounts", "User")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    student_menus = list(SystemMenu.objects.filter(permission_code__startswith="student_portal."))

    for st in Student.objects.select_related("organization", "user").filter(user__isnull=True):
        org = st.organization
        role = Role.objects.filter(organization=org, name__icontains="student").first()
        if not role:
            role = Role.objects.create(
                organization=org,
                name="Student",
                description="Student & Scholar Self-Service Portal Role",
                is_system_role=True,
            )
            for m in student_menus:
                RoleMenuPermission.objects.get_or_create(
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

        base_uname = (st.admission_number or f"student.{st.id}").strip().lower().replace(" ", "")
        uname = base_uname
        suffix = 1
        while User.objects.filter(username__iexact=uname).exists():
            uname = f"{base_uname}.{st.id}" if suffix == 1 else f"{base_uname}.{st.id}.{suffix}"
            suffix += 1

        email = (st.email or f"{uname}@{(org.code or 'school').lower()}.student.edu").strip()
        user = User.objects.create(
            username=uname,
            email=email,
            first_name=st.first_name or uname,
            last_name=st.last_name or "",
            phone_number=st.phone_number or "",
            organization=org,
            role=role,
            is_active=True,
            password=make_password("student123"),
        )
        st.user = user
        st.save(update_fields=["user"])


class Migration(migrations.Migration):
    dependencies = [
        ("master", "0028_seed_admit_card_menu"),
    ]

    operations = [
        migrations.RunPython(backfill_student_portal_users, migrations.RunPython.noop),
    ]
