from django.contrib import admin, messages
from django import forms
from django.contrib.admin.widgets import FilteredSelectMultiple
from django.utils.html import format_html
from django.utils.safestring import mark_safe
from unfold.admin import ModelAdmin
from unfold.decorators import display

from .models import (
    Country, State, City, Organization, SystemMenu, MenuAudience, OrganizationType,
    MenuGroup, MenuGroupMenu, FormFieldConfig, Teacher, Student, OrganizationMenuConfig
)


@admin.register(OrganizationMenuConfig)
class OrganizationMenuConfigAdmin(ModelAdmin):
    list_display = ("organization", "menu", "is_enabled", "custom_title", "custom_order", "updated_at")
    list_filter = ("is_enabled", "organization")
    search_fields = ("organization__name", "organization__code", "menu__title", "menu__permission_code", "custom_title")


@admin.register(MenuGroupMenu)
class MenuGroupMenuAdmin(ModelAdmin):
    list_display = ("menu_group", "system_menu", "order_index")
    list_filter = ("menu_group",)
    search_fields = ("menu_group__name", "system_menu__title", "system_menu__permission_code")
    autocomplete_fields = ("system_menu",)
    ordering = ("menu_group__name", "order_index")


@admin.register(Country)

class CountryAdmin(ModelAdmin):
    list_display = (
        "name",
        "code",
        "phone_code",
        "currency_code",
        "states_count",
        "is_active",
        "created_at",
    )
    list_filter = ("is_active",)
    search_fields = ("name", "code", "phone_code", "currency_code")
    ordering = ("name",)

    def states_count(self, obj):
        return obj.states.count()
    states_count.short_description = "States"


@admin.register(State)
class StateAdmin(ModelAdmin):
    list_display = (
        "name",
        "code",
        "country",
        "cities_count",
        "is_active",
        "created_at",
    )
    list_filter = ("country", "is_active")
    search_fields = ("name", "code", "country__name", "country__code")
    autocomplete_fields = ("country",)
    ordering = ("country__name", "name")

    def cities_count(self, obj):
        return obj.cities.count()
    cities_count.short_description = "Cities"


@admin.register(City)
class CityAdmin(ModelAdmin):
    list_display = (
        "name",
        "code",
        "state",
        "get_country",
        "is_active",
        "created_at",
    )
    list_filter = ("state__country", "is_active")
    search_fields = ("name", "code", "state__name", "state__country__name")
    autocomplete_fields = ("state",)
    ordering = ("state__name", "name")

    def get_country(self, obj):
        return obj.state.country.name if obj.state and obj.state.country else "-"
    get_country.short_description = "Country"


class OrganizationAdminForm(forms.ModelForm):
    menus = forms.ModelMultipleChoiceField(
        queryset=SystemMenu.objects.all(),
        required=False,
        widget=FilteredSelectMultiple("System Menus", is_stacked=False),
        help_text="Select specific system menus enabled for this organization. If empty, all menus matching the organization type will be available.",
    )

    class Meta:
        model = Organization
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance.pk:
            self.fields["menus"].initial = self.instance.menus.all()

    def _save_m2m(self):
        super()._save_m2m()
        if "menus" in self.cleaned_data:
            self.instance.menus.set(self.cleaned_data["menus"])

    def save(self, commit=True):
        instance = super().save(commit=commit)
        if not commit:
            old_save_m2m = getattr(self, "save_m2m", None)
            def new_save_m2m():
                if old_save_m2m:
                    old_save_m2m()
                self._save_m2m()
            self.save_m2m = new_save_m2m
        else:
            self._save_m2m()
        return instance


# ─── Menu Group Admin ─────────────────────────────────────────────────────────

class MenuGroupMenuInline(admin.TabularInline):
    model = MenuGroupMenu
    extra = 1
    autocomplete_fields = ("system_menu",)
    fields = ("system_menu", "order_index")
    ordering = ("order_index", "system_menu__order_index")


