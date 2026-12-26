
from datetime import datetime, timezone
from pydantic import BaseModel, Field
from typing import Optional


class ScanModel(BaseModel):
    target_id: str

    scan_type: str = Field(
        default="full",
        pattern="^(quick|full|custom)$"
    )

    status: str = Field(
        default="pending",
        pattern="^(pending|running|completed|failed)$"
    )

    nmap_status: str = Field(
        default="pending",
        pattern="^(pending|running|completed|failed|not_started)$"
    )

    nuclei_status: str = Field(
        default="pending",
        pattern="^(pending|running|completed|failed|not_started)$"
    )

    overall_status: str = Field(
        default="pending",
        pattern="^(pending|running|completed|failed)$"
    )

    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    total_findings: int = 0

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
