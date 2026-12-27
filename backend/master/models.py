from django.db import models


class OrganizationType(models.TextChoices):
    SCHOOL = "SCHOOL", "School"
    INSTITUTE = "INSTITUTE", "Institute"
    COMPANY = "COMPANY", "Company"


class MenuAudience(models.TextChoices):
    ALL = "ALL", "All Organizations"
    SCHOOL = "SCHOOL", "School Only"
    INSTITUTE = "INSTITUTE", "Institute Only"
    COMPANY = "COMPANY", "Company Only"


class Country(models.Model):
    """Master record for Countries."""
    name = models.CharField(max_length=100, unique=True, help_text="Country name (e.g. India, United States)")
    code = models.CharField(max_length=10, unique=True, help_text="ISO Country code (e.g. IN, US)")
    phone_code = models.CharField(max_length=10, blank=True, null=True, help_text="Calling code (e.g. +91)")
    currency_code = models.CharField(max_length=10, blank=True, null=True, help_text="Default currency code (e.g. INR)")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Country"
        verbose_name_plural = "Countries"

    def __str__(self):
        return f"{self.name} ({self.code})"


class State(models.Model):
    """Master record for States / Provinces within a Country."""
    country = models.ForeignKey(
        Country,
        on_delete=models.CASCADE,
        related_name="states",
        help_text="Country to which this state belongs",
    )
    name = models.CharField(max_length=100, help_text="State / Province / UT name (e.g. Maharashtra, Karnataka)")
    code = models.CharField(max_length=20, blank=True, null=True, help_text="State code (e.g. MH, KA, DL)")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("country", "name")]
        verbose_name = "State"
        verbose_name_plural = "States"

    def __str__(self):
        return f"{self.name} ({self.country.code})"


class City(models.Model):
    """Master record for Cities within a State."""
    state = models.ForeignKey(
        State,
        on_delete=models.CASCADE,
        related_name="cities",
        help_text="State to which this city belongs",
    )
    name = models.CharField(max_length=100, help_text="City name (e.g. Mumbai, Bengaluru, Pune)")
    code = models.CharField(max_length=20, blank=True, null=True, help_text="City code / short identifier")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("state", "name")]
        verbose_name = "City"
        verbose_name_plural = "Cities"

    def __str__(self):
        return f"{self.name}, {self.state.name}"


