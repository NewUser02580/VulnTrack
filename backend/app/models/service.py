from datetime import datetime, timezone
from pydantic import BaseModel, Field
from typing import Optional


class ServiceModel(BaseModel):

    scan_id: str
    host: str
    protocol: str = Field(..., pattern="^(tcp|udp)$")
    port: int = Field(..., ge=1, le=65535)
    state: str = Field(..., pattern="^(open|closed|filtered|unfiltered)$")

    service: Optional[str] = None
    product: Optional[str] = None
    version: Optional[str] = None

    discovered_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )