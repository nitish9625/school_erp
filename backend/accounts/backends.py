from django.contrib.auth import get_user_model
from django.contrib.auth.backends import ModelBackend
from django.db.models import Q


class EmailOrUsernameModelBackend(ModelBackend):
    """
    Allows users to log in using either their username OR their email address.
    Optionally scopes by organization_code if specified.
    """

    def authenticate(self, request, username=None, password=None, organization_code=None, **kwargs):
        UserModel = get_user_model()
        if username is None:
            username = kwargs.get(UserModel.USERNAME_FIELD)

        if not username or not password:
            return None

        org_code = organization_code or kwargs.get("organization_code")

        qs = UserModel.objects.filter(
            Q(username__iexact=username)
            | Q(email__iexact=username)
            | Q(student_profile__admission_number__iexact=username)
            | Q(teacher_profile__employee_id__iexact=username)
        ).distinct()
        if org_code:
            qs_org = qs.filter(organization__code__iexact=org_code.strip())
            if qs_org.exists():
                qs = qs_org

        user = qs.order_by("-is_staff", "-is_superuser").first()

        if user and user.check_password(password) and self.user_can_authenticate(user):
            return user
        return None
