from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class PersonaBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = None
    tone: str = Field(default="professional", max_length=50)
    language: str = Field(default="vi", max_length=20)
    greeting_style: Optional[str] = Field(default=None, max_length=100)
    closing_style: Optional[str] = Field(default=None, max_length=100)
    is_default: bool = False

class PersonaCreateRequest(PersonaBase):
    pass

class PersonaUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = None
    tone: Optional[str] = Field(default=None, max_length=50)
    language: Optional[str] = Field(default=None, max_length=20)
    greeting_style: Optional[str] = Field(default=None, max_length=100)
    closing_style: Optional[str] = Field(default=None, max_length=100)
    is_default: Optional[bool] = None

class PersonaResponse(PersonaBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
