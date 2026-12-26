
from datetime import datetime, timezone
from pydantic import BaseModel, Field
from typing import Optional


class FindingModel(BaseModel):
    scan_id: str
    title: str = Field(..., min_length=3, max_length=200)
    description: str
    severity: str = Field(
        ...,
        pattern="^(critical|high|medium|low|info)$"
    )
    affected_service: Optional[str] = None
    port: Optional[int] = None
    cve_id: Optional[str] = None
    remediation: Optional[str] = None
    discovered_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