class MenuGroup(models.Model):
    """
    A named bundle of SystemMenus that can be assigned to one or many Organizations.
    This is the core concept: create one group (e.g. "School Basic"), add menus to it,
    then attach the group to any number of organizations — they all get the same menu set.
    """
    name = models.CharField(
        max_length=100,
        unique=True,
        help_text="e.g. 'School Basic', 'Institute Premium', 'Trial Plan'",
    )
    description = models.TextField(
        blank=True,
        null=True,
        help_text="Optional description of what modules this group includes",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Menu Group"
        verbose_name_plural = "Menu Groups"

    def __str__(self):
        menu_count = self.menu_group_menus.count() if self.pk else 0
        org_count = self.organizations.count() if self.pk else 0
        return f"{self.name} ({menu_count} menus, {org_count} orgs)"


class MenuGroupMenu(models.Model):
    """Through table: which menus belong to a MenuGroup."""
    menu_group = models.ForeignKey(
        MenuGroup,
        on_delete=models.CASCADE,
        related_name="menu_group_menus",
    )
    system_menu = models.ForeignKey(
        "SystemMenu",
        on_delete=models.CASCADE,
        related_name="in_menu_groups",
    )
    order_index = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ("menu_group", "system_menu")
        ordering = ["order_index", "system_menu__order_index"]

    def __str__(self):
        return f"{self.menu_group.name} → {self.system_menu.title}"


class Organization(models.Model):
    """
    Comprehensive Organization model for Schools and Institutes.
    Contains institutional identification, affiliation, branding, contact, leadership, and tax details.
    """
    # 1. Basic Identification
    name = models.CharField(max_length=200, help_text="Official institution name")
    code = models.CharField(
        max_length=50,
        unique=True,
        help_text="Unique institution code (e.g. SCH-001 or INST-001)",
    )
    org_type = models.CharField(
        max_length=20,
        choices=OrganizationType.choices,
        default=OrganizationType.SCHOOL,
        help_text="Type of institution: School (K-12) or Institute (Higher Ed / Coaching / College)",
    )
    tagline = models.CharField(max_length=255, blank=True, null=True, help_text="Motto or tagline")
    established_year = models.PositiveIntegerField(blank=True, null=True, help_text="Year established (e.g. 2005)")

    # 2. Menu Group — controls which menus this org sees
    menu_group = models.ForeignKey(
        MenuGroup,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="organizations",
        help_text="Assign a Menu Group to control which menus/features this organization can access. If blank, all menus matching the org type are shown.",
    )

    # 3. Affiliation & Accreditation
    affiliation_board = models.CharField(
        max_length=150,
        blank=True,
        null=True,
        help_text="Board or University (e.g. CBSE, ICSE, Cambridge, UGC, AICTE, State Board)",
    )
    registration_number = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Govt / Society / Trust registration number",
    )
    affiliation_number = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Board affiliation / accreditation code",
    )

    # 3. Leadership
    principal_or_director_name = models.CharField(
        max_length=150,
        blank=True,
        null=True,
        help_text="Name of the Principal / Director / Dean",
    )
    principal_or_director_email = models.EmailField(blank=True, null=True, help_text="Direct email of the head")

    # 4. Branding & Media
    logo = models.CharField(max_length=500, blank=True, null=True, help_text="Logo image URL or file path")
    website = models.URLField(blank=True, null=True, help_text="Official website URL")

    # 5. Contact Details
    phone = models.CharField(max_length=25, blank=True, null=True, help_text="Primary phone number")
    alternate_phone = models.CharField(max_length=25, blank=True, null=True, help_text="Emergency / alternate phone")
    email = models.EmailField(blank=True, null=True, help_text="Official contact email")

    # 6. Address & Location
    address_line1 = models.CharField(max_length=255, blank=True, null=True, help_text="Street address / Campus location")
    address_line2 = models.CharField(max_length=255, blank=True, null=True, help_text="Area / Landmark")
    country = models.ForeignKey(
        Country,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="organizations",
        help_text="Country",
    )
    state = models.ForeignKey(
        State,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="organizations",
        help_text="State / Province",
    )
    city = models.ForeignKey(
        City,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="organizations",
        help_text="City",
    )
    postal_code = models.CharField(max_length=20, blank=True, null=True, help_text="PIN / ZIP code")
    address = models.TextField(blank=True, null=True, help_text="Full address or campus notes")

    # 7. Taxation & Legal Details
    tax_or_gst_number = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        help_text="GST / Tax Identification Number",
    )
    pan_number = models.CharField(max_length=50, blank=True, null=True, help_text="PAN / Business registration ID")

    # 8. Operational & System Settings
    currency_code = models.CharField(max_length=10, default="INR", help_text="Default currency code (INR, USD, EUR, etc.)")
    timezone = models.CharField(max_length=50, default="Asia/Kolkata", help_text="Institution timezone")
    is_active = models.BooleanField(default=True, help_text="Whether this institution is active in the ERP")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.code}) - {self.get_org_type_display()}"

    def get_accessible_menus(self):
        """
        Returns SystemMenus accessible to this organization. Priority:
        1. MenuGroup assigned -> return menus from that group (active only) + ancestor parents.
        2. Direct per-org M2M menus assigned -> return those + ancestor parents.
        3. Fallback: all active menus matching org_type or ALL.
        Then applies per-company OrganizationMenuConfig (enable/disable) overrides.
        """
        def _expand_tree(seed_ids: set[int]) -> set[int]:
            all_ids = set(seed_ids)
            current_ids = set(seed_ids)
            while current_ids:
                parent_ids = set(
                    SystemMenu.objects.filter(id__in=current_ids, parent__isnull=False)
                    .values_list("parent_id", flat=True)
                ) - all_ids
                if not parent_ids:
                    break
                all_ids.update(parent_ids)
                current_ids = parent_ids

            # Only auto-include children if a selected parent has NO explicit children in seed_ids
            parents_with_explicit_children = set(
                SystemMenu.objects.filter(id__in=seed_ids, parent__isnull=False).values_list("parent_id", flat=True)
            )
            leaf_parents = seed_ids - parents_with_explicit_children
            while leaf_parents:
                child_ids = set(
                    SystemMenu.objects.filter(parent_id__in=leaf_parents, is_active=True)
                    .values_list("id", flat=True)
                ) - all_ids
                if not child_ids:
                    break
                all_ids.update(child_ids)
                leaf_parents = child_ids
            return all_ids

        if self.menu_group_id:
            group_menu_ids = set(
                SystemMenu.objects.filter(
                    in_menu_groups__menu_group_id=self.menu_group_id,
                    is_active=True,
                ).values_list("id", flat=True)
            )
            all_ids = _expand_tree(group_menu_ids)
        elif self.menus.exists():
            direct_ids = set(self.menus.filter(is_active=True).values_list("id", flat=True))
            all_ids = _expand_tree(direct_ids)
        else:
            all_ids = set(
                SystemMenu.objects.filter(
                    is_active=True,
                    applicable_to__in=[MenuAudience.ALL, self.org_type],
                ).values_list("id", flat=True)
            )

        # Apply explicit per-company enable/disable overrides
        configs = list(self.menu_configs.values_list("menu_id", "is_enabled"))
        if configs:
            enabled_ids = {m_id for m_id, en in configs if en}
            disabled_ids = {m_id for m_id, en in configs if not en}
            if enabled_ids:
                all_ids |= enabled_ids
                # Ensure parent containers of explicitly enabled menus are included
                cur = set(enabled_ids)
                while cur:
                    pids = set(
                        SystemMenu.objects.filter(id__in=cur, parent__isnull=False).values_list("parent_id", flat=True)
                    ) - all_ids
                    if not pids:
                        break
                    all_ids.update(pids)
                    cur = pids
            all_ids -= disabled_ids

        return SystemMenu.objects.filter(id__in=all_ids, is_active=True)


