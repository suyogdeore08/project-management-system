"""
Seed script to populate MongoDB with realistic sample data for demonstration.

Usage:
    python seed_data.py          # Seeds only if database is empty
    python seed_data.py --reset  # Clears existing collections and re-seeds
"""

import os
import sys
from datetime import date, timedelta

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from dashboard.models import Activity  # noqa: E402
from members.models import TeamMember  # noqa: E402
from projects.models import Project  # noqa: E402
from projects.services import log_activity, recalculate_project_progress  # noqa: E402
from tasks.models import Task  # noqa: E402


def seed(reset=False):
    if reset:
        Task.objects.all().delete()
        Project.objects.all().delete()
        TeamMember.objects.all().delete()
        Activity.objects.all().delete()
        print("Cleared existing MongoDB collections.")

    if Project.objects.exists() or TeamMember.objects.exists():
        print("Database already contains data. Run with --reset to re-seed.")
        return

    today = date.today()

    # 1. Create Team Members
    members_data = [
        {"name": "Mohit Patil", "role": "Full-Stack Developer", "email": "mohit@example.com"},
        {"name": "Ananya Sharma", "role": "UI/UX Designer", "email": "ananya@example.com"},
        {"name": "Rohan Deshmukh", "role": "Backend Engineer", "email": "rohan@example.com"},
        {"name": "Priya Kulkarni", "role": "QA & Test Lead", "email": "priya@example.com"},
        {"name": "Vikram Joshi", "role": "Project Manager", "email": "vikram@example.com"},
    ]
    members = []
    for item in members_data:
        member = TeamMember.objects.create(**item)
        members.append(member)
        log_activity(
            action="Team Member Added",
            entity_type="member",
            entity_id=member.pk,
            description=f'Added team member "{member.name}" ({member.role}).',
        )

    # 2. Create Projects
    projects_data = [
        {
            "name": "Website Development",
            "description": "Redesign and launch the responsive corporate web portal with modern SaaS styling.",
            "start_date": today - timedelta(days=20),
            "due_date": today + timedelta(days=15),
            "status": Project.STATUS_IN_PROGRESS,
        },
        {
            "name": "Mobile Inventory App",
            "description": "Cross-platform barcode scanning and warehouse stock tracking application.",
            "start_date": today - timedelta(days=10),
            "due_date": today + timedelta(days=30),
            "status": Project.STATUS_IN_PROGRESS,
        },
        {
            "name": "Cloud Migration & Security Audit",
            "description": "Migrate legacy workloads and complete automated security compliance checks.",
            "start_date": today - timedelta(days=45),
            "due_date": today - timedelta(days=2),
            "status": Project.STATUS_COMPLETED,
        },
        {
            "name": "Customer Analytics Portal",
            "description": "Executive reporting dashboard for real-time customer retention metrics.",
            "start_date": today + timedelta(days=3),
            "due_date": today + timedelta(days=45),
            "status": Project.STATUS_PLANNING,
        },
        {
            "name": "Legacy ERP Connector",
            "description": "Middleware integration for synchronizing invoices with legacy accounting software.",
            "start_date": today - timedelta(days=15),
            "due_date": today + timedelta(days=20),
            "status": Project.STATUS_ON_HOLD,
        },
    ]
    projects = []
    for item in projects_data:
        project = Project.objects.create(**item, progress=0)
        projects.append(project)
        log_activity(
            action="Project Created",
            entity_type="project",
            entity_id=project.pk,
            description=f'Created project "{project.name}" ({project.status}).',
        )

    # 3. Create Tasks across projects (including Completed, In Progress, To Do, Overdue)
    tasks_data = [
        # Website Development (3/5 completed => 60%)
        {
            "title": "Design Homepage Wireframes",
            "description": "Create clean desktop and mobile wireframes for the landing page.",
            "project": projects[0],
            "assigned_member": members[1],
            "priority": Task.PRIORITY_HIGH,
            "status": Task.STATUS_COMPLETED,
            "due_date": today - timedelta(days=8),
        },
        {
            "title": "Build Responsive Navigation Bar",
            "description": "Implement sticky header and mobile drawer menu using HTML5/CSS3.",
            "project": projects[0],
            "assigned_member": members[0],
            "priority": Task.PRIORITY_MEDIUM,
            "status": Task.STATUS_COMPLETED,
            "due_date": today - timedelta(days=4),
        },
        {
            "title": "Set Up REST API Endpoints",
            "description": "Connect contact and newsletter forms to Django REST Framework.",
            "project": projects[0],
            "assigned_member": members[2],
            "priority": Task.PRIORITY_HIGH,
            "status": Task.STATUS_COMPLETED,
            "due_date": today - timedelta(days=2),
        },
        {
            "title": "Optimize Page Load Performance",
            "description": "Minify assets and compress hero illustrations for fast initial render.",
            "project": projects[0],
            "assigned_member": members[0],
            "priority": Task.PRIORITY_MEDIUM,
            "status": Task.STATUS_IN_PROGRESS,
            "due_date": today + timedelta(days=4),
        },
        {
            "title": "Cross-Browser QA Testing",
            "description": "Verify UI layout across Chrome, Edge, Firefox, and mobile viewports.",
            "project": projects[0],
            "assigned_member": members[3],
            "priority": Task.PRIORITY_LOW,
            "status": Task.STATUS_TODO,
            "due_date": today + timedelta(days=10),
        },
        # Mobile Inventory App (1/4 completed => 25%, includes an overdue task!)
        {
            "title": "Define MongoDB Schema for Stock",
            "description": "Model warehouse bins, SKUs, and stock movement logs.",
            "project": projects[1],
            "assigned_member": members[2],
            "priority": Task.PRIORITY_HIGH,
            "status": Task.STATUS_COMPLETED,
            "due_date": today - timedelta(days=5),
        },
        {
            "title": "Implement Barcode Scanner UI",
            "description": "Build camera scan overlay and manual SKU fallback input.",
            "project": projects[1],
            "assigned_member": members[1],
            "priority": Task.PRIORITY_HIGH,
            "status": Task.STATUS_IN_PROGRESS,
            "due_date": today - timedelta(days=1),  # Overdue!
        },
        {
            "title": "Sync Offline Scans Queue",
            "description": "Store pending scans locally and sync when connectivity resumes.",
            "project": projects[1],
            "assigned_member": members[0],
            "priority": Task.PRIORITY_MEDIUM,
            "status": Task.STATUS_TODO,
            "due_date": today + timedelta(days=7),
        },
        {
            "title": "Write API Integration Tests",
            "description": "Test inventory adjustment endpoints for edge cases.",
            "project": projects[1],
            "assigned_member": None,
            "priority": Task.PRIORITY_LOW,
            "status": Task.STATUS_TODO,
            "due_date": today + timedelta(days=14),
        },
        # Cloud Migration & Security Audit (2/2 completed => 100%)
        {
            "title": "Configure Production MongoDB Indexes",
            "description": "Add unique constraints and query indexes for fast lookups.",
            "project": projects[2],
            "assigned_member": members[2],
            "priority": Task.PRIORITY_HIGH,
            "status": Task.STATUS_COMPLETED,
            "due_date": today - timedelta(days=10),
        },
        {
            "title": "Conduct Vulnerability Scan",
            "description": "Verify environment variables and API input validation.",
            "project": projects[2],
            "assigned_member": members[3],
            "priority": Task.PRIORITY_HIGH,
            "status": Task.STATUS_COMPLETED,
            "due_date": today - timedelta(days=3),
        },
        # Customer Analytics Portal (0/2 completed => 0%)
        {
            "title": "Gather Stakeholder KPI Requirements",
            "description": "Document chart metrics and export formats needed by leadership.",
            "project": projects[3],
            "assigned_member": members[4],
            "priority": Task.PRIORITY_MEDIUM,
            "status": Task.STATUS_IN_PROGRESS,
            "due_date": today + timedelta(days=6),
        },
        {
            "title": "Design Retention Funnel Chart",
            "description": "Prototype interactive cohort visualization.",
            "project": projects[3],
            "assigned_member": members[1],
            "priority": Task.PRIORITY_LOW,
            "status": Task.STATUS_TODO,
            "due_date": today + timedelta(days=18),
        },
        # Legacy ERP Connector (0/1 completed => 0%, overdue task)
        {
            "title": "Inspect Legacy XML Invoice Format",
            "description": "Map legacy invoice fields to JSON API payload.",
            "project": projects[4],
            "assigned_member": members[2],
            "priority": Task.PRIORITY_HIGH,
            "status": Task.STATUS_TODO,
            "due_date": today - timedelta(days=3),  # Overdue!
        },
    ]

    for item in tasks_data:
        task = Task.objects.create(**item)
        log_activity(
            action="Task Created",
            entity_type="task",
            entity_id=task.pk,
            description=f'Created task "{task.title}" in project "{task.project.name}".',
        )
        if task.status == Task.STATUS_COMPLETED:
            log_activity(
                action="Task Completed",
                entity_type="task",
                entity_id=task.pk,
                description=f'Completed task "{task.title}".',
            )
        elif task.assigned_member:
            log_activity(
                action="Task Assigned",
                entity_type="task",
                entity_id=task.pk,
                description=f'Assigned task "{task.title}" to {task.assigned_member.name}.',
            )

    # Recalculate progress for all projects
    for project in projects:
        progress = recalculate_project_progress(project.pk)
        print(f"Project '{project.name}' progress recalculated: {progress}%")

    print("Database seeded successfully!")


if __name__ == "__main__":
    reset_flag = "--reset" in sys.argv
    seed(reset=reset_flag)
