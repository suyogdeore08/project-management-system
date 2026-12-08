"""Root URL configuration for the Project Management System API."""

from django.urls import include, path
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def api_root(request):
    """Return a clean summary of available REST API endpoints."""
    return Response(
        {
            "name": "Project Management System API",
            "version": "1.0.0",
            "database": "MongoDB (django-mongodb-backend + PyMongo)",
            "endpoints": {
                "projects": "/api/projects/",
                "tasks": "/api/tasks/",
                "members": "/api/members/",
                "dashboard": "/api/dashboard/",
                "reports": "/api/reports/",
                "activities": "/api/activities/",
            },
        }
    )


urlpatterns = [
    path("", api_root, name="root"),
    path("api/", api_root, name="api-root"),
    path("api/projects/", include("projects.urls")),
    path("api/tasks/", include("tasks.urls")),
    path("api/members/", include("members.urls")),
    path("api/", include("dashboard.urls")),
]