class SystemMenu(models.Model):
    """
    Master navigation menus & feature permissions.
    Can be nested (parent/children) for dropdown menus in Angular.
    """
    title = models.CharField(max_length=100)
    route = models.CharField(
        max_length=200,
        blank=True,
        null=True,
        help_text="Angular route path, e.g. /academics/grades or /institute/batches",
    )
    icon = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        help_text="Icon identifier, e.g. 'domain', 'school', 'menu_open'",
    )
    applicable_to = models.CharField(
        max_length=20,
        choices=MenuAudience.choices,
        default=MenuAudience.ALL,
        help_text="Whether this menu belongs to School, Institute, or Both",
    )
    organizations = models.ManyToManyField(
        Organization,
        blank=True,
        related_name="menus",
        help_text="Specific organizations that have access to this menu. If none selected, applies to all organizations of the applicable type (School/Institute/All).",
    )
    permission_code = models.CharField(
        max_length=100,
        unique=True,
        help_text="Unique permission slug, e.g. 'school.attendance.view'",
    )
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="children",
    )
    order_index = models.PositiveIntegerField(default=0)
    module_group = models.CharField(
        max_length=50,
        default="Academics",
        help_text="Grouping for Angular sidebar (e.g. Academics, Finance, Examination, Administration, Transport)",
    )
    badge_text = models.CharField(
        max_length=20,
        blank=True,
        null=True,
        help_text="Optional badge tag (e.g. 'NEW', 'PRO', 'BETA')",
    )
    badge_color = models.CharField(
        max_length=20,
        blank=True,
        null=True,
        help_text="Badge color styling (e.g. 'emerald', 'sky', 'amber', 'rose')",
    )
    is_hidden = models.BooleanField(
        default=False,
        help_text="If True, permission exists for route/action control but is hidden from the sidebar menu",
    )
    is_active = models.BooleanField(default=True)
    role = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        help_text="Optional role restriction (e.g. 'company', 'admin')",
    )

    class Meta:
        ordering = ["module_group", "order_index", "id"]

    def __str__(self):
        parent_name = f"{self.parent.title} > " if self.parent else ""
        return f"{parent_name}{self.title} ({self.get_applicable_to_display()})"

    @property
    def label(self) -> str:
        return self.title

    @property
    def link(self) -> str:
        return self.route or ""

    @property
    def prent_id(self) -> int:
        return self.parent_id or 0

    @property
    def permission(self) -> str:
        return self.permission_code or ""


