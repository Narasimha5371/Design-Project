from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Classroom, Enrollment, User, Chapter, Assignment, ClassroomAssignment, AnalyticsEvent
from routes.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def require_teacher(user):
    if user.role not in ("teacher", "admin"):
        raise HTTPException(status_code=403, detail="Teacher only")


class ClassroomCreate(BaseModel):
    name: str
    description: str | None = None


class EnrollPayload(BaseModel):
    user_id: int
    role: str | None = "student"


class AssignmentCreate(BaseModel):
    title: str
    chapter_id: int


@router.post("/classrooms")
def create_classroom(payload: ClassroomCreate, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_teacher(current_user)
    c = Classroom(name=payload.name, description=payload.description)
    db.add(c)
    db.commit()
    db.refresh(c)
    # enroll self as teacher
    en = Enrollment(user_id=current_user.id, classroom_id=c.id, role="teacher")
    db.add(en)
    db.commit()
    # analytics
    ev = AnalyticsEvent(user_id=current_user.id, event_type="classroom_created", payload=str({"class_id": c.id}))
    db.add(ev)
    db.commit()
    return {"id": c.id}


@router.post("/classrooms/{class_id}/enroll")
def enroll(class_id: int, payload: EnrollPayload, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_teacher(current_user)
    # verify teacher of class
    teacher_en = (
        db.query(Enrollment)
        .filter(Enrollment.classroom_id == class_id, Enrollment.user_id == current_user.id, Enrollment.role == "teacher")
        .first()
    )
    if not teacher_en:
        raise HTTPException(status_code=403, detail="Not teacher of this class")
    # ensure user exists
    user = db.query(User).get(payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    en = Enrollment(user_id=payload.user_id, classroom_id=class_id, role=payload.role or "student")
    db.add(en)
    db.commit()
    # analytics
    ev = AnalyticsEvent(user_id=current_user.id, event_type="enrolled_user", payload=str({"class_id": class_id, "user_id": payload.user_id, "role": payload.role}))
    db.add(ev)
    db.commit()
    return {"status": "ok"}


@router.get("/classrooms")
def list_classrooms(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    # return classrooms user is part of (teacher or student)
    cls = (
        db.query(Classroom)
        .join(Enrollment, Enrollment.classroom_id == Classroom.id)
        .filter(Enrollment.user_id == current_user.id)
        .all()
    )
    return [{"id": c.id, "name": c.name, "description": c.description} for c in cls]


@router.post("/classrooms/{class_id}/assign")
def assign(class_id: int, payload: AssignmentCreate, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    require_teacher(current_user)
    # verify teacher
    teacher_en = (
        db.query(Enrollment)
        .filter(Enrollment.classroom_id == class_id, Enrollment.user_id == current_user.id, Enrollment.role == "teacher")
        .first()
    )
    if not teacher_en:
        raise HTTPException(status_code=403, detail="Not teacher of this class")
    # create assignment
    assign_obj = Assignment(title=payload.title, chapter_id=payload.chapter_id)
    db.add(assign_obj)
    db.commit()
    db.refresh(assign_obj)
    ca = ClassroomAssignment(classroom_id=class_id, assignment_id=assign_obj.id)
    db.add(ca)
    db.commit()
    ev = AnalyticsEvent(user_id=current_user.id, event_type="assignment_created", payload=str({"class_id": class_id, "assignment_id": assign_obj.id}))
    db.add(ev)
    db.commit()
    return {"id": assign_obj.id}


@router.get("/classrooms/{class_id}")
def class_detail(class_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    # teacher or enrolled student
    en = (
        db.query(Enrollment)
        .filter(Enrollment.classroom_id == class_id, Enrollment.user_id == current_user.id)
        .first()
    )
    if not en and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not enrolled")
    cls = db.query(Classroom).get(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Classroom not found")
    members = (
        db.query(User.id, User.name, Enrollment.role)
        .join(Enrollment, Enrollment.user_id == User.id)
        .filter(Enrollment.classroom_id == class_id)
        .all()
    )
    assignments = (
        db.query(Assignment, ClassroomAssignment)
        .join(ClassroomAssignment, ClassroomAssignment.assignment_id == Assignment.id)
        .filter(ClassroomAssignment.classroom_id == class_id)
        .all()
    )
    return {
        "id": cls.id,
        "name": cls.name,
        "members": [{"id": u.id, "name": u.name, "role": r} for u, r in members],
        "assignments": [{"id": a.id, "title": a.title, "chapter_id": a.chapter_id} for a, ca in assignments],
    }
