from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session

from database import SessionLocal
from models import PushToken
from routes.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class TokenPayload(BaseModel):
    token: str


@router.post("/register")
def register_token(payload: TokenPayload, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    # upsert user's push token
    existing = (
        db.query(PushToken)
        .filter(PushToken.user_id == current_user.id)
        .first()
    )
    if existing:
        existing.token = payload.token
    else:
        db.add(PushToken(user_id=current_user.id, token=payload.token))
    db.commit()
    return {"status": "ok"}


# simple admin send endpoint (no auth check implemented)
class NotificationPayload(BaseModel):
    title: str
    body: str
    user_id: Optional[int] = None  # if omitted, broadcast


@router.post("/send")
def send_notification(payload: NotificationPayload, db: Session = Depends(get_db)):
    # fetch tokens
    query = db.query(PushToken)
    if payload.user_id:
        query = query.filter(PushToken.user_id == payload.user_id)
    tokens = [p.token for p in query.all()]
    # call Expo push service
    # Expo expects JSON body with to, title, body
    expo_url = "https://exp.host/--/api/v2/push/send"
    messages = []
    for t in tokens:
        messages.append({
            "to": t,
            "title": payload.title,
            "body": payload.body,
        })
    # send in batches of 100 per Expo spec
    import requests

    results = []
    for i in range(0, len(messages), 100):
        chunk = messages[i:i+100]
        resp = requests.post(expo_url, json=chunk)
        results.append({"status_code": resp.status_code, "body": resp.text})
    return {"status": "sent", "results": results}
