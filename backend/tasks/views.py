"""API views for Task CRUD, filtering, and automatic project progress updates."""

from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from projects.services import (
    log_activity,
    parse_object_id,
    recalculate_project_progress,
)
from tasks.models import Task
from tasks.serializers import TaskSerializer


class TaskListCreateView(APIView):
    """
    GET /api/tasks/   - List all tasks with search, project, status, priority & overdue filters.
    POST /api/tasks/  - Create a task and automatically recalculate project progress.
    """

    def get(self, request):
        queryset = Task.objects.select_related("project", "assigned_member").all()

        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) | Q(description__icontains=search)
            )

        project_id = (request.query_params.get("project_id") or "").strip()
        if project_id and project_id.lower() != "all":
            obj_id = parse_object_id(project_id)
            if obj_id is None:
                return Response([], status=status.HTTP_200_OK)
            queryset = queryset.filter(project_id=obj_id)

        member_id = (request.query_params.get("assigned_member_id") or "").strip()
        if member_id and member_id.lower() != "all":
            if member_id.lower() == "unassigned":
                queryset = queryset.filter(assigned_member__isnull=True)
            else:
                obj_id = parse_object_id(member_id)
                if obj_id is None:
                    return Response([], status=status.HTTP_200_OK)
                queryset = queryset.filter(assigned_member_id=obj_id)

        status_filter = (request.query_params.get("status") or "").strip()
        if status_filter and status_filter.lower() != "all":
            queryset = queryset.filter(status=status_filter)

        priority_filter = (request.query_params.get("priority") or "").strip()
        if priority_filter and priority_filter.lower() != "all":
            queryset = queryset.filter(priority=priority_filter)

        overdue_filter = (request.query_params.get("overdue") or "").strip().lower()
        if overdue_filter == "true":
            queryset = queryset.filter(due_date__lt=timezone.localdate()).exclude(
                status=Task.STATUS_COMPLETED
            )

        serializer = TaskSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = TaskSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Validation failed.", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        task = serializer.save()
        recalculate_project_progress(task.project_id)

        log_activity(
            action="Task Created",
            entity_type="task",
            entity_id=task.pk,
            description=f'Created task "{task.title}" in project "{task.project.name}".',
        )
        if task.assigned_member:
            log_activity(
                action="Task Assigned",
                entity_type="task",
                entity_id=task.pk,
                description=f'Assigned task "{task.title}" to {task.assigned_member.name}.',
            )
        if task.status == Task.STATUS_COMPLETED:
            log_activity(
                action="Task Completed",
                entity_type="task",
                entity_id=task.pk,
                description=f'Completed task "{task.title}".',
            )

        # Refresh task to include updated relationships cleanly
        task.refresh_from_db()
        return Response(
            TaskSerializer(task).data,
            status=status.HTTP_201_CREATED,
        )


class TaskDetailView(APIView):
    """
    GET /api/tasks/{id}/     - Retrieve single task.
    PUT /api/tasks/{id}/     - Full update of a task + progress recalculation.
    PATCH /api/tasks/{id}/   - Partial update of a task + progress recalculation.
    DELETE /api/tasks/{id}/  - Delete a task + progress recalculation.
    """

    def _get_task(self, pk):
        obj_id = parse_object_id(pk)
        if obj_id is None:
            return None
        try:
            return Task.objects.select_related("project", "assigned_member").get(
                pk=obj_id
            )
        except Task.DoesNotExist:
            return None

    def get(self, request, pk):
        task = self._get_task(pk)
        if task is None:
            return Response(
                {"error": "Task not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(TaskSerializer(task).data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

    def _update(self, request, pk, partial):
        task = self._get_task(pk)
        if task is None:
            return Response(
                {"error": "Task not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        old_project_id = task.project_id
        old_status = task.status
        old_member_id = task.assigned_member_id

        serializer = TaskSerializer(task, data=request.data, partial=partial)
        if not serializer.is_valid():
            return Response(
                {"error": "Validation failed.", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        updated_task = serializer.save()

        # Recalculate progress for current project (and previous project if moved)
        recalculate_project_progress(updated_task.project_id)
        if old_project_id != updated_task.project_id:
            recalculate_project_progress(old_project_id)

        if (
            old_status != Task.STATUS_COMPLETED
            and updated_task.status == Task.STATUS_COMPLETED
        ):
            log_activity(
                action="Task Completed",
                entity_type="task",
                entity_id=updated_task.pk,
                description=f'Marked task "{updated_task.title}" as Completed.',
            )
        elif (
            old_member_id != updated_task.assigned_member_id
            and updated_task.assigned_member is not None
        ):
            log_activity(
                action="Task Assigned",
                entity_type="task",
                entity_id=updated_task.pk,
                description=f'Assigned task "{updated_task.title}" to {updated_task.assigned_member.name}.',
            )
        else:
            log_activity(
                action="Task Updated",
                entity_type="task",
                entity_id=updated_task.pk,
                description=f'Updated task "{updated_task.title}" ({updated_task.status}).',
            )

        updated_task.refresh_from_db()
        return Response(
            TaskSerializer(updated_task).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        task = self._get_task(pk)
        if task is None:
            return Response(
                {"error": "Task not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        task_title = task.title
        task_id = str(task.pk)
        project_id = task.project_id
        task.delete()

        recalculate_project_progress(project_id)
        log_activity(
            action="Task Deleted",
            entity_type="task",
            entity_id=task_id,
            description=f'Deleted task "{task_title}".',
        )
        return Response(
            {"message": f'Task "{task_title}" deleted successfully.'},
            status=status.HTTP_200_OK,
        )
