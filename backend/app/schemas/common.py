from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str


class ModuleStatusResponse(BaseModel):
    module: str
    stage_status: str
    ready_for_inference: bool
    required_external_services: list[str]
    notes: str
