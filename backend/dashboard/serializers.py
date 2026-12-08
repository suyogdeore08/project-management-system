"""Serializers for Activity records."""

from rest_framework import serializers
from dashboard.models import Activity


class ActivitySerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)

    class Meta:
        model = Activity
        fields = [
            "id",
            "action",
            "entity_type",
            "entity_id",
            "description",
            "created_at",
        ]
        read_only_fields = fields
