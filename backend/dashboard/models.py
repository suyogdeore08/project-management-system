"""Activity model mapped to the MongoDB 'activities' collection."""

from django.db import models


class Activity(models.Model):
    action = models.CharField(max_length=80)
    entity_type = models.CharField(max_length=40)
    entity_id = models.CharField(max_length=64, blank=True, default="")
    description = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "activities"
        ordering = ["-created_at"]

    def __str__(self):
        return f"[{self.action}] {self.description}"
