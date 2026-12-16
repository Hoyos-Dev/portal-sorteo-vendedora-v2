from fastapi import APIRouter

from .auth.router import router as router_autenticacion
from .bases_participantes.router import router as router_bases_participantes
from .estadisticas.router import router as router_estadisticas
from .ganadores.router import router as router_ganadores
from .premios.router import router as router_premios
from .sorteos.router import router as router_sorteos

router_api = APIRouter()
router_api.include_router(router_autenticacion, prefix="/auth", tags=["Autenticación"])
router_api.include_router(router_sorteos, prefix="/sorteos", tags=["Sorteos"])
router_api.include_router(router_premios, prefix="/premios", tags=["Premios"])
router_api.include_router(router_ganadores, prefix="/ganadores", tags=["Ganadores"])
router_api.include_router(router_estadisticas, prefix="/estadisticas", tags=["Estadísticas"])
router_api.include_router(router_bases_participantes, prefix="/bases-participantes", tags=["Bases de Participantes"])
