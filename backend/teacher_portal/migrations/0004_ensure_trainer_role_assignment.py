from django.db import migrations


def ensure_trainer_role(apps, schema_editor):
    Organization = apps.get_model("master", "Organization")
    SystemMenu = apps.get_model("master", "SystemMenu")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    User = apps.get_model("accounts", "User")

    comp = Organization.objects.filter(code="COMP-003").first()
    trainer = User.objects.filter(username="trainer.singh").first()
    if trainer and comp:
        role = Role.objects.filter(organization=comp, name__icontains="Trainer").first()
        if not role:
            role, _ = Role.objects.get_or_create(
                organization=comp,
                name="Corporate Trainer",
                defaults={
                    "description": "Corporate L&D Trainer with Cohort & Evaluation access",
                    "is_system_role": True,
                    "is_active": True,
                },
            )
        if not trainer.role_id:
            trainer.role = role
            trainer.save(update_fields=["role"])
        tp_menus = list(SystemMenu.objects.filter(permission_code__startswith="teacher_portal.", is_active=True))
        for m in tp_menus:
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


class Migration(migrations.Migration):
    dependencies = [
        ("teacher_portal", "0003_seed_complete_school_institute_data"),
        ("master", "0027_seed_company_wise_portal_menus"),
    ]

    operations = [
        migrations.RunPython(ensure_trainer_role, migrations.RunPython.noop),
    ]
