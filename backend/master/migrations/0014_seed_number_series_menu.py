from django.db import migrations


DEFAULT_NUMBER_SERIES_CONFIG = [
    {
        "name": "Transport",
        "code": "transport.pass",
        "prefix": "TRN",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 1,
    },
    {
        "name": "Library",
        "code": "library.book",
        "prefix": "LIB-",
        "padding_digits": 6,
        "reset_rule": "NEVER",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 2,
    },
    {
        "name": "Certificate",
        "code": "academic.certificate",
        "prefix": "CERT",
        "padding_digits": 5,
        "reset_rule": "EVERY_YEAR",
        "include_campus": True,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 3,
    },
    {
        "name": "Invoice",
        "code": "fee.invoice",
        "prefix": "INV",
        "padding_digits": 6,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": True,
        "include_financial_year": False,
        "display_order": 4,
    },
    {
        "name": "Fee Refund",
        "code": "fee.refund",
        "prefix": "RFD",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 5,
    },
    {
        "name": "Fee Advance",
        "code": "fee.advance",
        "prefix": "ADV",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 6,
    },
    {
        "name": "Fee Adjustment",
        "code": "fees.adjustment",
        "prefix": "ADJ",
        "padding_digits": 6,
        "reset_rule": "NEVER",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": True,
        "display_order": 7,
    },
    {
        "name": "Receipt",
        "code": "fee.receipt",
        "prefix": "REC",
        "padding_digits": 6,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": True,
        "include_financial_year": False,
        "display_order": 8,
    },
    {
        "name": "Employee",
        "code": "hr.employee",
        "prefix": "EMP",
        "padding_digits": 4,
        "reset_rule": "NEVER",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 9,
    },
    {
        "name": "Roll Number",
        "code": "student.roll_number",
        "prefix": "RN",
        "padding_digits": 4,
        "reset_rule": "EVERY_SESSION",
        "include_campus": False,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 10,
    },
    {
        "name": "Student",
        "code": "student.registration",
        "prefix": "REG",
        "padding_digits": 5,
        "reset_rule": "NEVER",
        "include_campus": True,
        "include_session": False,
        "include_financial_year": False,
        "display_order": 11,
    },
    {
        "name": "Admission",
        "code": "student.admission",
        "prefix": "ADM",
        "padding_digits": 5,
        "reset_rule": "EVERY_SESSION",
        "include_campus": True,
        "include_session": True,
        "include_financial_year": False,
        "display_order": 12,
    },
]


def seed_number_series_menu_and_defaults(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    NumberSeries = apps.get_model("school_setup", "NumberSeries")

    # 1. School Setup Parent Menu
    school_setup = SystemMenu.objects.filter(permission_code="school.setup.view").first()
    if not school_setup:
        school_setup = SystemMenu.objects.create(
            permission_code="school.setup.view",
            title="School Setup",
            route="/school-setup",
            icon="ri-store-2-line",
            applicable_to="SCHOOL",
            module_group="School Setup",
            order_index=8,
            badge_text="CONFIG",
            badge_color="sky",
            is_hidden=False,
            is_active=True,
        )

    # 2. Number Series Child Menu
    number_series_menu = SystemMenu.objects.filter(permission_code="school.number_series.view").first()
    if number_series_menu:
        number_series_menu.title = "Number Series"
        number_series_menu.route = "/school-setup/number-series"
        number_series_menu.icon = "ri-hashtag"
        number_series_menu.applicable_to = "SCHOOL"
        number_series_menu.parent = school_setup
        number_series_menu.module_group = "Academic Structure"
        number_series_menu.order_index = 6
        number_series_menu.is_hidden = False
        number_series_menu.is_active = True
        number_series_menu.save()
    else:
        number_series_menu = SystemMenu.objects.create(
            permission_code="school.number_series.view",
            title="Number Series",
            route="/school-setup/number-series",
            icon="ri-hashtag",
            applicable_to="SCHOOL",
            parent=school_setup,
            module_group="Academic Structure",
            order_index=6,
            is_hidden=False,
            is_active=True,
        )

    # 3. Associate with Organizations & MenuGroups
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    for org in target_orgs:
        school_setup.organizations.add(org)
        number_series_menu.organizations.add(org)
        if org.menu_group:
            MenuGroupMenu.objects.get_or_create(
                menu_group=org.menu_group,
                system_menu=number_series_menu,
                defaults={"order_index": 12}
            )

    # 4. Grant Role Menu Permissions
    roles = Role.objects.filter(is_active=True)
    for role in roles:
        RoleMenuPermission.objects.get_or_create(
            role=role,
            menu=number_series_menu,
            defaults={
                "can_view": True,
                "can_create": True,
                "can_edit": True,
                "can_delete": True,
                "can_export": True,
            }
        )

    # 5. Seed default 12 series per organization
    for org in Organization.objects.all():
        for item in DEFAULT_NUMBER_SERIES_CONFIG:
            NumberSeries.objects.get_or_create(
                organization=org,
                code=item["code"],
                defaults={
                    "name": item["name"],
                    "prefix": item["prefix"],
                    "padding_digits": item["padding_digits"],
                    "reset_rule": item["reset_rule"],
                    "include_campus": item["include_campus"],
                    "include_session": item["include_session"],
                    "include_financial_year": item["include_financial_year"],
                    "display_order": item["display_order"],
                }
            )


def rollback_number_series_menu(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    SystemMenu.objects.filter(permission_code="school.number_series.view").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0013_seed_classes_menu"),
        ("school_setup", "0005_numberseries"),
    ]

    operations = [
        migrations.RunPython(seed_number_series_menu_and_defaults, rollback_number_series_menu),
    ]