class FormType(models.TextChoices):
    TEACHER = "TEACHER", "Teacher"
    STUDENT = "STUDENT", "Student"


DEFAULT_TEACHER_FIELDS = [
    {"field_key": "first_name", "field_label": "First Name", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 1, "placeholder": "e.g. Priya"},
    {"field_key": "last_name", "field_label": "Last Name", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 2, "placeholder": "e.g. Patel"},
    {"field_key": "employee_id", "field_label": "Employee ID / Staff Code", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 3, "placeholder": "e.g. TCH-1002"},
    {"field_key": "email", "field_label": "Email Address", "field_type": "email", "is_required": True, "is_visible": True, "order_index": 4, "placeholder": "priya.patel@institution.edu"},
    {"field_key": "phone_number", "field_label": "Phone Number", "field_type": "phone", "is_required": False, "is_visible": True, "order_index": 5, "placeholder": "+91 98765 43210"},
    {"field_key": "department", "field_label": "Department / Specialization", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 6, "placeholder": "e.g. Mathematics & Computing"},
    {"field_key": "designation", "field_label": "Designation", "field_type": "text", "is_required": False, "is_visible": True, "order_index": 7, "placeholder": "e.g. Associate Professor / Senior Lecturer"},
    {"field_key": "qualification", "field_label": "Highest Qualification", "field_type": "text", "is_required": False, "is_visible": True, "order_index": 8, "placeholder": "e.g. Ph.D., M.Tech, B.Ed."},
    {"field_key": "gender", "field_label": "Gender", "field_type": "select", "options": ["Male", "Female", "Other"], "is_required": False, "is_visible": True, "order_index": 9},
    {"field_key": "date_of_joining", "field_label": "Date of Joining", "field_type": "date", "is_required": False, "is_visible": True, "order_index": 10},
    {"field_key": "date_of_birth", "field_label": "Date of Birth", "field_type": "date", "is_required": False, "is_visible": True, "order_index": 11},
    {"field_key": "blood_group", "field_label": "Blood Group", "field_type": "select", "options": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], "is_required": False, "is_visible": True, "order_index": 12},
    {"field_key": "emergency_contact", "field_label": "Emergency Contact Number", "field_type": "phone", "is_required": False, "is_visible": True, "order_index": 13, "placeholder": "+91 98111 22334"},
    {"field_key": "address", "field_label": "Residential Address", "field_type": "textarea", "is_required": False, "is_visible": True, "order_index": 14, "placeholder": "Permanent / Current residential address"},
]

