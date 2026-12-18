from fastapi import APIRouter, Depends

from app.core.errores import RESPUESTAS_ERROR
from app.procesos.auth.dependencias import UsuarioSesion, exigir_gestion
from . import models, service

router = APIRouter(dependencies=[Depends(exigir_gestion)], responses=RESPUESTAS_ERROR)


@router.get("", response_model=models.ListaGanadoresResponse, summary="Listar los ganadores")
async def listar_ganadores(incluir_bonos: bool = True):
    """Con incluir_bonos=false solo salen los premios que pasan por aprobación: monetarios y físicos."""
    return await service.listar_ganadores(incluir_bonos)


@router.get("/{ganador_id}", response_model=models.GanadorResponse, summary="Obtener un ganador")
async def obtener_ganador(ganador_id: int):
    return await service.obtener_ganador(ganador_id)


@router.post("/{ganador_id}/aprobar", response_model=models.OperacionExitosaResponse, summary="Aprobar un premio")
async def aprobar_ganador(ganador_id: int, datos: models.AprobarGanadorRequest, usuario: UsuarioSesion):
    """El ganador debe estar 'en_proceso'; los premios monetarios exigen el valor."""
    return await service.aprobar_ganador(ganador_id, datos, usuario.usuario_id)


@router.post("/{ganador_id}/pagar", response_model=models.OperacionExitosaResponse, summary="Registrar un pago")
async def pagar_ganador(ganador_id: int, datos: models.PagarGanadorRequest, usuario: UsuarioSesion):
    """El ganador debe estar 'aprobado'; aplica a premios monetarios y físicos."""
    return await service.pagar_ganador(ganador_id, datos, usuario.usuario_id)
