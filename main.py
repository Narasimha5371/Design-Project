from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes import sync, tutor, auth
from routes import web
from routes import notifications, analytics, profile, analytics_query, content, progress, admin, teacher


def create_app() -> FastAPI:
    app = FastAPI(title="EdTech Backend")

    # CORS - allow all origins for now; tighten in production
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # include routers
    app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
    app.include_router(profile.router, prefix="/api/v1/profile", tags=["profile"])
    app.include_router(sync.router, prefix="/api/v1/sync", tags=["sync"])
    app.include_router(tutor.router, prefix="/api/v1/tutor", tags=["tutor"])
    app.include_router(notifications.router, prefix="/api/v1/notifications", tags=["notifications"])
    app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["analytics"])
    app.include_router(analytics_query.router, prefix="/api/v1/analytics-query", tags=["analytics-query"])
    app.include_router(content.router, prefix="/api/v1/content", tags=["content"])
    app.include_router(progress.router, prefix="/api/v1/progress", tags=["progress"])
    app.include_router(admin.router, prefix="/api/v1/admin", tags=["admin"])
    app.include_router(teacher.router, prefix="/api/v1/teacher", tags=["teacher"])
    app.include_router(web.router, prefix="", tags=["web"])

    return app


app = create_app()
