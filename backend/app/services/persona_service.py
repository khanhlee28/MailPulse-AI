from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.persona import Persona
from app.repositories.persona_repository import PersonaRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.schemas.persona import PersonaCreateRequest, PersonaUpdateRequest

class PersonaService:
    def __init__(self):
        self.repo = PersonaRepository()
        self.audit_repo = AuditLogRepository()

    def list_personas(self, db: Session, user_id: int) -> List[Persona]:
        return self.repo.list_by_user(db, user_id)

    def get_persona(self, db: Session, persona_id: int, user_id: int) -> Persona:
        persona = self.repo.get_by_id_and_user(db, persona_id, user_id)
        if not persona:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Persona with ID {persona_id} not found."
            )
        return persona

    def create_persona(self, db: Session, user_id: int, req: PersonaCreateRequest, client_ip: str = None) -> Persona:
        persona = Persona(
            user_id=user_id,
            name=req.name.strip(),
            description=req.description,
            tone=req.tone.strip().lower(),
            language=req.language.strip().lower(),
            greeting_style=req.greeting_style,
            closing_style=req.closing_style,
            is_default=req.is_default,
        )
        created = self.repo.create(db, persona)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="PERSONA_CREATED",
            resource_type="persona",
            resource_id=str(created.id),
            ip_address=client_ip,
            details=f"Created persona '{created.name}' with tone '{created.tone}'"
        )
        return created

    def update_persona(self, db: Session, user_id: int, persona_id: int, req: PersonaUpdateRequest, client_ip: str = None) -> Persona:
        persona = self.get_persona(db, persona_id, user_id)
        
        if req.name is not None:
            persona.name = req.name.strip()
        if req.description is not None:
            persona.description = req.description
        if req.tone is not None:
            persona.tone = req.tone.strip().lower()
        if req.language is not None:
            persona.language = req.language.strip().lower()
        if req.greeting_style is not None:
            persona.greeting_style = req.greeting_style
        if req.closing_style is not None:
            persona.closing_style = req.closing_style
        if req.is_default is not None:
            persona.is_default = req.is_default

        updated = self.repo.update(db, persona)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="PERSONA_UPDATED",
            resource_type="persona",
            resource_id=str(updated.id),
            ip_address=client_ip,
            details=f"Updated persona '{updated.name}'"
        )
        return updated

    def delete_persona(self, db: Session, user_id: int, persona_id: int, client_ip: str = None) -> None:
        persona = self.get_persona(db, persona_id, user_id)
        name = persona.name
        self.repo.delete(db, persona)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="PERSONA_DELETED",
            resource_type="persona",
            resource_id=str(persona_id),
            ip_address=client_ip,
            details=f"Deleted persona '{name}'"
        )

    def set_default_persona(self, db: Session, user_id: int, persona_id: int, client_ip: str = None) -> Persona:
        persona = self.repo.set_default(db, user_id, persona_id)
        if not persona:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Persona with ID {persona_id} not found."
            )
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="PERSONA_UPDATED",
            resource_type="persona",
            resource_id=str(persona.id),
            ip_address=client_ip,
            details=f"Set persona '{persona.name}' as default"
        )
        return persona
