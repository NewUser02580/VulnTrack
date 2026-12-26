
from fastapi import APIRouter, HTTPException, Query
from bson import ObjectId
from datetime import datetime, timezone

from backend.app.core.database import database
from backend.app.models.finding import FindingModel
from backend.app.models.scan import ScanModel
from backend.app.scanners.nmap_scanner import run_nmap_scan
from backend.app.scanners.nuclei_scanner import (
    run_nuclei_scan,
    normalize_nuclei_finding
)

router = APIRouter(prefix="/scans", tags=["Scans"])

scans_collection = database["scans"]
targets_collection = database["targets"]
findings_collection = database["findings"]
services_collection = database["services"]

def serialize_scan(scan: dict):

    scan["_id"] = str(scan["_id"])

    # Use overall_status as the authoritative status
    overall_status = scan.get(
        "overall_status",
        scan.get("status", "pending")
    )

    scan["overall_status"] = overall_status

    # Keep status temporarily for backward compatibility
    scan["status"] = overall_status

    return scan

@router.post("/")
def create_scan(scan: ScanModel):

    if not ObjectId.is_valid(scan.target_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid target ID"
        )

    target = targets_collection.find_one(
        {"_id": ObjectId(scan.target_id)}
    )

    if not target:
        raise HTTPException(
            status_code=404,
            detail="Target not found"
        )

    scan_data = scan.model_dump()

    # Initialize scan execution statuses
    scan_data["status"] = "pending"
    scan_data["nmap_status"] = "pending"
    scan_data["nuclei_status"] = "pending"
    scan_data["overall_status"] = "pending"

    scan_data["started_at"] = None
    scan_data["completed_at"] = None
    scan_data["total_findings"] = 0

    scan_data["created_at"] = datetime.now(timezone.utc)

    result = scans_collection.insert_one(scan_data)

    return {
        "message": "Scan created successfully",
        "scan_id": str(result.inserted_id),
        "scan": {
            **scan_data,
            "_id": str(result.inserted_id)
        }
    }



@router.get("/")
def get_scans(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    total = scans_collection.count_documents({})

    scans = list(
        scans_collection.find()
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "scans": [
            serialize_scan(scan)
            for scan in scans
        ]
    }


@router.patch("/{scan_id}/status")
def update_scan_status(scan_id: str, status: str):

    if not ObjectId.is_valid(scan_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid scan ID"
        )

    allowed_statuses = [
        "pending", "running", "completed", "failed"
    ]

    if status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid scan status"
        )

    update_data = {
        "status": status,
        "overall_status": status
    }

    if status == "running":
        update_data["started_at"] = datetime.now(timezone.utc)
        update_data["completed_at"] = None

    if status in ["completed", "failed"]:
        update_data["completed_at"] = datetime.now(timezone.utc)

    result = scans_collection.update_one(
        {"_id": ObjectId(scan_id)},
        {"$set": update_data}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    return {
        "message": "Scan status updated successfully",
        "scan_id": scan_id,
        "status": status
    }


@router.get("/target/{target_id}")
def get_scans_by_target(target_id: str):

    if not ObjectId.is_valid(target_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid target ID"
        )

    target = targets_collection.find_one(
        {"_id": ObjectId(target_id)}
    )

    if not target:
        raise HTTPException(
            status_code=404,
            detail="Target not found"
        )

    scans = list(
        scans_collection.find(
            {"target_id": target_id}
        )
    )
    return [
        serialize_scan(scan)
        for scan in scans
    ]


@router.delete("/{scan_id}")
def delete_scan(scan_id: str):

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

    findings_collection.delete_many(
        {"scan_id": scan_id}
    )

    services_collection.delete_many(
        {"scan_id": scan_id}
    )

    scans_collection.delete_one(
        {"_id": ObjectId(scan_id)}
    )

    return {
        "message": "Scan, associated findings, and services deleted successfully",
        "scan_id": scan_id
    }


@router.get("/search")
def search_scans(
    status: str = None,
    scan_type: str = None
):

    query = {}

    if status:
        allowed_statuses = [
            "pending", "running", "completed", "failed"
        ]

        if status not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid scan status"
            )

        query["overall_status"] = status

    if scan_type:
        allowed_types = ["quick", "full", "custom"]

        if scan_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail="Invalid scan type"
            )

        query["scan_type"] = scan_type

    scans = list(scans_collection.find(query))

    return [
        serialize_scan(scan)
        for scan in scans
    ]


