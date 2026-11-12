from django.db import migrations


def seed_school_setup_menus(apps, schema_editor):
    SystemMenu = apps.get_model("master", "SystemMenu")
    MenuGroupMenu = apps.get_model("master", "MenuGroupMenu")
    Organization = apps.get_model("master", "Organization")
    Role = apps.get_model("accounts", "Role")
    RoleMenuPermission = apps.get_model("accounts", "RoleMenuPermission")
    CurriculumTemplate = apps.get_model("school_setup", "CurriculumTemplate")
    CurriculumTemplateSubject = apps.get_model("school_setup", "CurriculumTemplateSubject")
    AcademicStream = apps.get_model("school_setup", "AcademicStream")
    Subject = apps.get_model("school_setup", "Subject")

    # Parent School Setup menu
    school_setup = SystemMenu.objects.filter(permission_code="school.setup.view").first()

    menus_def = [
        # Academic Structure Group
        {
            "code": "school.sections.view",
            "title": "Sections",
            "route": "/school-setup/sections",
            "icon": "ri-layout-grid-line",
            "group": "Academic Structure",
            "order": 4,
        },
        {
            "code": "school.streams.view",
            "title": "Streams",
            "route": "/school-setup/streams",
            "icon": "ri-git-branch-line",
            "group": "Academic Structure",
            "order": 5,
        },
        {
            "code": "school.subject_mapping.view",
            "title": "Subject Mapping",
            "route": "/school-setup/subject-mapping",
            "icon": "ri-checkbox-multiple-line",
            "group": "Academic Structure",
            "order": 15,
        },
        {
            "code": "school.curriculum_templates.view",
            "title": "Curriculum Templates",
            "route": "/school-setup/curriculum-templates",
            "icon": "ri-layout-masonry-line",
            "group": "Academic Structure",
            "order": 16,
        },
        {
            "code": "school.promotion_wizard.view",
            "title": "Promotion Wizard",
            "route": "/school-setup/promotion-wizard",
            "icon": "ri-user-shared-line",
            "group": "Academic Structure",
            "order": 17,
        },
        # Masters & Assignments Group
        {
            "code": "school.master_data.view",
            "title": "Master Data",
            "route": "/school-setup/master-data",
            "icon": "ri-database-2-line",
            "group": "Masters & Assignments",
            "order": 21,
        },
        {
            "code": "school.hr_masters.view",
            "title": "HR Masters",
            "route": "/school-setup/hr-masters",
            "icon": "ri-user-settings-line",
            "group": "Masters & Assignments",
            "order": 22,
        },
        {
            "code": "school.academic_assignments.view",
            "title": "Academic Assignments",
            "route": "/school-setup/academic-assignments",
            "icon": "ri-user-star-line",
            "group": "Masters & Assignments",
            "order": 23,
        },
    ]

    all_school_menus = []
    for m in menus_def:
        menu = SystemMenu.objects.filter(permission_code=m["code"]).first()
        if menu:
            menu.title = m["title"]
            menu.route = m["route"]
            menu.icon = m["icon"]
            menu.parent = school_setup
            menu.module_group = m["group"]
            menu.order_index = m["order"]
            menu.is_hidden = False
            menu.is_active = True
            menu.save()
        else:
            menu = SystemMenu.objects.create(
                permission_code=m["code"],
                title=m["title"],
                route=m["route"],
                icon=m["icon"],
                applicable_to="SCHOOL",
                parent=school_setup,
                module_group=m["group"],
                order_index=m["order"],
                is_hidden=False,
                is_active=True,
            )
        all_school_menus.append(menu)

    # Attach to organizations and roles
    target_orgs = Organization.objects.filter(org_type__in=["SCHOOL", "INSTITUTE"])
    roles = Role.objects.filter(is_active=True)

    for org in target_orgs:
        for menu in all_school_menus:
            menu.organizations.add(org)
            if org.menu_group:
                MenuGroupMenu.objects.get_or_create(
                    menu_group=org.menu_group,
                    system_menu=menu,
                    defaults={"order_index": menu.order_index + 10},
                )

        # Seed initial Streams
        streams = [
            ("Science", "SCI", "Physics, Chemistry, Mathematics, Biology streams"),
            ("Commerce", "COMM", "Accountancy, Business Studies, Economics, Mathematics"),
            ("Arts / Humanities", "HUM", "History, Political Science, Geography, Psychology"),
            ("Vocational", "VOC", "Information Technology, Design, Physical Education"),
        ]
        for idx, (s_name, s_code, s_desc) in enumerate(streams, start=1):
            AcademicStream.objects.get_or_create(
                organization=org,
                code=s_code,
                defaults={
                    "name": s_name,
                    "description": s_desc,
                    "display_order": idx,
                    "is_active": True,
                },
            )

        # Seed initial Curriculum Templates matching Screenshot 2 & 3
        templates_to_seed = [
            ("cbse-nursery", "CBSE Nursery", "CBSE", "Nursery", "CBSE kindergarten curriculum based on nursery structure."),
            ("cbse-kg", "CBSE KG", "CBSE", "KG", "CBSE kindergarten curriculum for Kindergarten senior section."),
            ("montessori-nursery", "Montessori Nursery", "Montessori", "Nursery", "Montessori early childhood foundation template."),
            ("montessori-kg", "Montessori KG", "Montessori", "KG", "Montessori kindergarten curriculum."),
            ("state-board-primary", "State Board Primary", "State Board", "Grade 1", "State board primary foundational curriculum."),
            ("icse-primary", "ICSE Primary", "ICSE", "Grade 1", "ICSE primary school curriculum with comprehensive assessment."),
            ("cbse-lkg", "CBSE LKG", "CBSE", "LKG", "CBSE Lower Kindergarten standard curriculum."),
            ("cbse-ukg", "CBSE UKG", "CBSE", "UKG", "CBSE Upper Kindergarten curriculum."),
            ("cbse-grade-1", "CBSE Grade 1", "CBSE", "Grade 1", "CBSE Grade 1 foundational curriculum with English, Math, and EVS."),
            ("international-curriculum", "International Curriculum", "IB", "Any class", "International Baccalaureate PYP foundation curriculum."),
        ]

        for code, name, board, cls_name, desc in templates_to_seed:
            tmpl, created = CurriculumTemplate.objects.get_or_create(
                organization=org,
                code=code,
                defaults={
                    "name": name,
                    "board": board,
                    "class_name": cls_name,
                    "description": desc,
                    "version": "v1.0",
                    "status": "ACTIVE",
                    "is_active": True,
                },
            )
            if created:
                # Add default subjects to template
                CurriculumTemplateSubject.objects.create(
                    template=tmpl,
                    subject_code="ENG",
                    subject_name="English",
                    teacher_rule="Auto on apply",
                    weekly_periods=4,
                    category="Core",
                    include_in_exam=True,
                    assessment_type="Theory",
                    order=1,
                )
                CurriculumTemplateSubject.objects.create(
                    template=tmpl,
                    subject_code="MATH",
                    subject_name="Mathematics",
                    teacher_rule="Auto on apply",
                    weekly_periods=4,
                    category="Core",
                    include_in_exam=True,
                    assessment_type="Theory",
                    order=2,
                )

    # Grant permissions to roles
    for role in roles:
        for menu in all_school_menus:
            RoleMenuPermission.objects.get_or_create(
                role=role,
                menu=menu,
                defaults={
                    "can_view": True,
                    "can_create": True,
                    "can_edit": True,
                    "can_delete": role.is_admin if hasattr(role, "is_admin") else True,
                    "can_export": True,
                },
            )


class Migration(migrations.Migration):

    dependencies = [
        ("master", "0019_seed_rooms_houses_subjects_menus"),
        ("school_setup", "0011_curriculumtemplate_curriculumtemplatesubject_and_more"),
    ]

    operations = [
        migrations.RunPython(seed_school_setup_menus, migrations.RunPython.noop),
    ]

