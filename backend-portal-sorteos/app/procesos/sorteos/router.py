from typing import Optional

from fastapi import APIRouter, Depends, status
from fastapi.responses import StreamingResponse

from app.core.errores import RESPUESTAS_ERROR
from app.procesos.auth.dependencias import UsuarioSesion, exigir_gestion, obtener_usuario_sesion
from . import juego, models, reportes, service

router = APIRouter(dependencies=[Depends(obtener_usuario_sesion)], responses=RESPUESTAS_ERROR)

# El rol que solo juega puede ver, jugar y quitar a un ganador ausente; lo demás lleva esto
GESTION = [Depends(exigir_gestion)]


# ---------- Administración ----------

@router.post(
    "",
    response_model=models.SorteoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Crear un sorteo",
    dependencies=GESTION
)
async def crear_sorteo(datos: models.SorteoCreate, usuario: UsuarioSesion):
    """Crea el sorteo activo y reserva en el almacén tantos premios como el máximo de ganadores."""
    return await service.crear_sorteo(datos, usuario.usuario_id)


@router.get("", response_model=models.ListaSorteosResponse, summary="Listar todos los sorteos")
async def listar_sorteos():
    return await service.listar_sorteos()


# Antes de /{sorteo_id}: si no, "pendientes" y "excluidos" se toman como un id
@router.get("/pendientes", response_model=models.ListaPendientesResponse, summary="Ganadores que faltan por recibir su premio")
async def listar_pendientes(sorteo_id: Optional[int] = None):
    """Sin aprobar, o aprobados y sin pagar. Con sorteo_id, solo los de ese sorteo (tecla L del juego)."""
    return await service.listar_pendientes(sorteo_id)


@router.get(
    "/excluidos",
    response_model=models.ListaExcluidosResponse,
    summary="Listar las personas excluidas",
    dependencies=GESTION
)
async def listar_excluidos():
    """Personas que se quitaron como ganadoras, en todos los sorteos."""
    return await service.listar_excluidos()


@router.put(
    "/excluidos/{excluido_id}",
    response_model=models.ExcluidoResponse,
    summary="Excluir o habilitar a una persona",
    dependencies=GESTION
)
async def cambiar_excluido(excluido_id: int, datos: models.ExcluidoUpdate, usuario: UsuarioSesion):
    """Solo cambia en ese sorteo. No modifica los ganadores."""
    return await service.cambiar_excluido(excluido_id, datos.esta_excluido, usuario.usuario_id)


@router.get("/{sorteo_id}", response_model=models.SorteoResponse, summary="Obtener un sorteo")
async def obtener_sorteo(sorteo_id: int):
    return await service.obtener_sorteo(sorteo_id)


@router.put(
    "/{sorteo_id}", response_model=models.SorteoResponse, summary="Actualizar un sorteo", dependencies=GESTION
)
async def actualizar_sorteo(sorteo_id: int, datos: models.SorteoUpdate):
    """Todos los campos son opcionales. Si cambia el máximo de ganadores se ajusta la reserva del almacén."""
    return await service.actualizar_sorteo(sorteo_id, datos)


@router.delete(
    "/{sorteo_id}", response_model=models.SorteoEliminadoResponse, summary="Eliminar un sorteo", dependencies=GESTION
)
async def eliminar_sorteo(sorteo_id: int):
    """
    Elimina el sorteo con sus ganadores y devuelve al almacén los premios reservados.
    No se permite si algún premio ya fue aprobado o pagado.
    """
    return await service.eliminar_sorteo(sorteo_id)


# ---------- Juego ----------

@router.post("/{sorteo_id}/ejecutar", response_model=models.EjecutarSorteoResponse, summary="Sacar ganadores")
async def ejecutar_sorteo(sorteo_id: int):
    """Saca los ganadores de una jugada. Al completar el máximo, el sorteo queda finalizado."""
    return await juego.ejecutar_sorteo(sorteo_id)


@router.post(
    "/{sorteo_id}/mostrar-participante",
    response_model=models.ParticipanteMostradoResponse,
    summary="Mostrar una persona al azar (manual espontáneo)"
)
async def mostrar_participante_manual(sorteo_id: int):
    """No la guarda como ganadora."""
    return await juego.mostrar_participante_manual(sorteo_id)


@router.post(
    "/{sorteo_id}/marcar-ganador",
    response_model=models.GanadorManualResponse,
    summary="Sacar un ganador al azar (manual espontáneo)"
)
async def marcar_ganador_manual(sorteo_id: int):
    return await juego.marcar_ganador_manual(sorteo_id)


# ---------- Ganadores de un sorteo ----------

@router.get(
    "/{sorteo_id}/ganadores", response_model=models.GanadoresSorteoResponse, summary="Obtener los ganadores de un sorteo"
)
async def obtener_ganadores_sorteo(sorteo_id: int):
    return await juego.obtener_ganadores_sorteo(sorteo_id)


@router.delete(
    "/{sorteo_id}/ganadores",
    response_model=models.GanadoresLimpiadosResponse,
    summary="Limpiar los ganadores",
    dependencies=GESTION
)
async def limpiar_ganadores_sorteo(sorteo_id: int):
    """
    Borra todos los ganadores y deja el sorteo activo. Los premios siguen reservados para el sorteo.
    No se permite si algún premio ya fue aprobado o pagado.
    """
    return await juego.limpiar_ganadores_sorteo(sorteo_id)


@router.delete(
    "/{sorteo_id}/ganadores/{ganador_id}", response_model=models.GanadorEliminadoResponse, summary="Eliminar un ganador"
)
async def eliminar_ganador_sorteo(sorteo_id: int, ganador_id: int):
    """
    La persona no vuelve a salir en ese sorteo y, si estaba finalizado, queda activo para sacar el reemplazo.
    No se permite si el premio ya fue aprobado o pagado.
    """
    return await juego.eliminar_ganador_sorteo(sorteo_id, ganador_id)


# ---------- Reportes en Excel ----------

@router.get("/reporte/global/excel", response_class=StreamingResponse, summary="Reporte de todos los sorteos")
async def descargar_reporte_global():
    return await reportes.generar_reporte_global()


@router.get("/{sorteo_id}/reporte/excel", response_class=StreamingResponse, summary="Reporte de un sorteo")
async def descargar_reporte_sorteo(sorteo_id: int):
    return await reportes.generar_reporte_sorteo(sorteo_id)
