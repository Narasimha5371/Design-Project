from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import SessionLocal
from models import User
from routes.auth import get_current_user
from utils.auth import get_password_hash, verify_password

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class ProfileUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    password: str | None = None


@router.get("/me")
def read_profile(current_user=Depends(get_current_user)):
    return {"id": current_user.id, "name": current_user.name, "email": current_user.email}


@router.put("/me")
def update_profile(update: ProfileUpdate, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    changed = False
    if update.name is not None:
        current_user.name = update.name
        changed = True
    if update.email is not None:
        # verify uniqueness
        existing = db.query(User).filter(User.email == update.email, User.id != current_user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        current_user.email = update.email
        changed = True
    if update.password is not None:
        # optional: verify existing password? for now just reset
        current_user.password_hash = get_password_hash(update.password)
        changed = True
    if changed:
        db.add(current_user)
        db.commit()
        db.refresh(current_user)
    return {"status": "ok"}
