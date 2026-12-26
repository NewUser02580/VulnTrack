
from fastapi import APIRouter
from backend.app.core.database import database

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

findings_collection = database["findings"]
targets_collection = database["targets"]
scans_collection = database["scans"]

@router.get("/summary")
def get_dashboard_summary():

    total = findings_collection.count_documents({})

    critical = findings_collection.count_documents(
        {"severity": "critical"}
    )

    high = findings_collection.count_documents(
        {"severity": "high"}
    )

    medium = findings_collection.count_documents(
        {"severity": "medium"}
    )

    low = findings_collection.count_documents(
        {"severity": "low"}
    )

    info = findings_collection.count_documents(
        {"severity": "info"}
    )

    return {
        "total_findings": total,
        "severity_summary": {
            "critical": critical,
            "high": high,
            "medium": medium,
            "low": low,
            "info": info
        }
    }


from bson import ObjectId
from fastapi import HTTPException

scans_collection = database["scans"]


@router.get("/scan/{scan_id}")
def get_scan_severity_summary(scan_id: str):

    if not ObjectId.is_valid(scan_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid scan ID"
        )

    scan = scans_collection.find_one(
        {"_id": ObjectId(scan_id)}
    )

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    summary = {}

    for severity in ["critical", "high", "medium", "low", "info"]:
        summary[severity] = findings_collection.count_documents({
            "scan_id": scan_id,
            "severity": severity
        })

    return {
        "scan_id": scan_id,
        "total_findings": sum(summary.values()),
        "severity_summary": summary
    }


@router.get("/targets")
def get_target_statistics():

    total = targets_collection.count_documents({})

    active = targets_collection.count_documents(
        {"is_active": True}
    )

    inactive = targets_collection.count_documents(
        {"is_active": False}
    )

    ip_count = targets_collection.count_documents(
        {"target_type": "ip"}
    )

    domain_count = targets_collection.count_documents(
        {"target_type": "domain"}
    )

    url_count = targets_collection.count_documents(
        {"target_type": "url"}
    )

    return {
        "total_targets": total,
        "active_targets": active,
        "inactive_targets": inactive,
        "target_types": {
            "ip": ip_count,
            "domain": domain_count,
            "url": url_count
        }
    }


@router.get("/scans")
def get_scan_statistics():

    total = scans_collection.count_documents({})

    completed = scans_collection.count_documents(
        {"status": "completed"}
    )

    pending = scans_collection.count_documents(
        {"status": "pending"}
    )

    running = scans_collection.count_documents(
        {"status": "running"}
    )

    failed = scans_collection.count_documents(
        {"status": "failed"}
    )

    quick = scans_collection.count_documents(
        {"scan_type": "quick"}
    )

    full = scans_collection.count_documents(
        {"scan_type": "full"}
    )

    custom = scans_collection.count_documents(
        {"scan_type": "custom"}
    )

    return {
        "total_scans": total,
        "status_summary": {
            "completed": completed,
            "pending": pending,
            "running": running,
            "failed": failed
        },
        "scan_types": {
            "quick": quick,
            "full": full,
            "custom": custom
        }
    }



@router.get("/overview")
def get_dashboard_overview():

    return {
        "targets": {
            "total": targets_collection.count_documents({}),
            "active": targets_collection.count_documents(
                {"is_active": True}
            )
        },
        "scans": {
            "total": scans_collection.count_documents({}),
            "completed": scans_collection.count_documents(
                {"status": "completed"}
            ),
            "pending": scans_collection.count_documents(
                {"status": "pending"}
            )
        },
        "findings": {
            "total": findings_collection.count_documents({}),
            "critical": findings_collection.count_documents(
                {"severity": "critical"}
            ),
            "high": findings_collection.count_documents(
                {"severity": "high"}
            ),
            "medium": findings_collection.count_documents(
                {"severity": "medium"}
            ),
            "low": findings_collection.count_documents(
                {"severity": "low"}
            ),
            "info": findings_collection.count_documents(
                {"severity": "info"}
            )
        }
    }

@router.get("/findings")
def get_findings_statistics():

    total = findings_collection.count_documents({})

    severity_summary = {}

    for severity in ["critical", "high", "medium", "low", "info"]:

        severity_summary[severity] = findings_collection.count_documents(
            {"severity": severity}
        )

    return {
        "total_findings": total,
        "severity_summary": severity_summary
    }