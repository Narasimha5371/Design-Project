from datetime import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    Float,
)
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="student")  # student, teacher, admin

    progress = relationship("UserProgress", back_populates="user", cascade="all, delete-orphan")
    classrooms = relationship("Enrollment", back_populates="user")

class Classroom(Base):
    __tablename__ = "classrooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)

    enrollments = relationship("Enrollment", back_populates="classroom", cascade="all, delete-orphan")

class Enrollment(Base):
    __tablename__ = "enrollments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    classroom_id = Column(Integer, ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False)
    role = Column(String, default="student")  # role within class

    user = relationship("User", back_populates="classrooms")
    classroom = relationship("Classroom", back_populates="enrollments")


class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False)
    created = Column(DateTime, default=datetime.utcnow)

    chapter = relationship("Chapter")


class ClassroomAssignment(Base):
    __tablename__ = "classroom_assignments"

    id = Column(Integer, primary_key=True, index=True)
    classroom_id = Column(Integer, ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False)
    assignment_id = Column(Integer, ForeignKey("assignments.id", ondelete="CASCADE"), nullable=False)

    classroom = relationship("Classroom")
    assignment = relationship("Assignment")


class Chapter(Base):
    __tablename__ = "chapters"

    id = Column(Integer, primary_key=True, index=True)
    default_title = Column(String, nullable=False)
    default_content = Column(String, nullable=True)

    localizations = relationship(
        "ChapterLocalization",
        back_populates="chapter",
        cascade="all, delete-orphan",
    )

    user_progress = relationship("UserProgress", back_populates="chapter")


class ChapterLocalization(Base):
    __tablename__ = "chapter_localizations"

    id = Column(Integer, primary_key=True, index=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False)
    language_code = Column(String(10), nullable=False, index=True)
    title = Column(String, nullable=False)
    content = Column(String, nullable=True)

    chapter = relationship("Chapter", back_populates="localizations")


class UserProgress(Base):
    __tablename__ = "user_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False)
    progress = Column(Float, default=0.0)
    version = Column(Integer, default=0)
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="progress")
    chapter = relationship("Chapter", back_populates="user_progress")


class PushToken(Base):
    __tablename__ = "push_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String, nullable=False)
    created = Column(DateTime, default=datetime.utcnow)
    user = relationship("User")


class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    event_type = Column(String, nullable=False)
    payload = Column(String, nullable=True)  # JSON stored as string
    timestamp = Column(DateTime, default=datetime.utcnow)
    user = relationship("User")
