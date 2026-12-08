"""URL routes for the tasks app."""

from django.urls import path
from tasks.views import TaskDetailView, TaskListCreateView

urlpatterns = [
    path("", TaskListCreateView.as_view(), name="task-list-create"),
    path("<str:pk>/", TaskDetailView.as_view(), name="task-detail"),
]
