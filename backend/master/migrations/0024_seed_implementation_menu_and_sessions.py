from datetime import date
from django.db import migrations


def seed_implementation_menus_and_sessions(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroup = apps.get_model("master", "MenuGroup")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    FormFieldConfig = apps.get_model("master", "FormFieldConfig")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    AcademicSession = apps.get_model("school_setup", "AcademicSession")

    # 1. Ensure Implementation Center inside School Setup & additional Klassena items
    school_setup = SystemMenu.objects.filter(permission_code="school.setup.view").first()
    finance = SystemMenu.objects.filter(permission_code="finance.view").first()
    settings_menu = SystemMenu.objects.filter(permission_code="settings.view").first()

    extra_children = []
    if school_setup:
        extra_children.append({
            "parent": school_setup,
            "code": "school.setup.implementation.view",
            "title": "Implementation Center",
            "route": "/school-setup",
            "icon": "ri-sparkling-line",
            "module_group": "Implementation",
            "order": 0,
            "badge": None,
        })
    if finance:
        extra_children.extend([
            {
                "parent": finance,
                "code": "finance.accounts.view",
                "title": "Accounts",
                "route": "/finance",
                "icon": "ri-wallet-3-line",
                "module_group": "Finance",
                "order": 3,
                "badge": "Upgrade",
            },
            {
                "parent": finance,
                "code": "finance.settings.view",
                "title": "Settings",
                "route": "/finance/settings",
                "icon": "ri-settings-3-line",
                "module_group": "Finance",
                "order": 4,
                "badge": None,
            },
        ])
    if settings_menu:
        extra_children.append({
            "parent": settings_menu,
            "code": "settings.get_started.view",
            "title": "Get Started",
            "route": "/school-setup",
            "icon": "ri-compass-3-line",
            "module_group": "Settings",
            "order": 0,
            "badge": None,
        })

    created_or_updated = []
    for item in extra_children:
        obj = SystemMenu.objects.filter(permission_code=item["code"]).first()
        if not obj:
            obj = SystemMenu.objects.create(
                permission_code=item["code"],
                title=item["title"],
                route=item["route"],
                icon=item["icon"],
                applicable_to="ALL",
                parent=item["parent"],
                module_group=item["module_group"],
                order_index=item["order"],
                badge_text=item["badge"],
                is_hidden=False,
                is_active=True,
            )
        else:
            obj.title = item["title"]
            obj.route = item["route"]
            obj.icon = item["icon"]
            obj.parent = item["parent"]
            obj.module_group = item["module_group"]
            obj.order_index = item["order"]
            obj.badge_text = item["badge"]
            obj.is_hidden = False
            obj.is_active = True
            obj.save()
        created_or_updated.append(obj)

    orgs = list(Organization.objects.all())
    groups = list(MenuGroup.objects.filter(is_active=True))
    roles = list(Role.objects.filter(is_active=True))

    if created_or_updated:
        for org in orgs:
            org.menus.add(*created_or_updated)
        for grp in groups:
            for m in created_or_updated:
                MenuGroupMenu.objects.get_or_create(
                    menu_group=grp, system_menu=m, defaults={"order_index": m.order_index}
                )
        for role in roles:
            for m in created_or_updated:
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

    # 2. Ensure every organization has at least one active Academic Session (2026-27)
    for org in orgs:
        if not AcademicSession.objects.filter(organization=org).exists():
            AcademicSession.objects.create(
                organization=org,
                name="2026-27",
                code="AY-2026-27",
                start_date=date(2026, 4, 1),
                end_date=date(2027, 3, 31),
                status="ACTIVE",
                is_current=True,
                is_archived=False,
            )

    # 3. Clean up any placeholder typo in FormFieldConfig
    FormFieldConfig.objects.filter(placeholder="Permannent Address").update(placeholder="Permanent Address")


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0023_cleanup_legacy_root_menus"),
        ("school_setup", "0012_leaverequest_staffattendance_studentattendance"),
    ]

    operations = [
        migrations.RunPython(seed_implementation_menus_and_sessions, migrations.RunPython.noop),
    ]
