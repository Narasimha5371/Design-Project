from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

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


class EventPayload(BaseModel):
    event_type: str
    payload: dict | None = None


@router.post("/events")
def log_event(payload: EventPayload, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    ev = AnalyticsEvent(
        user_id=current_user.id,
        event_type=payload.event_type,
        payload=str(payload.payload) if payload.payload is not None else None,
    )
    db.add(ev)
    db.commit()
    return {"status": "ok"}
