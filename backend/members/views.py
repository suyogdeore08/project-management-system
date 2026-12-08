"""API views for Team Member CRUD, search, and viewing assigned tasks."""

from django.db import IntegrityError
from django.db.models import Q
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from members.models import TeamMember
from members.serializers import TeamMemberSerializer
from projects.services import log_activity, parse_object_id
from tasks.models import Task
from tasks.serializers import TaskSerializer


class MemberListCreateView(APIView):
    """
    GET /api/members/   - List all team members with optional search.
    POST /api/members/  - Create a new team member (enforcing unique email).
    """

    def get(self, request):
        queryset = TeamMember.objects.all()

        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(role__icontains=search)
                | Q(email__icontains=search)
            )

        serializer = TeamMemberSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = TeamMemberSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Validation failed.", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            member = serializer.save()
        except IntegrityError:
            return Response(
                {
                    "error": "Validation failed.",
                    "details": {
                        "email": [
                            "A team member with this email address already exists."
                        ]
                    },
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        log_activity(
            action="Team Member Added",
            entity_type="member",
            entity_id=member.pk,
            description=f'Added team member "{member.name}" ({member.role}).',
        )
        return Response(
            TeamMemberSerializer(member).data,
            status=status.HTTP_201_CREATED,
        )


class MemberDetailView(APIView):
    """
    GET /api/members/{id}/     - Retrieve member details and assigned tasks.
    PUT /api/members/{id}/     - Full update of a team member.
    PATCH /api/members/{id}/   - Partial update of a team member.
    DELETE /api/members/{id}/  - Delete a team member and unassign their tasks.
    """

    def _get_member(self, pk):
        obj_id = parse_object_id(pk)
        if obj_id is None:
            return None
        try:
            return TeamMember.objects.get(pk=obj_id)
        except TeamMember.DoesNotExist:
            return None

    def get(self, request, pk):
        member = self._get_member(pk)
        if member is None:
            return Response(
                {"error": "Team member not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        data = TeamMemberSerializer(member).data
        tasks = Task.objects.filter(assigned_member_id=member.pk)
        data["tasks"] = TaskSerializer(tasks, many=True).data
        return Response(data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

    def _update(self, request, pk, partial):
        member = self._get_member(pk)
        if member is None:
            return Response(
                {"error": "Team member not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = TeamMemberSerializer(
            member, data=request.data, partial=partial
        )
        if not serializer.is_valid():
            return Response(
                {"error": "Validation failed.", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            updated_member = serializer.save()
        except IntegrityError:
            return Response(
                {
                    "error": "Validation failed.",
                    "details": {
                        "email": [
                            "A team member with this email address already exists."
                        ]
                    },
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        log_activity(
            action="Team Member Updated",
            entity_type="member",
            entity_id=updated_member.pk,
            description=f'Updated team member "{updated_member.name}" ({updated_member.role}).',
        )
        return Response(
            TeamMemberSerializer(updated_member).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        member = self._get_member(pk)
        if member is None:
            return Response(
                {"error": "Team member not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        member_name = member.name
        member_id = str(member.pk)
        # Unassign tasks before deleting member
        Task.objects.filter(assigned_member_id=member.pk).update(
            assigned_member=None
        )
        member.delete()

        log_activity(
            action="Team Member Deleted",
            entity_type="member",
            entity_id=member_id,
            description=f'Removed team member "{member_name}".',
        )
        return Response(
            {"message": f'Team member "{member_name}" deleted successfully.'},
            status=status.HTTP_200_OK,
        )
