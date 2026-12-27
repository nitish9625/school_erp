from django.db import migrations


def seed_admit_card_menu(apps, schema_editor):
    Organization = apps.get_model("master", "Organization")
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    parent_menu = SystemMenu.objects.filter(permission_code="template_designers.view").first()
    if not parent_menu:
        return

    admit_menu = SystemMenu.objects.filter(permission_code="designers.admit_cards.view").first()
    if not admit_menu:
        admit_menu = SystemMenu.objects.create(
            permission_code="designers.admit_cards.view",
            title="Admit Cards",
            route="/template-designers/admit-cards",
            icon="ri-article-line",
            applicable_to="ALL",
            parent=parent_menu,
            module_group=parent_menu.module_group or "Template Designers",
            order_index=2,
            is_hidden=False,
            is_active=True,
        )
    else:
        admit_menu.title = "Admit Cards"
        admit_menu.route = "/template-designers/admit-cards"
        admit_menu.icon = "ri-article-line"
        admit_menu.parent = parent_menu
        admit_menu.module_group = parent_menu.module_group or "Template Designers"
        admit_menu.is_hidden = False
        admit_menu.is_active = True
        admit_menu.save()

    for org in Organization.objects.all():
        admit_menu.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=admit_menu,
                defaults={"order_index": admit_menu.order_index},
            )

    for perm in RoleMenuPermission.objects.filter(menu=parent_menu, can_view=True).select_related("role"):
        RoleMenuPermission.objects.get_or_create(
            role=perm.role,
            menu=admit_menu,
            defaults={
                "can_view": True,
                "can_create": perm.can_create,
                "can_edit": perm.can_edit,
                "can_delete": perm.can_delete,
                "can_export": perm.can_export,
            },
        )


class Migration(migrations.Migration):
    dependencies = [
        ("master", "0027_seed_company_wise_portal_menus"),
    ]

    operations = [
        migrations.RunPython(seed_admit_card_menu, migrations.RunPython.noop),
    ]
