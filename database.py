from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Example DATABASE_URL, override via environment in production
DATABASE_URL = "postgresql+psycopg2://user:password@localhost:5432/edtech"

engine = create_engine(DATABASE_URL, echo=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db():
    # Import models here for metadata
    from models import Base

    Base.metadata.create_all(bind=engine)