@router.get("/{scan_id}")
def get_scan(scan_id: str):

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
    return serialize_scan(scan)



@router.post("/{scan_id}/run")
def run_scan(scan_id: str):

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

    if scan.get("status") == "running":
        raise HTTPException(
            status_code=409,
            detail="Scan is already running"
        )

    if scan.get("status") == "completed":
        raise HTTPException(
            status_code=409,
            detail="Scan is already completed"
        )

    target = targets_collection.find_one(
        {"_id": ObjectId(scan["target_id"])}
    )

    if not target:
        raise HTTPException(
            status_code=404,
            detail="Target not found"
        )

    if not target.get("is_active", False):
        raise HTTPException(
            status_code=403,
            detail="Target is inactive"
        )

    if not target.get("authorized", False):
        raise HTTPException(
            status_code=403,
            detail="Target is not authorized for scanning"
        )

    # Atomically claim the scan
    claim_result = scans_collection.update_one(
        {
            "_id": ObjectId(scan_id),
            "status": {"$in": ["pending", "failed"]}
        },
        {
            "$set": {
                "status": "running",
                "nmap_status": "running",
                "overall_status": "running",
                "started_at": datetime.now(timezone.utc),
                "completed_at": None
            },
            "$unset": {
                "error_message": "",
                "nmap_results": ""
            }
        }
    )

    if claim_result.matched_count == 0:

        latest_scan = scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        if not latest_scan:
            raise HTTPException(
                status_code=404,
                detail="Scan not found"
            )

        raise HTTPException(
            status_code=409,
            detail=f"Scan cannot be started. Current status: {latest_scan.get('status')}"
        )

    try:

        scan_results = run_nmap_scan(target["target"])

        discovered_services = []

        for service in scan_results["results"]:

            service_record = {
                **service,
                "scan_id": scan_id
            }

            discovered_services.append(service_record)

        services_collection.delete_many(
            {"scan_id": scan_id}
        )

        if discovered_services:
            services_collection.insert_many(
                discovered_services
            )


        latest_scan = scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        nuclei_status = latest_scan.get("nuclei_status", "pending")

        if nuclei_status == "running":
            overall_status = "running"
        elif nuclei_status == "failed":
            overall_status = "failed"
        else:
            overall_status = "completed"

        scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {
                "$set": {
                    "status": "completed",
                    "nmap_status": "completed",
                    "overall_status": overall_status,
                    "completed_at": datetime.now(timezone.utc),
                    "nmap_results": scan_results
                },
                "$unset": {
                    "error_message": ""
                }
            }
        )


        return {
            "message": "Nmap scan completed successfully",
            "scan_id": scan_id,
            "nmap_status": "completed",
            "overall_status": "completed",
            "results": scan_results
        }


    except Exception as error:

        services_collection.delete_many(
            {"scan_id": scan_id}
        )

        latest_scan = scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        nuclei_status = latest_scan.get(
            "nuclei_status", "pending"
        )

        overall_status = (
            "running" if nuclei_status == "running"
            else "failed"
        )

        scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {
                "$set": {
                    "status": "failed",
                    "nmap_status": "failed",
                    "overall_status": overall_status,
                    "completed_at": datetime.now(timezone.utc),
                    "error_message": str(error)
                },
                "$unset": {
                    "nmap_results": ""
                }
            }
        )

        raise HTTPException(
            status_code=500,
            detail=f"Nmap scan failed: {str(error)}"
        )



