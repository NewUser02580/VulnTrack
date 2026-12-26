
from fastapi import APIRouter
from datetime import datetime, timezone
from backend.app.core.database import database

router = APIRouter(prefix="/reports", tags=["Reports"])

scans_collection = database["scans"]
findings_collection = database["findings"]
targets_collection = database["targets"]
services_collection = database["services"]


@router.get("/summary")
def get_report_summary():
    total_scans = scans_collection.count_documents({})
    total_findings = findings_collection.count_documents({})
    total_targets = targets_collection.count_documents({})
    total_services = services_collection.count_documents({})

    severity_counts = {}

    for severity in ["critical", "high", "medium", "low", "info"]:
        severity_counts[severity] = findings_collection.count_documents(
            {"severity": severity}
        )

    return {
        "generated_at": datetime.now(timezone.utc),
        "total_scans": total_scans,
        "total_findings": total_findings,
        "total_targets": total_targets,
        "total_services": total_services,
        "severity_counts": severity_counts,
    }


@router.get("/scan/{scan_id}")
def get_scan_report(scan_id: str):
    from bson import ObjectId

    if not ObjectId.is_valid(scan_id):
        return {"error": "Invalid scan ID"}

    scan = scans_collection.find_one({"_id": ObjectId(scan_id)})

    if not scan:
        return {"error": "Scan not found"}

    findings = list(findings_collection.find({"scan_id": scan_id}))
    services = list(services_collection.find({"scan_id": scan_id}))

    for item in findings + services:
        item["_id"] = str(item["_id"])

    scan["_id"] = str(scan["_id"])

    return {
        "scan": scan,
        "findings": findings,
        "services": services,
        "total_findings": len(findings),
        "total_services": len(services),
    }
