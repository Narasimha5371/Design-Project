from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import SessionLocal
from models import UserProgress, Chapter
from routes.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/history")
def history(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    entries = (
        db.query(UserProgress, Chapter.default_title)
        .join(Chapter, Chapter.id == UserProgress.chapter_id)
        .filter(UserProgress.user_id == current_user.id)
        .all()
    )
    return [
        {
            "chapter_id": up.chapter_id,
            "title": title,
            "progress": up.progress,
            "version": up.version,
            "last_updated": up.last_updated.isoformat() if up.last_updated else None,
        }
        for up, title in entries
    ]
