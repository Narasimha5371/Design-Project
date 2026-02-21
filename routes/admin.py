from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import SessionLocal
from models import User, Chapter, Classroom, Assignment, ClassroomAssignment
from routes.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# simple admin check stub
def require_admin(user):
    # In a real system we'd check roles; here we assume user id 1 is admin
    if user.id != 1:
        raise HTTPException(status_code=403, detail="Admin only")


@router.get("/users")
def list_users(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_admin(current_user)
    users = db.query(User).all()
    return [{"id": u.id, "email": u.email, "name": u.name, "role": u.role} for u in users]


@router.put("/users/{user_id}/role")
def set_user_role(user_id: int, role: str, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_admin(current_user)
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = role
    db.add(user)
    db.commit()
    return {"status": "ok"}


@router.get("/chapters")
def list_chapters(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_admin(current_user)
    chaps = db.query(Chapter).all()
    return [{"id": c.id, "default_title": c.default_title} for c in chaps]


class ChapterCreate(BaseModel):
    default_title: str
    default_content: str | None = None


@router.post("/chapters")
def create_chapter(payload: ChapterCreate, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_admin(current_user)
    chap = Chapter(default_title=payload.default_title, default_content=payload.default_content)
    db.add(chap)
    db.commit()
    db.refresh(chap)
    return {"id": chap.id}


@router.get("/classrooms")
def list_classrooms(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_admin(current_user)
    cls = db.query(Classroom).all()
    return [{"id": c.id, "name": c.name, "description": c.description} for c in cls]

@router.get("/assignments")
def list_assignments(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_admin(current_user)
    assigns = db.query(Assignment).all()
    return [{"id": a.id, "title": a.title, "chapter_id": a.chapter_id} for a in assigns]

# other admin endpoints could be added here
