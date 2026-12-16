from fastapi import APIRouter, Depends, status

from app.core.errores import RESPUESTAS_ERROR
from app.procesos.auth.dependencias import UsuarioSesion, exigir_gestion
from . import models, service

router = APIRouter(dependencies=[Depends(exigir_gestion)], responses=RESPUESTAS_ERROR)


@router.post("", response_model=models.PremioResponse, status_code=status.HTTP_201_CREATED, summary="Crear un premio")
async def crear_premio(datos: models.PremioCreate):
    return await service.crear_premio(datos)


@router.get("", response_model=models.ListaPremiosResponse, summary="Listar todos los premios")
async def listar_premios():
    """Cada premio indica cuántos se entregaron, cuántos sorteos lo usan y si se puede eliminar."""
    return await service.listar_premios()


@router.post("/{premio_id}/cantidad", response_model=models.PremioResponse, summary="Añadir o quitar unidades")
async def ajustar_cantidad(premio_id: int, datos: models.AjusteCantidad, usuario: UsuarioSesion):
    """Solo se quitan unidades disponibles: las que están en sorteos o ya se entregaron no se tocan."""
    return await service.ajustar_cantidad(premio_id, datos.cantidad, usuario.usuario_id)


@router.delete("/{premio_id}", response_model=models.PremioEliminadoResponse, summary="Eliminar un premio")
async def eliminar_premio(premio_id: int):
    """No se permite si algún sorteo lo usa."""
    return await service.eliminar_premio(premio_id)
