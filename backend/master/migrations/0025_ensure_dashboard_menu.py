from django.db import migrations


def ensure_dashboard_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    Organization = apps.get_model("master", "Organization")
    MenuGroup = apps.get_model("master", "MenuGroup")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")

    dash = SystemMenu.objects.filter(permission_code="dashboard.view").first()
    if not dash:
        dash = SystemMenu.objects.filter(title="Dashboard", parent__isnull=True).first()
    if not dash:
        dash = SystemMenu.objects.create(
            permission_code="dashboard.view",
            title="Dashboard",
            route="/dashboard",
            icon="ri-dashboard-line",
            applicable_to="ALL",
            module_group="Dashboard",
            order_index=1,
            is_hidden=False,
            is_active=True,
        )
    else:
        dash.permission_code = "dashboard.view"
        dash.title = "Dashboard"
        dash.route = "/dashboard"
        dash.icon = "ri-dashboard-line"
        dash.applicable_to = "ALL"
        dash.module_group = "Dashboard"
        dash.order_index = 1
        dash.is_hidden = False
        dash.is_active = True
        dash.save()

    for org in Organization.objects.all():
        org.menus.add(dash)
    for grp in MenuGroup.objects.filter(is_active=True):
        MenuGroupMenu.objects.get_or_create(
            menu_group=grp, system_menu=dash, defaults={"order_index": 1}
        )
    for role in Role.objects.filter(is_active=True).exclude(name__icontains="Student"):
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=dash,
            defaults={"can_view": True, "can_create": True, "can_edit": True, "can_delete": True, "can_export": True},
        )


class Migration(migrations.Migration):
    dependencies = [
        ("master", "0024_seed_implementation_menu_and_sessions"),
        ("student_portal", "0002_seed_student_portal_menus_and_data"),
    ]
    operations = [
        migrations.RunPython(ensure_dashboard_menu, migrations.RunPython.noop),
    ]
