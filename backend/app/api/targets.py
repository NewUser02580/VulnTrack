
from fastapi import APIRouter, HTTPException, Query
from bson import ObjectId
from backend.app.core.database import database
from backend.app.models.target import TargetModel

router = APIRouter(prefix="/targets", tags=["Targets"])

targets_collection = database["targets"]



@router.post("/")
def create_target(target: TargetModel):
    target_data = target.model_dump()

    result = targets_collection.insert_one(target_data)

    target_data["_id"] = str(result.inserted_id)

    return {
        "message": "Target registered successfully",
        "target_id": str(result.inserted_id),
        "target": target_data
    }



@router.get("/")
def get_targets():
    targets = list(targets_collection.find())

    for target in targets:
        target["_id"] = str(target["_id"])

    return targets



@router.delete("/{target_id}")
def delete_target(target_id: str):
    if not ObjectId.is_valid(target_id):
        raise HTTPException(status_code=400, detail="Invalid target ID")

    result = targets_collection.delete_one(
        {"_id": ObjectId(target_id)}
    )

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Target not found")

    return {"message": "Target deleted successfully"}


@router.patch("/{target_id}/status")
def update_target_status(target_id: str, is_active: bool):

    if not ObjectId.is_valid(target_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid target ID"
        )

    result = targets_collection.update_one(
        {"_id": ObjectId(target_id)},
        {"$set": {"is_active": is_active}}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Target not found"
        )

    return {
        "message": "Target status updated successfully",
        "target_id": target_id,
        "is_active": is_active
    }



@router.put("/{target_id}")
def update_target(target_id: str, update_data: dict):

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

    allowed_fields = [
        "name",
        "target",
        "target_type",
        "description",
        "authorized"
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

    if "target_type" in filtered_data:
        if filtered_data["target_type"] not in [
            "ip", "domain", "url"
        ]:
            raise HTTPException(
                status_code=400,
                detail="Invalid target type"
            )

    targets_collection.update_one(
        {"_id": ObjectId(target_id)},
        {"$set": filtered_data}
    )

    return {
        "message": "Target updated successfully",
        "target_id": target_id,
        "updated_fields": filtered_data
    }



@router.get("/search")
def search_targets(keyword: str = Query(..., min_length=2)):

    query = {
        "$or": [
            {"name": {"$regex": keyword, "$options": "i"}},
            {"target": {"$regex": keyword, "$options": "i"}},
            {"description": {"$regex": keyword, "$options": "i"}}
        ]
    }

    targets = list(targets_collection.find(query))

    for target in targets:
        target["_id"] = str(target["_id"])

    return targets


@router.get("/{target_id}")
def get_target(target_id: str):
    if not ObjectId.is_valid(target_id):
        raise HTTPException(status_code=400, detail="Invalid target ID")

    target = targets_collection.find_one(
        {"_id": ObjectId(target_id)}
    )

    if not target:
        raise HTTPException(status_code=404, detail="Target not found")

    target["_id"] = str(target["_id"])
    return target