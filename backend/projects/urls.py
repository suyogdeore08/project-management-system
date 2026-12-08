"""URL routes for the projects app."""

from django.urls import path
from projects.views import ProjectDetailView, ProjectListCreateView

urlpatterns = [
    path("", ProjectListCreateView.as_view(), name="project-list-create"),
    path("<str:pk>/", ProjectDetailView.as_view(), name="project-detail"),
]
