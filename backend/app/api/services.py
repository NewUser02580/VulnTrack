from fastapi import APIRouter, HTTPException
from bson import ObjectId

from backend.app.core.database import database

router = APIRouter(
    prefix="/services",
    tags=["Services"]
)

services_collection = database["services"]


@router.get("/")
def get_services():

    services = list(services_collection.find())

    for service in services:
        service["_id"] = str(service["_id"])

    return services


@router.get("/scan/{scan_id}")
def get_services_by_scan(scan_id: str):

    if not ObjectId.is_valid(scan_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid scan ID"
        )

    services = list(
        services_collection.find({"scan_id": scan_id})
    )

    for service in services:
        service["_id"] = str(service["_id"])

    return services

@router.get("/search")
def search_services(
    port: int = None,
    protocol: str = None,
    service: str = None,
    state: str = None
):

    query = {}

    if port is not None:
        query["port"] = port

    if protocol:
        query["protocol"] = protocol

    if service:
        query["service"] = {
            "$regex": service,
            "$options": "i"
        }

    if state:
        query["state"] = state

    services = list(
        services_collection.find(query)
    )

    for item in services:
        item["_id"] = str(item["_id"])

    return services

@router.get("/statistics")
def get_service_statistics():

    total_services = services_collection.count_documents({})

    open_services = services_collection.count_documents({
        "state": "open"
    })

    closed_services = services_collection.count_documents({
        "state": "closed"
    })

    filtered_services = services_collection.aggregate([
        {
            "$group": {
                "_id": "$protocol",
                "count": {"$sum": 1}
            }
        }
    ])

    protocol_summary = {}

    for item in filtered_services:
        protocol_summary[item["_id"]] = item["count"]

    return {
        "total_services": total_services,
        "open_services": open_services,
        "closed_services": closed_services,
        "protocol_summary": protocol_summary
    }

@router.get("/statistics/scan/{scan_id}")
def get_scan_service_statistics(scan_id: str):

    if not ObjectId.is_valid(scan_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid scan ID"
        )

    scan_services = list(
        services_collection.find({
            "scan_id": scan_id
        })
    )

    if not scan_services:
        return {
            "scan_id": scan_id,
            "total_services": 0,
            "open_services": 0,
            "closed_services": 0,
            "protocol_summary": {}
        }

    total_services = len(scan_services)

    open_services = sum(
        1 for item in scan_services
        if item.get("state") == "open"
    )

    closed_services = sum(
        1 for item in scan_services
        if item.get("state") == "closed"
    )

    protocol_summary = {}

    for item in scan_services:
        protocol = item.get("protocol", "unknown")

        protocol_summary[protocol] = (
            protocol_summary.get(protocol, 0) + 1
        )

    return {
        "scan_id": scan_id,
        "total_services": total_services,
        "open_services": open_services,
        "closed_services": closed_services,
        "protocol_summary": protocol_summary
    }

@router.delete("/{service_id}")
def delete_service(service_id: str):

    if not ObjectId.is_valid(service_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid service ID"
        )

    result = services_collection.delete_one({
        "_id": ObjectId(service_id)
    })

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Service not found"
        )

    return {
        "message": "Service deleted successfully",
        "service_id": service_id
    }

@router.put("/{service_id}")
def update_service(service_id: str, update_data: dict):

    if not ObjectId.is_valid(service_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid service ID"
        )

    allowed_fields = [
        "service",
        "product",
        "version",
        "state",
        "port",
        "protocol"
    ]

    update_fields = {
        key: value
        for key, value in update_data.items()
        if key in allowed_fields
    }

    if not update_fields:
        raise HTTPException(
            status_code=400,
            detail="No valid fields provided"
        )

    result = services_collection.update_one(
        {"_id": ObjectId(service_id)},
        {"$set": update_fields}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Service not found"
        )

    return {
        "message": "Service updated successfully",
        "service_id": service_id,
        "updated_fields": update_fields
    }


@router.get("/{service_id}")
def get_service(service_id: str):

    if not ObjectId.is_valid(service_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid service ID"
        )

    service = services_collection.find_one({
        "_id": ObjectId(service_id)
    })

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Service not found"
        )

    service["_id"] = str(service["_id"])

    return service
