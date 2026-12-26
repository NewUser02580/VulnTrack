from fastapi import FastAPI
from backend.app.core.database import check_database_connection
from backend.app.api.targets import router as targets_router
from backend.app.api.scans import router as scans_router
from backend.app.api.findings import router as findings_router
from backend.app.api.dashboard import router as dashboard_router
from backend.app.api.services import router as services_router
from backend.app.api.reports import router as reports_router

app = FastAPI(
    title="VulnTrack API",
    description="Automated Vulnerability Assessment Platform",
    version="1.0.0"
)

# Register API routers
app.include_router(targets_router)
app.include_router(scans_router)
app.include_router(findings_router)
app.include_router(dashboard_router)
app.include_router(services_router)
app.include_router(reports_router)
@app.get("/")
def home():
    return {
        "message": "Welcome to VulnTrack API",
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "VulnTrack"
    }


@app.get("/database-health")
def database_health():
    try:
        check_database_connection()
        return {
            "status": "connected",
            "database": "vulntrack"
        }
    except Exception as error:
        return {
            "status": "disconnected",
            "error": str(error)
        }
