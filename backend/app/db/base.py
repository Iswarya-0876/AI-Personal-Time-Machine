# Import all the models, so that Base has them before being
# imported by Alembic
from app.db.base_class import Base  # noqa
from app.domain.user import User  # noqa
from app.domain.role import Role  # noqa
from app.domain.audit_log import AuditLog  # noqa
