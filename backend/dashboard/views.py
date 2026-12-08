"""API views for Dashboard statistics, Reports & Analytics, and Activity logs."""

from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from dashboard.models import Activity
from dashboard.serializers import ActivitySerializer
from members.models import TeamMember
from projects.models import Project
from projects.serializers import ProjectSerializer
from tasks.models import Task
from tasks.serializers import TaskSerializer


def _compute_overall_progress(total_tasks, completed_tasks):
    """Compute overall completion percentage clamped between 0 and 100."""
    if total_tasks == 0:
        return 0
    return min(100, max(0, round((completed_tasks / total_tasks) * 100)))


class DashboardView(APIView):
    """
    GET /api/dashboard/
    Returns real-time KPI statistics, chart breakdowns, recent projects,
    upcoming deadlines, and recent activity records from MongoDB.
    """

    def get(self, request):
        today = timezone.localdate()

        total_projects = Project.objects.count()
        total_tasks = Task.objects.count()
        total_members = TeamMember.objects.count()

        completed_tasks = Task.objects.filter(status=Task.STATUS_COMPLETED).count()
        pending_tasks = Task.objects.filter(status=Task.STATUS_TODO).count()
        in_progress_tasks = Task.objects.filter(
            status=Task.STATUS_IN_PROGRESS
        ).count()
        overdue_tasks = (
            Task.objects.filter(due_date__lt=today)
            .exclude(status=Task.STATUS_COMPLETED)
            .count()
        )
        overall_progress = _compute_overall_progress(total_tasks, completed_tasks)

        project_status_breakdown = {
            status_val: Project.objects.filter(status=status_val).count()
            for status_val, _ in Project.STATUS_CHOICES
        }
        task_priority_breakdown = {
            priority_val: Task.objects.filter(priority=priority_val).count()
            for priority_val, _ in Task.PRIORITY_CHOICES
        }

        recent_projects = Project.objects.all()[:5]
        upcoming_tasks = (
            Task.objects.select_related("project", "assigned_member")
            .exclude(status=Task.STATUS_COMPLETED)
            .order_by("due_date")[:6]
        )
        recent_activities = Activity.objects.all()[:8]

        return Response(
            {
                "stats": {
                    "total_projects": total_projects,
                    "total_tasks": total_tasks,
                    "total_members": total_members,
                    "completed_tasks": completed_tasks,
                    "pending_tasks": pending_tasks,
                    "in_progress_tasks": in_progress_tasks,
                    "overdue_tasks": overdue_tasks,
                    "overall_progress": overall_progress,
                },
                "project_status_breakdown": project_status_breakdown,
                "task_priority_breakdown": task_priority_breakdown,
                "recent_projects": ProjectSerializer(
                    recent_projects, many=True
                ).data,
                "upcoming_deadlines": TaskSerializer(
                    upcoming_tasks, many=True
                ).data,
                "recent_activities": ActivitySerializer(
                    recent_activities, many=True
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class ReportsView(APIView):
    """
    GET /api/reports/
    Returns detailed project, task, priority, status, and progress analytics.
    """

    def get(self, request):
        today = timezone.localdate()

        total_projects = Project.objects.count()
        completed_projects = Project.objects.filter(
            status=Project.STATUS_COMPLETED
        ).count()
        active_projects = Project.objects.filter(
            status=Project.STATUS_IN_PROGRESS
        ).count()
        planning_projects = Project.objects.filter(
            status=Project.STATUS_PLANNING
        ).count()
        on_hold_projects = Project.objects.filter(
            status=Project.STATUS_ON_HOLD
        ).count()

        total_tasks = Task.objects.count()
        completed_tasks = Task.objects.filter(status=Task.STATUS_COMPLETED).count()
        pending_tasks = Task.objects.filter(status=Task.STATUS_TODO).count()
        in_progress_tasks = Task.objects.filter(
            status=Task.STATUS_IN_PROGRESS
        ).count()
        overdue_tasks = (
            Task.objects.filter(due_date__lt=today)
            .exclude(status=Task.STATUS_COMPLETED)
            .count()
        )
        total_members = TeamMember.objects.count()
        overall_progress = _compute_overall_progress(total_tasks, completed_tasks)

        tasks_by_priority = {
            priority_val: Task.objects.filter(priority=priority_val).count()
            for priority_val, _ in Task.PRIORITY_CHOICES
        }
        tasks_by_status = {
            status_val: Task.objects.filter(status=status_val).count()
            for status_val, _ in Task.STATUS_CHOICES
        }
        projects_by_status = {
            status_val: Project.objects.filter(status=status_val).count()
            for status_val, _ in Project.STATUS_CHOICES
        }

        project_progress = []
        for project in Project.objects.all():
            p_total = Task.objects.filter(project_id=project.pk).count()
            p_completed = Task.objects.filter(
                project_id=project.pk, status=Task.STATUS_COMPLETED
            ).count()
            project_progress.append(
                {
                    "id": str(project.pk),
                    "name": project.name,
                    "status": project.status,
                    "progress": project.progress,
                    "total_tasks": p_total,
                    "completed_tasks": p_completed,
                    "due_date": project.due_date.isoformat(),
                }
            )

        return Response(
            {
                "summary": {
                    "total_projects": total_projects,
                    "completed_projects": completed_projects,
                    "active_projects": active_projects,
                    "planning_projects": planning_projects,
                    "on_hold_projects": on_hold_projects,
                    "total_tasks": total_tasks,
                    "completed_tasks": completed_tasks,
                    "pending_tasks": pending_tasks,
                    "in_progress_tasks": in_progress_tasks,
                    "overdue_tasks": overdue_tasks,
                    "total_members": total_members,
                    "overall_progress": overall_progress,
                },
                "tasks_by_priority": tasks_by_priority,
                "tasks_by_status": tasks_by_status,
                "projects_by_status": projects_by_status,
                "project_progress": project_progress,
            },
            status=status.HTTP_200_OK,
        )


class ActivityListView(APIView):
    """
    GET /api/activities/
    Returns recent activity logs with optional entity_type and limit parameters.
    """

    def get(self, request):
        queryset = Activity.objects.all()

        entity_type = (request.query_params.get("entity_type") or "").strip().lower()
        if entity_type and entity_type != "all":
            queryset = queryset.filter(entity_type=entity_type)

        limit_raw = request.query_params.get("limit")
        if limit_raw:
            try:
                limit = max(1, min(100, int(limit_raw)))
                queryset = queryset[:limit]
            except ValueError:
                queryset = queryset[:50]
        else:
            queryset = queryset[:50]

        serializer = ActivitySerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