@router.post("/{scan_id}/run-nuclei")
def run_nuclei_scan_for_scan(scan_id: str):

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

    if scan.get("nuclei_status") == "running":
        raise HTTPException(
            status_code=409,
            detail="Nuclei scan is already running"
        )

    target = targets_collection.find_one(
        {"_id": ObjectId(scan["target_id"])}
    )

    if not target:
        raise HTTPException(
            status_code=404,
            detail="Target not found"
        )

    if not target.get("is_active", False):
        raise HTTPException(
            status_code=403,
            detail="Target is inactive"
        )

    if not target.get("authorized", False):
        raise HTTPException(
            status_code=403,
            detail="Target is not authorized for scanning"
        )

    # Atomically claim Nuclei scan
    claim_result = scans_collection.update_one(
        {
            "_id": ObjectId(scan_id),
            "nuclei_status": {"$ne": "running"}
        },
        {
            "$set": {
                "nuclei_status": "running",
                "overall_status": "running",
                "nuclei_started_at": datetime.now(timezone.utc),
                "nuclei_completed_at": None
            },
            "$unset": {
                "nuclei_error": "",
                "nuclei_results": ""
            }
        }
    )

    if claim_result.matched_count == 0:
        raise HTTPException(
            status_code=409,
            detail="Nuclei scan is already running"
        )

    try:

        nuclei_results = run_nuclei_scan(target["target"])

        normalized_findings = []

        for finding in nuclei_results["findings"]:

            finding_data = normalize_nuclei_finding(
                finding,
                scan_id
            )

            validated_finding = FindingModel(**finding_data)

            finding_record = validated_finding.model_dump()
            finding_record["source"] = "nuclei"

            normalized_findings.append(finding_record)

        # Remove previous Nuclei findings
        findings_collection.delete_many({
            "scan_id": scan_id,
            "source": "nuclei"
        })

        # Insert new Nuclei findings
        if normalized_findings:
            findings_collection.insert_many(normalized_findings)

        total_findings = findings_collection.count_documents({
            "scan_id": scan_id
        })

        # Read current Nmap status
        latest_scan = scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        nmap_status = latest_scan.get("nmap_status", "pending")

        if nmap_status == "running":
            overall_status = "running"
        elif nmap_status == "failed":
            overall_status = "failed"
        else:
            overall_status = "completed"

        # Update Nuclei and overall status
        scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {
                "$set": {
                    "nuclei_status": "completed",
                    "overall_status": overall_status,
                    "nuclei_completed_at": datetime.now(timezone.utc),
                    "nuclei_results": nuclei_results,
                    "total_findings": total_findings
                },
                "$unset": {
                    "nuclei_error": ""
                }
            }
        )

        response_findings = []

        for finding in normalized_findings:

            finding_copy = finding.copy()

            if "_id" in finding_copy:
                finding_copy["_id"] = str(finding_copy["_id"])

            response_findings.append(finding_copy)

        return {
            "message": "Nuclei scan completed successfully",
            "scan_id": scan_id,
            "target": target["target"],
            "nuclei_status": "completed",
            "overall_status": overall_status,
            "total_findings": len(response_findings),
            "findings": response_findings
        }

    except Exception as error:

        latest_scan = scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        nmap_status = latest_scan.get("nmap_status", "pending")

        overall_status = (
            "running" if nmap_status == "running"
            else "failed"
        )

        scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {
                "$set": {
                    "nuclei_status": "failed",
                    "overall_status": overall_status,
                    "nuclei_completed_at": datetime.now(timezone.utc),
                    "nuclei_error": str(error)
                },
                "$unset": {
                    "nuclei_results": ""
                }
            }
        )

        raise HTTPException(
            status_code=500,
            detail=f"Nuclei scan failed: {str(error)}"
        )
