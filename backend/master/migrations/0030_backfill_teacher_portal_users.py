from django.contrib.auth.hashers import make_password
from django.db import migrations
from django.db.models import Q


def backfill_teacher_portal_users(apps, schema_editor):
    Teacher = apps.get_model("master", "Teacher")
    SystemMenu = apps.get_model("master", "SystemMenu")
    User = apps.get_model("accounts", "User")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    teacher_menus = list(SystemMenu.objects.filter(permission_code__startswith="teacher_portal."))

    for t in Teacher.objects.select_related("organization", "user").filter(user__isnull=True):
        org = t.organization
        role = (
            Role.objects.filter(organization=org)
            .filter(Q(name__icontains="teacher") | Q(name__icontains="trainer") | Q(name__icontains="faculty"))
            .order_by("id")
            .first()
        )
        if not role:
            role = Role.objects.create(
                organization=org,
                name="Teacher",
                description="Faculty & Teacher Self-Service Portal Role",
                is_system_role=True,
            )
            for m in teacher_menus:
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

        base_uname = (t.employee_id or f"teacher.{t.id}").strip().lower().replace(" ", "")
        uname = base_uname
        suffix = 1
        while User.objects.filter(username__iexact=uname).exists():
            uname = f"{base_uname}.{t.id}" if suffix == 1 else f"{base_uname}.{t.id}.{suffix}"
            suffix += 1

        email = (t.email or f"{uname}@{(org.code or 'school').lower()}.faculty.edu").strip()
        user = User.objects.create(
            username=uname,
            email=email,
            first_name=t.first_name or uname,
            last_name=t.last_name or "",
            phone_number=t.phone_number or "",
            organization=org,
            role=role,
            is_active=True,
            password=make_password("teacher123"),
        )
        t.user = user
        t.save(update_fields=["user"])


class Migration(migrations.Migration):
    dependencies = [
        ("master", "0029_backfill_student_portal_users"),
    ]

    operations = [
        migrations.RunPython(backfill_teacher_portal_users, migrations.RunPython.noop),
    ]
