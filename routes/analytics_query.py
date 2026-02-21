from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import SessionLocal
from models import AnalyticsEvent
from routes.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/user")
def user_events(
    start: str | None = Query(None),
    end: str | None = Query(None),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(AnalyticsEvent).filter(AnalyticsEvent.user_id == current_user.id)
    if start:
        q = q.filter(AnalyticsEvent.timestamp >= start)
    if end:
        q = q.filter(AnalyticsEvent.timestamp <= end)
    return [
        {"type": e.event_type, "payload": e.payload, "timestamp": e.timestamp.isoformat()}
        for e in q.order_by(AnalyticsEvent.timestamp.desc()).all()
    ]


@router.get("/summary")
def summary(
    event_type: str | None = Query(None),
    db: Session = Depends(get_db),
):
    # aggregate counts per event_type
    query = db.query(AnalyticsEvent.event_type, func.count().label('cnt'))
    if event_type:
        query = query.filter(AnalyticsEvent.event_type == event_type)
    query = query.group_by(AnalyticsEvent.event_type)
    results = query.all()
    return {r.event_type: r.cnt for r in results}
