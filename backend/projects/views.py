"""API views for Project CRUD, search, filtering, and associated tasks."""

from django.db.models import Q
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from projects.models import Project
from projects.serializers import ProjectSerializer
from projects.services import log_activity, parse_object_id
from tasks.models import Task
from tasks.serializers import TaskSerializer


class ProjectListCreateView(APIView):
    """
    GET /api/projects/   - List all projects with optional search & status filter.
    POST /api/projects/  - Create a new project.
    """

    def get(self, request):
        queryset = Project.objects.all()

        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(description__icontains=search)
            )

        status_filter = (request.query_params.get("status") or "").strip()
        if status_filter and status_filter.lower() != "all":
            queryset = queryset.filter(status=status_filter)

        serializer = ProjectSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ProjectSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Validation failed.", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        project = serializer.save(progress=0)
        log_activity(
            action="Project Created",
            entity_type="project",
            entity_id=project.pk,
            description=f'Created project "{project.name}" ({project.status}).',
        )
        return Response(
            ProjectSerializer(project).data,
            status=status.HTTP_201_CREATED,
        )


class ProjectDetailView(APIView):
    """
    GET /api/projects/{id}/     - Retrieve project details and associated tasks.
    PUT /api/projects/{id}/     - Full update of a project.
    PATCH /api/projects/{id}/   - Partial update of a project.
    DELETE /api/projects/{id}/  - Delete a project and its associated tasks.
    """

    def _get_project(self, pk):
        obj_id = parse_object_id(pk)
        if obj_id is None:
            return None
        try:
            return Project.objects.get(pk=obj_id)
        except Project.DoesNotExist:
            return None

    def get(self, request, pk):
        project = self._get_project(pk)
        if project is None:
            return Response(
                {"error": "Project not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        data = ProjectSerializer(project).data
        tasks = Task.objects.filter(project_id=project.pk)
        data["tasks"] = TaskSerializer(tasks, many=True).data
        return Response(data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

    def _update(self, request, pk, partial):
        project = self._get_project(pk)
        if project is None:
            return Response(
                {"error": "Project not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = ProjectSerializer(
            project, data=request.data, partial=partial
        )
        if not serializer.is_valid():
            return Response(
                {"error": "Validation failed.", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        updated_project = serializer.save()
        log_activity(
            action="Project Updated",
            entity_type="project",
            entity_id=updated_project.pk,
            description=f'Updated project "{updated_project.name}" ({updated_project.status}).',
        )
        return Response(
            ProjectSerializer(updated_project).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        project = self._get_project(pk)
        if project is None:
            return Response(
                {"error": "Project not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        project_name = project.name
        project_id = str(project.pk)
        # Explicitly remove associated tasks first for clean cascade in MongoDB
        Task.objects.filter(project_id=project.pk).delete()
        project.delete()

        log_activity(
            action="Project Deleted",
            entity_type="project",
            entity_id=project_id,
            description=f'Deleted project "{project_name}" and its tasks.',
        )
        return Response(
            {"message": f'Project "{project_name}" deleted successfully.'},
            status=status.HTTP_200_OK,
        )
