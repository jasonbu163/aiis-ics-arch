"""维保外部接口凭据校验及按记录类型授权。"""
import hashlib
import hmac
from typing import Literal

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, ValidationError

from app.maintenance.schemas.records import RecordType
from pydantic_settings import BaseSettings, SettingsConfigDict
from settings import resolve_env_file


machine_bearer = HTTPBearer(auto_error=False, scheme_name="MaintenanceMachineBearer")


class MachineGrant(BaseModel):
    source: str = Field(pattern=r"^[a-zA-Z0-9._-]{1,64}$")
    read: set[RecordType] = Field(default_factory=set)
    create: set[RecordType] = Field(default_factory=set)


class MaintenanceSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=resolve_env_file(), case_sensitive=True, extra="ignore")
    MAINTENANCE_MACHINE_GRANTS: dict[str, dict] = Field(default_factory=dict, repr=False)


settings = MaintenanceSettings()


async def machine_grant(credentials: HTTPAuthorizationCredentials | None = Depends(machine_bearer)):
    if credentials is not None:
        digest = hashlib.sha256(credentials.credentials.encode("utf-8")).hexdigest()
        for key, raw in settings.MAINTENANCE_MACHINE_GRANTS.items():
            if not key.isascii() or not hmac.compare_digest(digest, key):
                continue
            try:
                grant = MachineGrant.model_validate(raw)
            except ValidationError:
                break
            if grant.source != "web":
                return grant
    raise HTTPException(401, "Invalid maintenance credentials", headers={"WWW-Authenticate": "Bearer"})


def authorize(grant: MachineGrant, record_type: RecordType, operation: Literal["read", "create", "config"]):
    allowed = (grant.read | grant.create) if operation == "config" else getattr(grant, operation)
    if record_type not in allowed:
        raise HTTPException(403, "Maintenance scope denied")
