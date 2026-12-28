"""Every dashboard figure.

"The period" is the last 12 months: from the first day of the month 11 months ago to today.
"""

from datetime import date

from sqlalchemy import Connection, select

from app import clock
from app.schemas import Dashboard, FollowUps, FunnelStep, MonthOfSales
from app.services import activities as activity_service
from app.stages import OPEN_STAGES
from app.tables import activities, deals

RECENT = 5


def get(conn: Connection) -> Dashboard:
    today = clock.today()
    months = _last_12_months(today)
    open_deals = _deals(conn, deals.c.stage.in_(OPEN_STAGES))
    closed = _deals(conn, deals.c.actual_close.between(months[0], today))
    won = [d for d in closed if d.stage == "won"]
    return Dashboard(
        today=today,
        follow_ups=_follow_ups(conn, today),
        revenue_won=_value(won),
        deals_won=len(won),
        win_rate=_round_half_up(len(won) * 100, len(closed)) if closed else None,
        open_pipeline=_value(open_deals),
        open_deals=len(open_deals),
        expected_revenue=_round_half_up(sum(d.value * d.probability for d in open_deals), 100),
        months=[_month(month, won) for month in months],
        funnel=_funnel(open_deals + closed, won),
        recent=_recent(conn),
    )


def _deals(conn: Connection, *where) -> list:
    return list(
        conn.execute(
            select(
                deals.c.stage,
                deals.c.furthest_stage,
                deals.c.value,
                deals.c.probability,
                deals.c.actual_close,
            ).where(*where)
        )
    )


def _value(rows: list) -> int:
    return sum(d.value for d in rows)


def _round_half_up(top: int, bottom: int) -> int:
    """The same rounding as the board does in the browser, so the figures agree."""
    return (2 * top + bottom) // (2 * bottom)


def _last_12_months(today: date) -> list[date]:
    this_month = today.year * 12 + today.month - 1
    return [date(m // 12, m % 12 + 1, 1) for m in range(this_month - 11, this_month + 1)]


def _month(month: date, won: list) -> MonthOfSales:
    rows = [d for d in won if d.actual_close.replace(day=1) == month]
    return MonthOfSales(month=month, revenue=_value(rows), deals=len(rows))


def _funnel(rows: list, won: list) -> list[FunnelStep]:
    steps = []
    for index, stage in enumerate(OPEN_STAGES):
        reached = [d for d in rows if OPEN_STAGES.index(d.furthest_stage) >= index]
        steps.append(FunnelStep(stage=stage, value=_value(reached), deals=len(reached)))
    return [*steps, FunnelStep(stage="won", value=_value(won), deals=len(won))]


def _follow_ups(conn: Connection, today: date) -> FollowUps:
    due = activities.c.follow_up_on
    query = activity_service.query().where(due.is_not(None), ~activities.c.done)
    rows = conn.execute(query.order_by(due, activities.c.id)).mappings().all()
    return FollowUps(
        overdue=[r for r in rows if r["follow_up_on"] < today],
        today=[r for r in rows if r["follow_up_on"] == today],
        upcoming=[r for r in rows if r["follow_up_on"] > today],
    )


def _recent(conn: Connection):
    # An activity can be dated ahead. It isn't recent until it has happened.
    query = activity_service.query().where(activities.c.happened_at <= clock.now())
    return conn.execute(query.order_by(*activity_service.NEWEST_FIRST).limit(RECENT)).mappings().all()
