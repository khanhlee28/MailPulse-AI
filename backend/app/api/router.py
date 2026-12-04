from fastapi import APIRouter
from app.controllers.auth_controller import router as auth_router
from app.controllers.user_controller import router as user_router
from app.controllers.google_controller import router as google_router
from app.controllers.connected_account_controller import router as connected_account_router
from app.controllers.sync_controller import router as sync_router
from app.controllers.email_controller import router as email_router
from app.controllers.analysis_controller import router as analysis_router
from app.controllers.draft_controller import router as draft_router
from app.controllers.persona_controller import router as persona_router
from app.controllers.beta_controller import router as beta_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(user_router)
api_router.include_router(google_router)
api_router.include_router(connected_account_router)
api_router.include_router(sync_router)
api_router.include_router(email_router)
api_router.include_router(analysis_router)
api_router.include_router(draft_router)
api_router.include_router(persona_router)
api_router.include_router(beta_router)
