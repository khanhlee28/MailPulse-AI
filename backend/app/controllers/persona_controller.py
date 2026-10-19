from typing import List
from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.user import User
from app.api.deps import get_current_user
from app.schemas.persona import (
    PersonaCreateRequest,
    PersonaUpdateRequest,
    PersonaResponse
)
from app.services.persona_service import PersonaService

router = APIRouter(prefix="/personas", tags=["Personas"])
persona_service = PersonaService()

def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

@router.get("", response_model=List[PersonaResponse])
def list_personas(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all personas for the current user (seeds standard 4 if none exist)."""
    return persona_service.list_personas(db, current_user.id)

@router.post("", response_model=PersonaResponse, status_code=status.HTTP_201_CREATED)
def create_persona(
    req: PersonaCreateRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new persona for the current user."""
    ip = get_client_ip(request)
    return persona_service.create_persona(db, current_user.id, req, client_ip=ip)

@router.put("/{persona_id}", response_model=PersonaResponse)
def update_persona(
    persona_id: int,
    req: PersonaUpdateRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an existing persona owned by the current user."""
    ip = get_client_ip(request)
    return persona_service.update_persona(db, current_user.id, persona_id, req, client_ip=ip)

@router.delete("/{persona_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_persona(
    persona_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a persona owned by the current user."""
    ip = get_client_ip(request)
    persona_service.delete_persona(db, current_user.id, persona_id, client_ip=ip)

@router.patch("/{persona_id}/default", response_model=PersonaResponse)
def set_default_persona(
    persona_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Set the specified persona as the user's default persona."""
    ip = get_client_ip(request)
    return persona_service.set_default_persona(db, current_user.id, persona_id, client_ip=ip)
