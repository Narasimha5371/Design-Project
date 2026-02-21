from fastapi import APIRouter, Depends, Request
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import SessionLocal
from models import AnalyticsEvent, Classroom, Enrollment, User, Assignment, ClassroomAssignment
from routes.auth import get_current_user
from routes.profile import update_profile, ProfileUpdate
from routes.progress import history as progress_history
from routes.teacher import ClassroomCreate, EnrollPayload, AssignmentCreate

router = APIRouter()
templates = Jinja2Templates(directory="templates")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/dashboard")
def dashboard(request: Request, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    # simple admin check
    if current_user.role != 'admin':
        return templates.TemplateResponse("dashboard.html", {"request": request, "summary": {}, "events": []})
    # summary
    summary_q = db.query(AnalyticsEvent.event_type, func.count().label('cnt')).group_by(AnalyticsEvent.event_type)
    summary = {r.event_type: r.cnt for r in summary_q.all()}
    events = db.query(AnalyticsEvent).order_by(AnalyticsEvent.timestamp.desc()).limit(50).all()
    return templates.TemplateResponse("dashboard.html", {"request": request, "summary": summary, "events": events})


@router.get("/profile")
def profile_page(request: Request, current_user=Depends(get_current_user)):
    return templates.TemplateResponse("profile.html", {"request": request, "user": current_user})


@router.post("/profile/me")
async def profile_update(request: Request, current_user=Depends(get_current_user)):
    form = await request.form()
    data = {k: v for k, v in form.items() if v}
    await update_profile.__wrapped__(ProfileUpdate(**data), current_user=current_user)  # call underlying function
    return templates.TemplateResponse("profile.html", {"request": request, "user": current_user})


@router.get("/history")
def history_page(request: Request, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    hist = progress_history(current_user=current_user, db=db)
    return templates.TemplateResponse("history.html", {"request": request, "history": hist})


@router.get("/teacher")
def teacher_page(request: Request, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    # list classes where user is teacher
    classes = (
        db.query(Classroom)
        .join(Enrollment, Enrollment.classroom_id == Classroom.id)
        .filter(Enrollment.user_id == current_user.id, Enrollment.role == 'teacher')
        .all()
    )
    # fetch enrollments and assignments per class
    class_data = []
    for c in classes:
        members = (
            db.query(User.id, User.name, Enrollment.role)
            .join(Enrollment, Enrollment.user_id == User.id)
            .filter(Enrollment.classroom_id == c.id)
            .all()
        )
        assignments = (
            db.query(Assignment)
            .join(ClassroomAssignment, ClassroomAssignment.assignment_id == Assignment.id)
            .filter(ClassroomAssignment.classroom_id == c.id)
            .all()
        )
        class_data.append({
            "class": c,
            "members": members,
            "assignments": assignments,
        })
    return templates.TemplateResponse("teacher.html", {"request": request, "class_data": class_data})

@router.post("/teacher/classrooms")
async def teacher_create_class(request: Request, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    form = await request.form()
    name = form.get('name')
    desc = form.get('description')
    from routes.teacher import create_classroom
    await create_classroom.__wrapped__(ClassroomCreate(name=name, description=desc), current_user=current_user)
    return teacher_page(request, current_user=current_user, db=db)


@router.post("/teacher/classrooms/{class_id}/enroll")
async def teacher_enroll(request: Request, class_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    form = await request.form()
    user_id = int(form.get('user_id'))
    role = form.get('role') or 'student'
    from routes.teacher import enroll
    await enroll.__wrapped__(class_id, EnrollmentPayload(user_id=user_id, role=role), current_user=current_user)
    return teacher_page(request, current_user=current_user, db=db)


@router.post("/teacher/classrooms/{class_id}/assign")
async def teacher_assign(request: Request, class_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    form = await request.form()
    title = form.get('title')
    chapter_id = int(form.get('chapter_id'))
    from routes.teacher import assign
    await assign.__wrapped__(class_id, AssignmentCreate(title=title, chapter_id=chapter_id), current_user=current_user)
    return teacher_page(request, current_user=current_user, db=db)
