from fastapi import APIRouter, Depends

from app.core.errores import RESPUESTAS_ERROR
from app.procesos.auth.dependencias import obtener_usuario_sesion
from . import models, service

router = APIRouter(dependencies=[Depends(obtener_usuario_sesion)], responses=RESPUESTAS_ERROR)


@router.get("/globales", response_model=models.EstadisticasGlobalesResponse, summary="Estadísticas globales")
async def obtener_estadisticas_globales():
    """Totales de participantes, sorteos, ganadores por estado, premios disponibles y valor pagado."""
    return await service.obtener_estadisticas_globales()
