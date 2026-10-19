from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select, update
from app.models.persona import Persona

DEFAULT_PERSONAS_SEED = [
    {
        "name": "Academic",
        "description": "Formal, rigorous, polite, scholarly academic correspondence.",
        "tone": "formal",
        "language": "vi",
        "greeting_style": "Kính gửi Thầy/Cô / Quý đồng nghiệp,",
        "closing_style": "Trân trọng,\n[Tên của bạn]",
        "is_default": False,
    },
    {
        "name": "Business",
        "description": "Professional, direct, clear, actionable business communication.",
        "tone": "professional",
        "language": "vi",
        "greeting_style": "Chào Anh/Chị,",
        "closing_style": "Trân trọng cảm ơn,\n[Tên của bạn]",
        "is_default": True,
    },
    {
        "name": "Internal",
        "description": "Friendly, collaborative, concise communication for teammates.",
        "tone": "friendly",
        "language": "vi",
        "greeting_style": "Chào cả nhà / Chào bạn,",
        "closing_style": "Chúc một ngày làm việc hiệu quả!\n[Tên của bạn]",
        "is_default": False,
    },
    {
        "name": "Personal",
        "description": "Casual, warm, natural tone for personal discussions.",
        "tone": "casual",
        "language": "vi",
        "greeting_style": "Chào bạn,",
        "closing_style": "Thân mến,\n[Tên của bạn]",
        "is_default": False,
    },
]

class PersonaRepository:
    def get_by_id(self, db: Session, persona_id: int) -> Optional[Persona]:
        return db.query(Persona).filter(Persona.id == persona_id).first()

    def get_by_id_and_user(self, db: Session, persona_id: int, user_id: int) -> Optional[Persona]:
        return db.query(Persona).filter(
            Persona.id == persona_id,
            Persona.user_id == user_id
        ).first()

    def list_by_user(self, db: Session, user_id: int) -> List[Persona]:
        personas = db.query(Persona).filter(Persona.user_id == user_id).order_by(Persona.id.asc()).all()
        if not personas:
            personas = self.seed_default_personas(db, user_id)
        return personas

    def get_default_by_user(self, db: Session, user_id: int) -> Optional[Persona]:
        persona = db.query(Persona).filter(
            Persona.user_id == user_id,
            Persona.is_default == True
        ).first()
        if not persona:
            personas = self.list_by_user(db, user_id)
            for p in personas:
                if p.is_default:
                    return p
            return personas[0] if personas else None
        return persona

    def create(self, db: Session, persona: Persona) -> Persona:
        if persona.is_default:
            # Unset any existing default for this user
            db.query(Persona).filter(
                Persona.user_id == persona.user_id,
                Persona.is_default == True
            ).update({"is_default": False})
        db.add(persona)
        db.commit()
        db.refresh(persona)
        return persona

    def update(self, db: Session, persona: Persona) -> Persona:
        if persona.is_default:
            # Unset any other default for this user
            db.query(Persona).filter(
                Persona.user_id == persona.user_id,
                Persona.id != persona.id,
                Persona.is_default == True
            ).update({"is_default": False})
        db.commit()
        db.refresh(persona)
        return persona

    def delete(self, db: Session, persona: Persona) -> None:
        db.delete(persona)
        db.commit()

    def set_default(self, db: Session, user_id: int, persona_id: int) -> Optional[Persona]:
        target = self.get_by_id_and_user(db, persona_id, user_id)
        if not target:
            return None
        db.query(Persona).filter(
            Persona.user_id == user_id
        ).update({"is_default": False})
        target.is_default = True
        db.commit()
        db.refresh(target)
        return target

    def seed_default_personas(self, db: Session, user_id: int) -> List[Persona]:
        """Seeds the 4 standard personas for a user if they have none."""
        created = []
        for pdata in DEFAULT_PERSONAS_SEED:
            persona = Persona(
                user_id=user_id,
                name=pdata["name"],
                description=pdata["description"],
                tone=pdata["tone"],
                language=pdata["language"],
                greeting_style=pdata["greeting_style"],
                closing_style=pdata["closing_style"],
                is_default=pdata["is_default"],
            )
            db.add(persona)
            created.append(persona)
        db.commit()
        for p in created:
            db.refresh(p)
        return created
