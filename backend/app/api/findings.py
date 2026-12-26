
from fastapi import APIRouter, HTTPException
from bson import ObjectId

from backend.app.core.database import database
from backend.app.models.finding import FindingModel
from fastapi import Query

router = APIRouter(prefix="/findings", tags=["Findings"])

findings_collection = database["findings"]
scans_collection = database["scans"]


@router.post("/")
def create_finding(finding: FindingModel):

    if not ObjectId.is_valid(finding.scan_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid scan ID"
        )

    scan = scans_collection.find_one(
        {"_id": ObjectId(finding.scan_id)}
    )

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    finding_data = finding.model_dump()

    result = findings_collection.insert_one(finding_data)

    scans_collection.update_one(
        {"_id": ObjectId(finding.scan_id)},
        {"$inc": {"total_findings": 1}}
    )

    return {
        "message": "Finding created successfully",
        "finding_id": str(result.inserted_id)
    }



@router.get("/")
def get_findings(severity: str = None):

    query = {}

    if severity:
        allowed_severities = [
            "critical", "high", "medium", "low", "info"
        ]

        if severity.lower() not in allowed_severities:
            raise HTTPException(
                status_code=400,
                detail="Invalid severity level"
            )

        query["severity"] = severity.lower()

    findings = list(findings_collection.find(query))

    for finding in findings:
        finding["_id"] = str(finding["_id"])

    return findings



@router.get("/scan/{scan_id}")
def get_findings_by_scan(scan_id: str):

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

    findings = list(
        findings_collection.find(
            {"scan_id": scan_id}
        )
    )

    for finding in findings:
        finding["_id"] = str(finding["_id"])

    return findings


@router.get("/search")
def search_findings(keyword: str = Query(..., min_length=2)):

    query = {
        "$or": [
            {"title": {"$regex": keyword, "$options": "i"}},
            {"cve_id": {"$regex": keyword, "$options": "i"}},
            {"affected_service": {"$regex": keyword, "$options": "i"}}
        ]
    }

    findings = list(findings_collection.find(query))

    for finding in findings:
        finding["_id"] = str(finding["_id"])

    return findings


@router.get("/{finding_id}")
def get_finding(finding_id: str):

    if not ObjectId.is_valid(finding_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid finding ID"
        )

    finding = findings_collection.find_one(
        {"_id": ObjectId(finding_id)}
    )

    if not finding:
        raise HTTPException(
            status_code=404,
            detail="Finding not found"
        )

    finding["_id"] = str(finding["_id"])

    return finding



@router.delete("/{finding_id}")
def delete_finding(finding_id: str):

    if not ObjectId.is_valid(finding_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid finding ID"
        )

    finding = findings_collection.find_one(
        {"_id": ObjectId(finding_id)}
    )

    if not finding:
        raise HTTPException(
            status_code=404,
            detail="Finding not found"
        )

    findings_collection.delete_one(
        {"_id": ObjectId(finding_id)}
    )

    scans_collection.update_one(
        {"_id": ObjectId(finding["scan_id"])},
        {"$inc": {"total_findings": -1}}
    )

    return {
        "message": "Finding deleted successfully",
        "finding_id": finding_id
    }



@router.put("/{finding_id}")
def update_finding(finding_id: str, update_data: dict):

    if not ObjectId.is_valid(finding_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid finding ID"
        )

    finding = findings_collection.find_one(
        {"_id": ObjectId(finding_id)}
    )

    if not finding:
        raise HTTPException(
            status_code=404,
            detail="Finding not found"
        )

    allowed_fields = [
        "title",
        "description",
        "severity",
        "affected_service",
        "port",
        "cve_id",
        "remediation"
    ]

    filtered_data = {
        key: value
        for key, value in update_data.items()
        if key in allowed_fields
    }

    if not filtered_data:
        raise HTTPException(
            status_code=400,
            detail="No valid fields provided"
        )

    if "severity" in filtered_data:
        if filtered_data["severity"] not in [
            "critical", "high", "medium", "low", "info"
        ]:
            raise HTTPException(
                status_code=400,
                detail="Invalid severity level"
            )

    findings_collection.update_one(
        {"_id": ObjectId(finding_id)},
        {"$set": filtered_data}
    )

    return {
        "message": "Finding updated successfully",
        "finding_id": finding_id,
        "updated_fields": filtered_data
    }
