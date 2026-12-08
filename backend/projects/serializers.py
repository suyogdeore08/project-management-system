"""Serializers for the Project model."""

from rest_framework import serializers
from projects.models import Project
from tasks.models import Task


class ProjectSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    progress = serializers.IntegerField(read_only=True)
    task_count = serializers.SerializerMethodField()
    completed_task_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id",
            "name",
            "description",
            "start_date",
            "due_date",
            "status",
            "progress",
            "task_count",
            "completed_task_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "progress", "created_at", "updated_at"]

    def get_task_count(self, obj):
        return Task.objects.filter(project_id=obj.pk).count()

    def get_completed_task_count(self, obj):
        return Task.objects.filter(
            project_id=obj.pk, status=Task.STATUS_COMPLETED
        ).count()

    def validate_name(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Project name is required.")
        return cleaned

    def validate_status(self, value):
        valid_statuses = [choice[0] for choice in Project.STATUS_CHOICES]
        if value not in valid_statuses:
            raise serializers.ValidationError(
                f"Invalid status. Choose one of: {', '.join(valid_statuses)}."
            )
        return value

    def validate(self, attrs):
        start_date = attrs.get(
            "start_date", getattr(self.instance, "start_date", None)
        )
        due_date = attrs.get(
            "due_date", getattr(self.instance, "due_date", None)
        )
        if start_date and due_date and due_date < start_date:
            raise serializers.ValidationError(
                {"due_date": "Due date cannot be earlier than start date."}
            )
        return attrs