@admin.register(MenuGroup)
class MenuGroupAdmin(ModelAdmin):
    list_display = ("name", "menu_count", "org_count", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("name", "description")
    ordering = ("name",)
    inlines = [MenuGroupMenuInline]

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("menu_group_menus", "organizations")

    fieldsets = (
        (
            "Menu Group Details",
            {"fields": ("name", "description", "is_active")},
        ),
    )

    def menu_count(self, obj):
        count = obj.menu_group_menus.count()
        return format_html(
            '<span style="font-weight:600;color:#6366f1">{} menus</span>', count
        )
    menu_count.short_description = "Menus"

    def org_count(self, obj):
        count = obj.organizations.count()
        if count == 0:
            return mark_safe('<span style="color:#94a3b8">Not assigned</span>')
        return format_html(
            '<span style="font-weight:600;color:#10b981">{} orgs</span>', count
        )
    org_count.short_description = "Assigned To"


# ─── Organization Admin ────────────────────────────────────────────────────────

@admin.register(Organization)
class OrganizationAdmin(ModelAdmin):
    form = OrganizationAdminForm
    list_display = (
        "name",
        "code",
        "org_type",
        "assigned_menus_count",
        "affiliation_board",
        "city",
        "state",
        "country",
        "is_active",
        "phone",
        "email",
    )
    list_filter = ("org_type", "affiliation_board", "country", "state", "is_active")
    search_fields = (
        "name",
        "code",
        "email",
        "city__name",
        "state__name",
        "country__name",
        "registration_number",
    )
    autocomplete_fields = ("country", "state", "city")
    ordering = ("name",)

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("country", "state", "city", "menu_group")
            .prefetch_related("menus")
        )

    fieldsets = (
        (
            "Basic Information",
            {
                "fields": (
                    ("name", "code"),
                    ("org_type", "established_year"),
                    "tagline",
                ),
            },
        ),
        (
            "Menu Group (Recommended) — Assign Menus via Group",
            {
                "description": "Assign a Menu Group to this organization. All orgs in the same group will automatically see the same menus. This is the preferred method.",
                "fields": ("menu_group",),
            },
        ),
        (
            "Direct Menu Assignment (Legacy) — Override Per-Org Menus",
            {
                "description": "Optionally assign menus directly to this org (overrides group only if no Menu Group assigned).",
                "fields": ("menus",),
                "classes": ("collapse",),
            },
        ),
        (
            "Affiliation & Accreditation",
            {
                "fields": (
                    "affiliation_board",
                    ("registration_number", "affiliation_number"),
                ),
            },
        ),
        (
            "Leadership & Management",
            {
                "fields": (
                    ("principal_or_director_name", "principal_or_director_email"),
                ),
            },
        ),
        (
            "Branding & Web",
            {
                "fields": (
                    "logo",
                    "website",
                ),
            },
        ),
        (
            "Contact Information",
            {
                "fields": (
                    ("email", "phone"),
                    "alternate_phone",
                ),
            },
        ),
        (
            "Campus Location & Address",
            {
                "fields": (
                    "address_line1",
                    "address_line2",
                    ("country", "state", "city"),
                    "postal_code",
                    "address",
                ),
            },
        ),
        (
            "Tax & Legal Details",
            {
                "fields": (
                    ("tax_or_gst_number", "pan_number"),
                ),
            },
        ),
        (
            "Operational & Regional Settings",
            {
                "fields": (
                    ("currency_code", "timezone"),
                    "is_active",
                ),
            },
        ),
    )

    def assigned_menus_count(self, obj):
        if obj.menu_group:
            count = obj.menu_group.menu_group_menus.count()
            return format_html(
                '<span style="font-weight:700;color:#6366f1">Group: {} ({} menus)</span>',
                obj.menu_group.name, count,
            )
        count = obj.menus.count()
        if count == 0:
            return format_html(
                '<span style="color:#94a3b8">Default (All {})</span>',
                obj.get_org_type_display(),
            )
        return format_html(
            '<span style="font-weight:600;color:#f59e0b">{} direct menus</span>',
            count,
        )
    assigned_menus_count.short_description = "Menus / Group"

    actions = ["sync_default_menus_for_org"]

    @admin.action(description="Sync & assign default system menus based on institution type")
    def sync_default_menus_for_org(self, request, queryset):
        count = 0
        for org in queryset:
            matching_menus = SystemMenu.objects.filter(
                applicable_to__in=[MenuAudience.ALL, org.org_type]
            )
            org.menus.set(matching_menus)
            count += 1
        self.message_user(
            request,
            f"Successfully synced default menus for {count} organizations.",
            messages.SUCCESS,
        )


