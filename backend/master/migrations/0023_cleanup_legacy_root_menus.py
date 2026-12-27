from django.db import migrations


def cleanup_legacy_and_sync_system_menus(apps, schema_editor):
    """
    Hides legacy duplicate root SystemMenu entries and guarantees that all
    12 canonical Klassena suites and their sub-menus are cleanly ordered,
    visible, active, and synced across all MenuGroups, Organizations, and Roles.
    """
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroup = apps.get_model("master", "MenuGroup")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    canonical_root_codes = [
        "dashboard.view",
        "gate.desk.view",
        "academics.view",
        "school.administration.view",
        "finance.view",
        "services.view",
        "preschool.view",
        "reports.view",
        "communication.view",
        "school.setup.view",
        "template_designers.view",
        "settings.view",
    ]

    # Hide all non-canonical root menus (legacy / duplicate items from initial seeding)
    SystemMenu.objects.filter(parent__isnull=True).exclude(
        permission_code__in=canonical_root_codes
    ).update(is_hidden=True)

    # Ensure exact 1..12 ordering and visibility for all canonical roots
    for idx, code in enumerate(canonical_root_codes, start=1):
        SystemMenu.objects.filter(permission_code=code).update(
            order_index=idx,
            is_hidden=False,
            is_active=True,
            applicable_to="ALL",
        )

    # Collect all canonical roots and their active submenus
    canonical_menus = list(
        SystemMenu.objects.filter(permission_code__in=canonical_root_codes, is_active=True)
    )
    canonical_ids = {m.id for m in canonical_menus}
    child_menus = list(
        SystemMenu.objects.filter(parent_id__in=canonical_ids, is_active=True)
    )
    for c in child_menus:
        if c.applicable_to != "ALL":
            c.applicable_to = "ALL"
            c.save(update_fields=["applicable_to"])

    all_canonical = canonical_menus + child_menus

    # Sync across all Organizations, MenuGroups, and active Roles
    orgs = list(Organization.objects.all())
    groups = list(MenuGroup.objects.filter(is_active=True))
    roles = list(Role.objects.filter(is_active=True))

    for org in orgs:
        org.menus.add(*all_canonical)

    for grp in groups:
        existing_menu_ids = set(
            MenuGroupMenu.objects.filter(menu_group=grp).values_list("system_menu_id", flat=True)
        )
        to_create = [
            MenuGroupMenu(menu_group=grp, system_menu=m, order_index=m.order_index)
            for m in all_canonical
            if m.id not in existing_menu_ids
        ]
        if to_create:
            MenuGroupMenu.objects.bulk_create(to_create, ignore_conflicts=True)

    for role in roles:
        existing_role_menu_ids = set(
            RoleMenuPermission.objects.filter(role=role).values_list("menu_id", flat=True)
        )
        perms_to_create = [
            RoleMenuPermission(
                role=role,
                menu=m,
                can_view=True,
                can_create=True,
                can_edit=True,
                can_delete=True,
                can_export=True,
            )
            for m in all_canonical
            if m.id not in existing_role_menu_ids
        ]
        if perms_to_create:
            RoleMenuPermission.objects.bulk_create(perms_to_create, ignore_conflicts=True)


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0022_seed_all_system_menus"),
    ]

    operations = [
        migrations.RunPython(cleanup_legacy_and_sync_system_menus, migrations.RunPython.noop),
    ]
