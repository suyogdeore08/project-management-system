"""URL routes for the members app."""

from django.urls import path
from members.views import MemberDetailView, MemberListCreateView

urlpatterns = [
    path("", MemberListCreateView.as_view(), name="member-list-create"),
    path("<str:pk>/", MemberDetailView.as_view(), name="member-detail"),
]