@admin.register(SystemMenu)
class SystemMenuAdmin(ModelAdmin):
    list_display = (
        "title",
        "module_group",
        "route",
        "applicable_to",
        "display_organizations",
        "permission_code",
        "badge_text",
        "parent",
        "order_index",
        "is_hidden",
        "is_active",
    )
    list_filter = ("organizations", "applicable_to", "module_group", "is_hidden", "is_active")
    search_fields = (
        "title",
        "permission_code",
        "route",
        "module_group",
        "organizations__name",
        "organizations__code",
    )
    filter_horizontal = ("organizations",)
    ordering = ("module_group", "order_index", "id")
    list_per_page = 50

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("parent")
            .prefetch_related("organizations")
        )

    fieldsets = (
        (
            "Menu Information",
            {
                "fields": (
                    ("title", "parent"),
                    ("route", "icon"),
                    ("module_group", "order_index"),
                ),
            },
        ),
        (
            "Organization Scope & Access",
            {
                "description": "Choose which organizations can access this menu. If no specific organizations are selected, the menu is available to all institutions matching the 'Applicable to' rule.",
                "fields": (
                    "applicable_to",
                    "organizations",
                ),
            },
        ),
        (
            "Permission & Styling",
            {
                "fields": (
                    "permission_code",
                    ("badge_text", "badge_color"),
                    ("is_hidden", "is_active"),
                ),
            },
        ),
    )

    def display_organizations(self, obj):
        orgs = list(obj.organizations.all())
        if not orgs:
            return format_html(
                '<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">All ({})</span>',
                obj.get_applicable_to_display(),
            )
        badges = [
            f'<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 mr-1 mb-1">{o.name}</span>'
            for o in orgs[:2]
        ]
        if len(orgs) > 2:
            badges.append(
                f'<span class="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">+{len(orgs) - 2} more</span>'
            )
        return mark_safe("".join(badges))
    display_organizations.short_description = "Assigned Organizations"


    actions = [
        "assign_to_all_matching_orgs",
        "assign_to_delhi_public_school",
        "assign_to_apex_institute",
        "assign_to_nexus_academy",
        "clear_organizations",
    ]

    @admin.action(description="Assign selected menus to all matching organizations (by Applicable To)")
    def assign_to_all_matching_orgs(self, request, queryset):
        schools = list(Organization.objects.filter(org_type=OrganizationType.SCHOOL))
        institutes = list(Organization.objects.filter(org_type=OrganizationType.INSTITUTE))
        companies = list(Organization.objects.filter(org_type=OrganizationType.COMPANY))
        all_orgs = list(Organization.objects.all())

        count = 0
        for menu in queryset:
            if menu.applicable_to == MenuAudience.SCHOOL:
                menu.organizations.set(schools)
            elif menu.applicable_to == MenuAudience.INSTITUTE:
                menu.organizations.set(institutes)
            elif menu.applicable_to == MenuAudience.COMPANY:
                menu.organizations.set(companies)
            else:
                menu.organizations.set(all_orgs)
            count += 1
        self.message_user(
            request,
            f"Successfully assigned {count} menus to their respective matching organizations.",
            messages.SUCCESS,
        )

    @admin.action(description="Assign selected menus to Delhi Public School (SCH-001)")
    def assign_to_delhi_public_school(self, request, queryset):
        org = Organization.objects.filter(code="SCH-001").first()
        if not org:
            self.message_user(request, "Delhi Public School not found.", messages.ERROR)
            return
        for menu in queryset:
            menu.organizations.add(org)
        self.message_user(
            request,
            f"Successfully assigned {queryset.count()} menus to Delhi Public School.",
            messages.SUCCESS,
        )

    @admin.action(description="Assign selected menus to Apex Institute (INST-002)")
    def assign_to_apex_institute(self, request, queryset):
        org = Organization.objects.filter(code="INST-002").first()
        if not org:
            self.message_user(request, "Apex Institute not found.", messages.ERROR)
            return
        for menu in queryset:
            menu.organizations.add(org)
        self.message_user(
            request,
            f"Successfully assigned {queryset.count()} menus to Apex Institute.",
            messages.SUCCESS,
        )

    @admin.action(description="Assign selected menus to Nexus Enterprise Academy (COMP-003)")
    def assign_to_nexus_academy(self, request, queryset):
        org = Organization.objects.filter(code="COMP-003").first()
        if not org:
            self.message_user(request, "Nexus Enterprise Academy not found.", messages.ERROR)
            return
        for menu in queryset:
            menu.organizations.add(org)
        self.message_user(
            request,
            f"Successfully assigned {queryset.count()} menus to Nexus Enterprise Academy.",
            messages.SUCCESS,
        )

    @admin.action(description="Clear specific organizations (Revert to global default)")
    def clear_organizations(self, request, queryset):
        for menu in queryset:
            menu.organizations.clear()
        self.message_user(
            request,
            f"Cleared organization assignments for {queryset.count()} menus.",
            messages.SUCCESS,
        )


