from django.contrib import admin
from django.urls import path, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.decorators.csrf import csrf_exempt
from strawberry.django.views import GraphQLView
from school_erp.schema import schema
from school_erp.views import serve_angular_spa

from django.views.generic.base import RedirectView

urlpatterns = [
    # Admin URLs (both with and without trailing slash redirect cleanly to admin site)
    path('admin', RedirectView.as_view(url='/admin/', permanent=False)),
    path('admin/', admin.site.urls),
    path('graphql/', csrf_exempt(GraphQLView.as_view(schema=schema)), name='graphql'),
    path('graphql', csrf_exempt(GraphQLView.as_view(schema=schema)), name='graphql_noslash'),
]

# Serve Django static files (admin assets, etc.)
urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# Single Page Application (Angular) catch-all route:
# Serves the frontend bundle from `backend/frontend/` at the root `/`
# and falls back to index.html for client-side Angular routes.
urlpatterns += [
    re_path(r'^(?P<path>.*)$', serve_angular_spa, name='angular_spa'),
]

