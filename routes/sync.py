from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from typing import List, Optional

from sqlalchemy.orm import Session

from database import SessionLocal
from models import UserProgress, Chapter, ChapterLocalization
from routes.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class ProgressItem(BaseModel):
    chapter_id: int
    progress: float
    version: Optional[int] = None
    last_updated: Optional[str] = None


class PushPayload(BaseModel):
    items: List[ProgressItem]


class LocalizedChapter(BaseModel):
    chapter_id: int
    title: str
    content: Optional[str]


@router.post("/push")
def push_progress(
    payload: PushPayload,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Receive offline progress updates. Perform simple conflict resolution by taking
    the most recent `last_updated` timestamp or higher progress value.

    Returns the authoritative state for items so the client can reconcile.
    """
    response_items = []
    for item in payload.items:
        existing = (
            db.query(UserProgress)
            .filter(
                UserProgress.user_id == current_user.id,
                UserProgress.chapter_id == item.chapter_id,
            )
            .first()
        )
        if existing:
            # richer merge using version numbers
            if item.version is not None:
                if item.version > existing.version:
                    existing.progress = item.progress
                    existing.version = item.version
                elif item.version == existing.version and item.progress != existing.progress:
                    # both have same version but different values; average them
                    existing.progress = (existing.progress + item.progress) / 2.0
            else:
                # no version provided, fallback to timestamp or max
                if item.last_updated:
                    if item.last_updated >= existing.last_updated.isoformat():
                        existing.progress = item.progress
                else:
                    existing.progress = max(existing.progress, item.progress)
            # bump version after merge to avoid repeated conflicts
            existing.version = (existing.version or 0) + 1
        else:
            new = UserProgress(
                user_id=current_user.id,
                chapter_id=item.chapter_id,
                progress=item.progress,
                version=item.version or 0,
                last_updated=item.last_updated,
            )
            db.add(new)
        # collect canonical state
        post = (
            db.query(UserProgress)
            .filter(
                UserProgress.user_id == current_user.id,
                UserProgress.chapter_id == item.chapter_id,
            )
            .first()
        )
        response_items.append(
            {
                "chapter_id": item.chapter_id,
                "progress": post.progress,
                "version": post.version,
                "last_updated": post.last_updated.isoformat(),
            }
        )
    db.commit()
    return {"status": "ok", "items": response_items}


@router.get("/pull", response_model=List[LocalizedChapter])
def pull_chapters(
    language_code: str = Query(...),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return localized chapters for the authenticated user."""
    user_id = current_user.id
    chapter_ids = (
        db.query(UserProgress.chapter_id)
        .filter(UserProgress.user_id == user_id)
        .distinct()
        .all()
    )
    chapter_ids = [cid for (cid,) in chapter_ids]

    if not chapter_ids:
        return []

    localizations = (
        db.query(ChapterLocalization)
        .filter(
            ChapterLocalization.chapter_id.in_(chapter_ids),
            ChapterLocalization.language_code == language_code,
        )
        .all()
    )
    loc_map = {loc.chapter_id: loc for loc in localizations}

    result = []
    chapters = db.query(Chapter).filter(Chapter.id.in_(chapter_ids)).all()
    for chap in chapters:
        loc = loc_map.get(chap.id)
        if loc:
            title = loc.title
            content = loc.content
        else:
            title = chap.default_title
            content = chap.default_content
        result.append(
            LocalizedChapter(chapter_id=chap.id, title=title, content=content)
        )
    return result
