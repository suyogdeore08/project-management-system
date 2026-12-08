"""Project model mapped to the MongoDB 'projects' collection."""

from django.db import models


class Project(models.Model):
    STATUS_PLANNING = "Planning"
    STATUS_IN_PROGRESS = "In Progress"
    STATUS_ON_HOLD = "On Hold"
    STATUS_COMPLETED = "Completed"

    STATUS_CHOICES = [
        (STATUS_PLANNING, "Planning"),
        (STATUS_IN_PROGRESS, "In Progress"),
        (STATUS_ON_HOLD, "On Hold"),
        (STATUS_COMPLETED, "Completed"),
    ]

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    start_date = models.DateField()
    due_date = models.DateField()
    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default=STATUS_PLANNING,
    )
    progress = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "projects"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.status} - {self.progress}%)"