DEFAULT_STUDENT_FIELDS = [
    {"field_key": "first_name", "field_label": "First Name", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 1, "placeholder": "e.g. Aarav"},
    {"field_key": "last_name", "field_label": "Last Name", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 2, "placeholder": "e.g. Verma"},
    {"field_key": "admission_number", "field_label": "Admission Number", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 3, "placeholder": "e.g. ADM-2026-089"},
    {"field_key": "roll_number", "field_label": "Roll / Scholar Number", "field_type": "text", "is_required": False, "is_visible": True, "order_index": 4, "placeholder": "e.g. 21BCE1042"},
    {"field_key": "grade_level", "field_label": "Class / Grade / Batch", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 5, "placeholder": "e.g. Grade 10 / B.Tech CSE Year 2"},
    {"field_key": "section", "field_label": "Section / Division", "field_type": "text", "is_required": False, "is_visible": True, "order_index": 6, "placeholder": "e.g. Section A"},
    {"field_key": "email", "field_label": "Student Email", "field_type": "email", "is_required": False, "is_visible": True, "order_index": 7, "placeholder": "aarav.verma@student.edu"},
    {"field_key": "phone_number", "field_label": "Student Contact Phone", "field_type": "phone", "is_required": False, "is_visible": True, "order_index": 8, "placeholder": "+91 99887 76655"},
    {"field_key": "gender", "field_label": "Gender", "field_type": "select", "options": ["Male", "Female", "Other"], "is_required": False, "is_visible": True, "order_index": 9},
    {"field_key": "date_of_birth", "field_label": "Date of Birth", "field_type": "date", "is_required": False, "is_visible": True, "order_index": 10},
    {"field_key": "date_of_admission", "field_label": "Admission Date", "field_type": "date", "is_required": False, "is_visible": True, "order_index": 11},
    {"field_key": "blood_group", "field_label": "Blood Group", "field_type": "select", "options": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], "is_required": False, "is_visible": True, "order_index": 12},
    {"field_key": "guardian_name", "field_label": "Parent / Guardian Name", "field_type": "text", "is_required": True, "is_visible": True, "order_index": 13, "placeholder": "e.g. Rajesh Verma"},
    {"field_key": "guardian_phone", "field_label": "Guardian Phone Number", "field_type": "phone", "is_required": True, "is_visible": True, "order_index": 14, "placeholder": "+91 98765 01234"},
    {"field_key": "guardian_relation", "field_label": "Relationship", "field_type": "select", "options": ["Father", "Mother", "Guardian", "Other"], "is_required": False, "is_visible": True, "order_index": 15},
    {"field_key": "address", "field_label": "Residential Address", "field_type": "textarea", "is_required": False, "is_visible": True, "order_index": 16, "placeholder": "Full residential address"},
]


