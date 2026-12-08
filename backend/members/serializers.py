"""Serializers for the TeamMember model with strict email uniqueness validation."""

from rest_framework import serializers
from members.models import TeamMember
from tasks.models import Task


class TeamMemberSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    assigned_task_count = serializers.SerializerMethodField()

    class Meta:
        model = TeamMember
        fields = [
            "id",
            "name",
            "role",
            "email",
            "assigned_task_count",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_assigned_task_count(self, obj):
        return Task.objects.filter(assigned_member_id=obj.pk).count()

    def validate_name(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Full name is required.")
        return cleaned

    def validate_role(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Role is required.")
        return cleaned

    def validate_email(self, value):
        cleaned = (value or "").strip().lower()
        if not cleaned:
            raise serializers.ValidationError("Email address is required.")

        qs = TeamMember.objects.filter(email=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                "A team member with this email address already exists."
            )
        return cleaned
