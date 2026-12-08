"""Shared business logic for progress calculation, ObjectId parsing, and activity logging."""

from bson import ObjectId
from bson.errors import InvalidId


def parse_object_id(value):
    """Convert a string or ObjectId into a valid BSON ObjectId, or return None."""
    if isinstance(value, ObjectId):
        return value
    if not value or not isinstance(value, str):
        return None
    try:
        return ObjectId(value.strip())
    except (InvalidId, TypeError, ValueError):
        return None


def recalculate_project_progress(project_id):
    """
    Recalculate a project's completion percentage from its tasks and save it to MongoDB.

    Formula:
        Project Progress = (Number of Completed Tasks / Total Number of Tasks) * 100
        - If total tasks == 0, progress is 0%.
        - Clamped strictly between 0 and 100.
    """
    from projects.models import Project
    from tasks.models import Task

    obj_id = parse_object_id(project_id)
    if obj_id is None:
        return 0

    total_tasks = Task.objects.filter(project_id=obj_id).count()
    if total_tasks == 0:
        progress = 0
    else:
        completed_tasks = Task.objects.filter(
            project_id=obj_id,
            status=Task.STATUS_COMPLETED,
        ).count()
        progress = round((completed_tasks / total_tasks) * 100)
        progress = min(100, max(0, progress))

    Project.objects.filter(pk=obj_id).update(progress=progress)
    return progress


def log_activity(action, entity_type, description, entity_id=""):
    """Create an activity audit entry in the MongoDB 'activities' collection."""
    from dashboard.models import Activity

    Activity.objects.create(
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id or ""),
        description=description,
    )