class FormFieldConfig(models.Model):
    """
    Dynamic field configuration for forms (Teacher, Student, etc.) per Organization.
    Controls whether standard fields are required or optional, visible or hidden,
    and supports dynamic custom fields added by administrators.
    """
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="form_field_configs",
        null=True,
        blank=True,
        help_text="Tenant organization (null applies as system default template)",
    )
    form_type = models.CharField(
        max_length=50,
        choices=FormType.choices,
        db_index=True,
        help_text="Form type, e.g. TEACHER or STUDENT",
    )
    field_key = models.CharField(
        max_length=100,
        help_text="Field identifier key (e.g. 'first_name', 'phone_number', 'custom_bus_route')",
    )
    field_label = models.CharField(
        max_length=150,
        help_text="Display label shown on form",
    )
    field_type = models.CharField(
        max_length=50,
        default="text",
        help_text="Field type: text, number, email, phone, date, select, textarea, checkbox",
    )
    is_custom = models.BooleanField(
        default=False,
        help_text="False for system standard fields; True for custom fields created by admin",
    )
    is_required = models.BooleanField(
        default=False,
        help_text="Whether this field is mandatory when submitting the form",
    )
    is_visible = models.BooleanField(
        default=True,
        help_text="Whether this field is displayed on the form",
    )
    placeholder = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Input placeholder text",
    )
    help_text = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Helper text displayed under input",
    )
    options = models.JSONField(
        default=list,
        blank=True,
        help_text="Dropdown choices for 'select' type (list of strings)",
    )
    default_value = models.CharField(
        max_length=255,
        blank=True,
        null=True,
    )
    order_index = models.PositiveIntegerField(
        default=0,
        help_text="Display sequence in form",
    )
    is_active = models.BooleanField(
        default=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order_index", "id"]
        unique_together = [("organization", "form_type", "field_key")]
        verbose_name = "Form Field Configuration"
        verbose_name_plural = "Form Field Configurations"

    def __str__(self):
        org = self.organization.name if self.organization else "System Template"
        req = "Required" if self.is_required else "Optional"
        return f"[{self.form_type}] {self.field_label} ({req}) - {org}"


class Teacher(models.Model):
    """
    Teacher & Faculty profile with standard fields and dynamic custom field values.
    """
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="teachers",
    )
    user = models.OneToOneField(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="teacher_profile",
    )
    employee_id = models.CharField(max_length=50, help_text="Unique Employee / Staff ID")
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(blank=True, null=True)
    phone_number = models.CharField(max_length=30, blank=True, null=True)
    designation = models.CharField(max_length=100, blank=True, null=True)
    department = models.CharField(max_length=100, blank=True, null=True)
    qualification = models.CharField(max_length=150, blank=True, null=True)
    gender = models.CharField(max_length=20, blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    date_of_joining = models.DateField(blank=True, null=True)
    blood_group = models.CharField(max_length=10, blank=True, null=True)
    emergency_contact = models.CharField(max_length=30, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, default="ACTIVE")
    custom_fields_data = models.JSONField(
        default=dict,
        blank=True,
        help_text="Dynamic custom field key-values defined in Form Setup",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-id"]
        unique_together = [("organization", "employee_id")]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.employee_id})"

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()


class Student(models.Model):
    """
    Student / Scholar profile with standard fields and dynamic custom field values.
    """
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="students",
    )
    user = models.OneToOneField(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="student_profile",
    )
    admission_number = models.CharField(max_length=50, help_text="Unique Admission Number")
    roll_number = models.CharField(max_length=50, blank=True, null=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(blank=True, null=True)
    phone_number = models.CharField(max_length=30, blank=True, null=True)
    grade_level = models.CharField(max_length=100, blank=True, null=True, help_text="Class / Grade / Batch")
    section = models.CharField(max_length=50, blank=True, null=True)
    gender = models.CharField(max_length=20, blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    date_of_admission = models.DateField(blank=True, null=True)
    blood_group = models.CharField(max_length=10, blank=True, null=True)
    guardian_name = models.CharField(max_length=150, blank=True, null=True)
    guardian_phone = models.CharField(max_length=30, blank=True, null=True)
    guardian_relation = models.CharField(max_length=50, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, default="ACTIVE")
    custom_fields_data = models.JSONField(
        default=dict,
        blank=True,
        help_text="Dynamic custom field key-values defined in Form Setup",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-id"]
        unique_together = [("organization", "admission_number")]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.admission_number})"

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()


class OrganizationMenuConfig(models.Model):
    """
    Per-company/organization dynamic menu toggle & title/order override.
    Lets every School, Institute, or Company enable/disable or customize
    menus (including Student Portal & Teacher Portal menus) independently.
    """
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="menu_configs",
    )
    menu = models.ForeignKey(
        SystemMenu,
        on_delete=models.CASCADE,
        related_name="org_configs",
    )
    is_enabled = models.BooleanField(default=True)
    custom_title = models.CharField(max_length=100, blank=True, default="")
    custom_order = models.PositiveIntegerField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["custom_order", "menu__order_index", "id"]
        unique_together = [("organization", "menu")]
        verbose_name = "Organization Menu Config"
        verbose_name_plural = "Organization Menu Configs"

    def __str__(self):
        state = "ON" if self.is_enabled else "OFF"
        lbl = self.custom_title or self.menu.title
        return f"[{self.organization.code}] {lbl} ({state})"


# Re-export AcademicSession from dedicated school_setup app for backward compatibility
from school_setup.models import AcademicSession

