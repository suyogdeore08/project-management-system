"""URL routes for dashboard, reports, and activities."""

from django.urls import path
from dashboard.views import ActivityListView, DashboardView, ReportsView

urlpatterns = [
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("reports/", ReportsView.as_view(), name="reports"),
    path("activities/", ActivityListView.as_view(), name="activities"),
]
