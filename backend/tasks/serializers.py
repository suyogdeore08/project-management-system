"""Serializers for the Task model with project/member reference validation."""

from django.utils import timezone
from rest_framework import serializers

from members.models import TeamMember
from projects.models import Project
from projects.services import parse_object_id
from tasks.models import Task


class TaskSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    project_id = serializers.CharField(required=True)
    project_name = serializers.SerializerMethodField()
    assigned_member_id = serializers.CharField(
        required=False, allow_null=True, allow_blank=True
    )
    assigned_member_name = serializers.SerializerMethodField()
    is_overdue = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            "id",
            "title",
            "description",
            "project_id",
            "project_name",
            "assigned_member_id",
            "assigned_member_name",
            "priority",
            "status",
            "due_date",
            "is_overdue",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_project_name(self, obj):
        return obj.project.name if obj.project else None

    def get_assigned_member_name(self, obj):
        return obj.assigned_member.name if obj.assigned_member else None

    def get_is_overdue(self, obj):
        if obj.status == Task.STATUS_COMPLETED or not obj.due_date:
            return False
        return obj.due_date < timezone.localdate()

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["project_id"] = str(instance.project_id) if instance.project_id else None
        data["assigned_member_id"] = (
            str(instance.assigned_member_id)
            if instance.assigned_member_id
            else None
        )
        return data

    def validate_title(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Task title is required.")
        return cleaned

    def validate_priority(self, value):
        valid_priorities = [choice[0] for choice in Task.PRIORITY_CHOICES]
        if value not in valid_priorities:
            raise serializers.ValidationError(
                f"Invalid priority. Choose one of: {', '.join(valid_priorities)}."
            )
        return value

    def validate_status(self, value):
        valid_statuses = [choice[0] for choice in Task.STATUS_CHOICES]
        if value not in valid_statuses:
            raise serializers.ValidationError(
                f"Invalid status. Choose one of: {', '.join(valid_statuses)}."
            )
        return value

    def validate_project_id(self, value):
        obj_id = parse_object_id(str(value))
        if obj_id is None:
            raise serializers.ValidationError("Invalid project ID format.")
        try:
            project = Project.objects.get(pk=obj_id)
        except Project.DoesNotExist:
            raise serializers.ValidationError("Selected project does not exist.")
        return project

    def validate_assigned_member_id(self, value):
        if value is None or str(value).strip() == "":
            return None
        obj_id = parse_object_id(str(value))
        if obj_id is None:
            raise serializers.ValidationError("Invalid team member ID format.")
        try:
            member = TeamMember.objects.get(pk=obj_id)
        except TeamMember.DoesNotExist:
            raise serializers.ValidationError(
                "Assigned team member does not exist."
            )
        return member

    def create(self, validated_data):
        project = validated_data.pop("project_id")
        assigned_member = validated_data.pop("assigned_member_id", None)
        return Task.objects.create(
            project=project,
            assigned_member=assigned_member,
            **validated_data,
        )

    def update(self, instance, validated_data):
        if "project_id" in validated_data:
            instance.project = validated_data.pop("project_id")
        if "assigned_member_id" in validated_data:
            instance.assigned_member = validated_data.pop("assigned_member_id")
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance
