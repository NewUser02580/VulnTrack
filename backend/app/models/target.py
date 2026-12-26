
from datetime import datetime, timezone
from pydantic import BaseModel, Field, HttpUrl
from typing import Optional


class TargetModel(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    target: str = Field(..., min_length=3, max_length=255)
    target_type: str = Field(..., pattern="^(ip|domain|url)$")
    description: Optional[str] = None
    is_active: bool = True
    authorized: bool = False
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
