"""ORM models. Keep this file as the single registry imported by Alembic."""

from datetime import datetime

from sqlalchemy import JSON, Index, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from db.base import Base
import uuid


class ScanRun(Base):
    """A single cryptographic scan against a target. One row per /scan invocation."""

    __tablename__ = "scan_runs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    target:       Mapped[str]      = mapped_column(String(512), index=True)
    organization: Mapped[str]      = mapped_column(String(256), index=True)
    risk_score:   Mapped[int]
    risk_label:   Mapped[str]      = mapped_column(String(128))
    reachable:    Mapped[bool]
    findings_count: Mapped[int]    = mapped_column(default=0)
    raw_report:   Mapped[dict]     = mapped_column(JSON)

    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now(),
        nullable=False,
    )

    __table_args__ = (
        Index("ix_scan_runs_org_created_at", "organization", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<ScanRun {self.target} risk={self.risk_score}>"
