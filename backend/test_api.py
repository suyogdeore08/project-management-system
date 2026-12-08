"""
Automated integration tests for the Project Management System REST APIs.

Tests CRUD, validation, unique email enforcement, automatic project progress
calculation, search/filtering, dashboard, reports, and activity logging
directly against MongoDB via Django REST Framework's APIClient.

Usage:
    python test_api.py
"""

import os
import sys
from datetime import date, timedelta

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from rest_framework.test import APIClient  # noqa: E402
from dashboard.models import Activity  # noqa: E402
from members.models import TeamMember  # noqa: E402
from projects.models import Project  # noqa: E402
from tasks.models import Task  # noqa: E402
from seed_data import seed  # noqa: E402


def run_tests():
    client = APIClient(HTTP_HOST="localhost")

    # Clean slate for deterministic API test run
    Task.objects.all().delete()
    Project.objects.all().delete()
    TeamMember.objects.all().delete()
    Activity.objects.all().delete()

    print("1. Testing Project CRUD, search, and status filter...")
    today = date.today()
    bad_proj = client.post(
        "/api/projects/",
        {
            "name": "Invalid Dates Project",
            "start_date": str(today + timedelta(days=5)),
            "due_date": str(today),
            "status": "Planning",
        },
        format="json",
    )
    assert bad_proj.status_code == 400, f"Expected 400, got {bad_proj.status_code}"

    res_p1 = client.post(
        "/api/projects/",
        {
            "name": "Alpha Portal",
            "description": "Main client portal",
            "start_date": str(today - timedelta(days=2)),
            "due_date": str(today + timedelta(days=10)),
            "status": "In Progress",
        },
        format="json",
    )
    assert res_p1.status_code == 201, res_p1.data
    p1_id = res_p1.data["id"]
    assert res_p1.data["progress"] == 0

    res_p2 = client.post(
        "/api/projects/",
        {
            "name": "Beta Mobile",
            "description": "Mobile companion",
            "start_date": str(today),
            "due_date": str(today + timedelta(days=20)),
            "status": "Planning",
        },
        format="json",
    )
    assert res_p2.status_code == 201
    p2_id = res_p2.data["id"]

    # Search & filter projects
    search_res = client.get("/api/projects/?search=Alpha")
    assert search_res.status_code == 200 and len(search_res.data) == 1
    filter_res = client.get("/api/projects/?status=Planning")
    assert filter_res.status_code == 200 and len(filter_res.data) == 1

    # Update project
    upd_proj = client.patch(
        f"/api/projects/{p1_id}/", {"status": "In Progress", "name": "Alpha Web Portal"}, format="json"
    )
    assert upd_proj.status_code == 200 and upd_proj.data["name"] == "Alpha Web Portal"

    print("2. Testing Team Member CRUD & unique email validation...")
    res_m1 = client.post(
        "/api/members/",
        {"name": "Mohit Patil", "role": "Developer", "email": "Mohit@Example.com"},
        format="json",
    )
    assert res_m1.status_code == 201, res_m1.data
    m1_id = res_m1.data["id"]
    assert res_m1.data["email"] == "mohit@example.com"

    # Duplicate email (case-insensitive) must fail with 400
    dup_m = client.post(
        "/api/members/",
        {"name": "Duplicate User", "role": "Tester", "email": "mohit@example.com"},
        format="json",
    )
    assert dup_m.status_code == 400, f"Expected 400 for duplicate email, got {dup_m.status_code}"

    # Invalid email format must fail
    bad_email = client.post(
        "/api/members/",
        {"name": "Bad Email", "role": "Tester", "email": "not-an-email"},
        format="json",
    )
    assert bad_email.status_code == 400

    print("3. Testing Task CRUD & Automatic Project Progress Calculation...")
    # Invalid project_id must fail
    bad_task = client.post(
        "/api/tasks/",
        {
            "title": "Orphan Task",
            "project_id": "000000000000000000000000",
            "priority": "High",
            "status": "To Do",
            "due_date": str(today + timedelta(days=3)),
        },
        format="json",
    )
    assert bad_task.status_code == 400

    # Create 2 tasks under Alpha Web Portal: 1 To Do (overdue), 1 Completed => 50%
    t1 = client.post(
        "/api/tasks/",
        {
            "title": "Build API",
            "description": "REST endpoints",
            "project_id": p1_id,
            "assigned_member_id": m1_id,
            "priority": "High",
            "status": "To Do",
            "due_date": str(today - timedelta(days=1)),
        },
        format="json",
    )
    assert t1.status_code == 201, t1.data
    assert t1.data["is_overdue"] is True
    t1_id = t1.data["id"]

    t2 = client.post(
        "/api/tasks/",
        {
            "title": "Setup DB",
            "project_id": p1_id,
            "priority": "Medium",
            "status": "Completed",
            "due_date": str(today + timedelta(days=2)),
        },
        format="json",
    )
    assert t2.status_code == 201, t2.data
    t2_id = t2.data["id"]

    p1_detail = client.get(f"/api/projects/{p1_id}/")
    assert p1_detail.status_code == 200
    assert p1_detail.data["progress"] == 50, f"Expected 50%, got {p1_detail.data['progress']}"
    assert len(p1_detail.data["tasks"]) == 2

    # Mark t1 as Completed => progress must become 100%
    patch_t1 = client.patch(f"/api/tasks/{t1_id}/", {"status": "Completed"}, format="json")
    assert patch_t1.status_code == 200
    assert patch_t1.data["is_overdue"] is False

    p1_detail_100 = client.get(f"/api/projects/{p1_id}/")
    assert p1_detail_100.data["progress"] == 100, f"Expected 100%, got {p1_detail_100.data['progress']}"

    # Delete t2, then delete t1 => progress returns to 0%
    assert client.delete(f"/api/tasks/{t2_id}/").status_code == 200
    assert client.delete(f"/api/tasks/{t1_id}/").status_code == 200
    p1_detail_0 = client.get(f"/api/projects/{p1_id}/")
    assert p1_detail_0.data["progress"] == 0, f"Expected 0%, got {p1_detail_0.data['progress']}"

    print("4. Testing Dashboard, Reports, and Activities endpoints...")
    dash = client.get("/api/dashboard/")
    assert dash.status_code == 200
    assert dash.data["stats"]["total_projects"] == 2
    assert dash.data["stats"]["total_members"] == 1

    rep = client.get("/api/reports/")
    assert rep.status_code == 200
    assert rep.data["summary"]["total_projects"] == 2

    act = client.get("/api/activities/")
    assert act.status_code == 200 and len(act.data) > 0

    # Delete member & project
    assert client.delete(f"/api/members/{m1_id}/").status_code == 200
    assert client.delete(f"/api/projects/{p2_id}/").status_code == 200
    assert client.get(f"/api/projects/{p2_id}/").status_code == 404

    print("5. Re-seeding demo dataset after tests...")
    seed(reset=True)
    print("ALL API INTEGRATION TESTS PASSED!")


if __name__ == "__main__":
    run_tests()
