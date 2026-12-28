"""What the API accepts and returns. Money is whole cents throughout."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    NaiveDatetime,
    StringConstraints,
    model_validator,
)

from app.stages import Stage

Status = Literal["lead", "qualified", "customer"]
LoggedType = Literal["note", "call", "email"]


def _blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]
OptionalText = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)] | None,
    BeforeValidator(_blank_to_none),
]
Cents = Annotated[int, Field(ge=0, le=1_000_000_000_000)]
Percent = Annotated[int, Field(ge=0, le=100)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Patch(Input):
    """A partial update. Fields left out stay as they are."""

    # Fields that can be left out, but can't be cleared.
    _required: tuple[str, ...] = ()

    @model_validator(mode="after")
    def _keep_required(self):
        for name in self._required:
            if name in self.model_fields_set and getattr(self, name) is None:
                raise ValueError(f"{name.replace('_', ' ')} is required")
        return self

    def changes(self) -> dict:
        return self.model_dump(exclude_unset=True)


# Organizations


class OrganizationCreate(Input):
    name: Name
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class OrganizationUpdate(Patch):
    _required = ("name",)
    name: Name | None = None
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    created_at: datetime
    contact_count: int
    deal_count: int
    open_value: int


# Contacts


class ContactCreate(Input):
    name: Name
    email: OptionalText = None
    phone: OptionalText = None
    job_title: OptionalText = None
    status: Status = "lead"
    organization_id: int | None = None


class ContactUpdate(Patch):
    _required = ("name", "status")
    name: Name | None = None
    email: OptionalText = None
    phone: OptionalText = None
    job_title: OptionalText = None
    status: Status | None = None
    organization_id: int | None = None


class Contact(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: Status
    organization_id: int | None
    organization_name: str | None
    created_at: datetime


# Deals


class DealCreate(Input):
    name: Name
    organization_id: int
    contact_id: int | None = None
    stage: Stage = "new"
    value: Cents
    probability: Percent | None = None  # None means the stage's usual one
    expected_close: date


class DealUpdate(Patch):
    _required = ("name", "stage", "value", "probability", "expected_close", "actual_close")
    name: Name | None = None
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage | None = None
    value: Cents | None = None
    probability: Percent | None = None
    expected_close: date | None = None
    actual_close: date | None = None


class DealMove(Input):
    stage: Stage
    before_id: int | None  # the card that should come after it, or None for the end


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    furthest_stage: Stage
    value: int
    probability: int
    expected_close: date
    actual_close: date | None
    position: int
    created_at: datetime


# Activities


class ActivityCreate(Input):
    type: LoggedType
    description: Text
    happened_at: NaiveDatetime | None = None  # None means now
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_on: date | None = None
    done: bool = False

    @model_validator(mode="after")
    def _one_link(self):
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("an activity needs one contact or one deal")
        return self


class ActivityUpdate(Patch):
    _required = ("type", "description", "happened_at", "done")
    type: LoggedType | None = None
    description: Text | None = None
    happened_at: NaiveDatetime | None = None
    follow_up_on: date | None = None
    done: bool | None = None


class Activity(BaseModel):
    id: int
    type: Literal["note", "call", "email", "stage_change"]
    description: str
    happened_at: datetime
    follow_up_on: date | None
    done: bool
    contact_id: int | None
    deal_id: int | None
    deal_name: str | None
    # The contact it was logged on, or its deal's main contact.
    contact_name: str | None


class DeletePreview(BaseModel):
    """What deleting a record unlinks (contacts, deals) and deletes (the rest)."""

    contacts: int = 0
    deals: int = 0
    activities: int = 0
    stage_changes: int = 0
    open_follow_ups: int = 0


# Dashboard


class FollowUps(BaseModel):
    overdue: list[Activity]
    today: list[Activity]
    upcoming: list[Activity]


class MonthOfSales(BaseModel):
    month: date  # its first day
    revenue: int
    deals: int


class FunnelStep(BaseModel):
    stage: Stage
    value: int
    deals: int


class Dashboard(BaseModel):
    today: date
    follow_ups: FollowUps
    revenue_won: int
    deals_won: int
    win_rate: int | None  # percent of closed deals won, None when none have closed
    open_pipeline: int
    open_deals: int
    expected_revenue: int
    months: list[MonthOfSales]
    funnel: list[FunnelStep]
    recent: list[Activity]
