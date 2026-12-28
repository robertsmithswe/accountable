"""The four tables."""

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    column,
)

from app.stages import OPEN_STAGES, STAGES

STATUSES = ["lead", "qualified", "customer"]
STAGE_CHANGE = "stage_change"
ACTIVITY_TYPES = ["note", "call", "email", STAGE_CHANGE]

metadata = MetaData()


def _link(name: str, target: str, ondelete: str) -> Column:
    return Column(name, ForeignKey(target, ondelete=ondelete), index=True)


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    Column("created_at", DateTime, nullable=False),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("status", String, nullable=False),
    _link("organization_id", "organizations.id", "SET NULL"),
    Column("created_at", DateTime, nullable=False),
    CheckConstraint(column("status").in_(STATUSES), name="contact_status"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    _link("organization_id", "organizations.id", "SET NULL"),
    _link("contact_id", "contacts.id", "SET NULL"),
    Column("stage", String, nullable=False, index=True),
    Column("furthest_stage", String, nullable=False),
    Column("value", Integer, nullable=False),  # whole cents
    Column("probability", Integer, nullable=False),
    Column("expected_close", Date, nullable=False),
    Column("actual_close", Date, index=True),
    Column("position", Integer, nullable=False),
    Column("created_at", DateTime, nullable=False),
    CheckConstraint(column("stage").in_(STAGES), name="deal_stage"),
    CheckConstraint(column("furthest_stage").in_(OPEN_STAGES), name="deal_furthest_stage"),
    CheckConstraint(column("value") >= 0, name="deal_value"),
    CheckConstraint(column("probability").between(0, 100), name="deal_probability"),
    # An actual close date exactly when the deal is closed.
    CheckConstraint(
        column("stage").in_(OPEN_STAGES) == column("actual_close").is_(None),
        name="deal_actual_close",
    ),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    _link("contact_id", "contacts.id", "CASCADE"),
    _link("deal_id", "deals.id", "CASCADE"),
    Column("description", String, nullable=False),
    Column("happened_at", DateTime, nullable=False, index=True),
    Column("follow_up_on", Date, index=True),
    Column("done", Boolean, nullable=False, default=False),
    CheckConstraint(column("type").in_(ACTIVITY_TYPES), name="activity_type"),
    CheckConstraint(
        column("contact_id").is_(None) != column("deal_id").is_(None),
        name="activity_one_link",
    ),
)