@admin.register(FormFieldConfig)
class FormFieldConfigAdmin(ModelAdmin):
    list_display = (
        "field_label",
        "field_key",
        "form_type_badge",
        "field_type_badge",
        "is_custom",
        "is_required",
        "is_visible",
        "order_index",
        "organization",
    )
    list_filter = ("form_type", "field_type", "is_custom", "is_required", "is_visible", "organization")
    search_fields = ("field_key", "field_label", "organization__name")
    list_editable = ("is_required", "is_visible", "order_index")
    ordering = ("form_type", "order_index")
    autocomplete_fields = ("organization",)
    fieldsets = (
        (
            "Form Configuration",
            {
                "fields": (
                    ("form_type", "organization"),
                    ("field_label", "field_key"),
                    ("field_type", "is_custom"),
                ),
            },
        ),
        (
            "Validation & Form Rules",
            {
                "fields": (
                    ("is_required", "is_visible"),
                    "order_index",
                ),
            },
        ),
        (
            "Input Labels & Help",
            {
                "fields": (
                    ("placeholder", "help_text"),
                    "options",
                    "default_value",
                ),
            },
        ),
    )

    @display(description="Form Type", label={"TEACHER": "info", "STUDENT": "primary"})
    def form_type_badge(self, obj):
        return obj.form_type

    @display(description="Field Type", label=True)
    def field_type_badge(self, obj):
        return obj.field_type


@admin.register(Teacher)
class TeacherAdmin(ModelAdmin):
    list_display = (
        "employee_id",
        "full_name",
        "email",
        "phone_number",
        "department",
        "designation",
        "status_badge",
        "organization",
        "created_at",
    )
    list_filter = ("status", "department", "organization")
    search_fields = ("employee_id", "first_name", "last_name", "email", "phone_number")
    autocomplete_fields = ("organization",)
    fieldsets = (
        (
            "Identity & Profile",
            {
                "fields": (
                    ("organization", "status"),
                    "employee_id",
                    ("first_name", "last_name"),
                    ("email", "phone_number"),
                ),
            },
        ),
        (
            "Academic Placement & Employment",
            {
                "fields": (
                    ("department", "designation"),
                    "qualification",
                    "date_of_joining",
                ),
            },
        ),
        (
            "Personal & Medical Records",
            {
                "fields": (
                    ("gender", "blood_group"),
                    "date_of_birth",
                    "emergency_contact",
                ),
            },
        ),
        (
            "Residential Address & Custom Attributes",
            {
                "fields": (
                    "address",
                    "custom_fields_json",
                ),
            },
        ),
    )

    @display(description="Status", label={"ACTIVE": "success", "INACTIVE": "danger", "ON_LEAVE": "warning"})
    def status_badge(self, obj):
        return obj.status


@admin.register(Student)
class StudentAdmin(ModelAdmin):
    list_display = (
        "admission_number",
        "full_name",
        "grade_level",
        "section",
        "guardian_name",
        "guardian_phone",
        "status_badge",
        "organization",
        "created_at",
    )
    list_filter = ("status", "grade_level", "organization")
    search_fields = ("admission_number", "first_name", "last_name", "guardian_name", "email")
    autocomplete_fields = ("organization",)
    fieldsets = (
        (
            "Identity & Profile",
            {
                "fields": (
                    ("organization", "status"),
                    ("admission_number", "roll_number"),
                    ("first_name", "last_name"),
                    ("email", "phone_number"),
                ),
            },
        ),
        (
            "Academic Placement",
            {
                "fields": (
                    ("grade_level", "section"),
                    "date_of_admission",
                ),
            },
        ),
        (
            "Guardian Details",
            {
                "fields": (
                    ("guardian_name", "guardian_phone"),
                    "guardian_relation",
                ),
            },
        ),
        (
            "Personal & Medical Records",
            {
                "fields": (
                    ("gender", "blood_group"),
                    "date_of_birth",
                ),
            },
        ),
        (
            "Residential Address & Custom Attributes",
            {
                "fields": (
                    "address",
                    "custom_fields_json",
                ),
            },
        ),
    )

    @display(description="Status", label={"ACTIVE": "success", "INACTIVE": "danger", "GRADUATED": "info", "SUSPENDED": "warning"})
    def status_badge(self, obj):
        return obj.status

