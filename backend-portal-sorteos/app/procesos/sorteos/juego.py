"""Juego: sacar ganadores, mostrarlos, limpiarlos y eliminarlos."""
from datetime import datetime

from app.core.constantes import EstadoGanador, EstadoSorteo, Premio
from app.core.errores import NoEncontrado, ReglaNegocio
from app.core.logging import logger
from app.db.consultas import transaccion
from app.db.pool import MySQLConnectionPool
from app.procesos.premios.service import buscar_premio
from . import models, queries
from .reglas import buscar_sorteo, buscar_sorteo_jugable, reactivar_sorteo, validar_sin_gestionados


async def _registrar_ganadores(conn, sorteo: dict, cantidad: int) -> tuple[list[dict], str]:
    """Saca personas al azar, las guarda como ganadoras y finaliza el sorteo si se llenó el cupo."""
    participantes = await queries.obtener_participantes_al_azar(conn, sorteo, cantidad)
    if not participantes:
        raise ReglaNegocio("No hay participantes disponibles para el sorteo")

    # Los bonos no requieren aprobación ni pago: nacen pagados
    premio = await buscar_premio(conn, sorteo['premio_id'])
    estado_proceso = EstadoGanador.PAGADO if premio['tipo_premio'] == Premio.BONO else EstadoGanador.EN_PROCESO

    sorteo_id = sorteo['sorteo_id']
    ganadores = [
        {
            "ganador_id": await queries.registrar_ganador(conn, sorteo_id, p['participante_id'], estado_proceso),
            "estado_proceso": estado_proceso,
            **p
        }
        for p in participantes
    ]

    total = sorteo['total_ganadores_actuales'] + len(ganadores)
    estado = EstadoSorteo.ACTIVO
    if sorteo['maximo_ganadores'] and total >= sorteo['maximo_ganadores']:
        estado = EstadoSorteo.FINALIZADO
        await queries.actualizar_sorteo(conn, sorteo_id, {'estado_sorteo': estado, 'fecha_ejecucion': datetime.now()})

    logger.info(f"Sorteo {sorteo_id}: {total}/{sorteo['maximo_ganadores'] or 'sin límite'} ganadores ({estado})")
    return ganadores, estado


async def ejecutar_sorteo(sorteo_id: int) -> models.EjecutarSorteoResponse:
    """Saca los ganadores de una jugada, sin pasar del máximo."""
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        sorteo = await buscar_sorteo_jugable(conn, sorteo_id, solo_manual=False)

        cantidad = sorteo['mostrar_ganadores']
        if sorteo['maximo_ganadores']:
            cantidad = min(cantidad, sorteo['maximo_ganadores'] - sorteo['total_ganadores_actuales'])

        ganadores, estado = await _registrar_ganadores(conn, sorteo, cantidad)
        return models.EjecutarSorteoResponse(
            sorteo_id=sorteo_id,
            nombre_sorteo=sorteo['nombre_sorteo'],
            ganadores_seleccionados=len(ganadores),
            fecha_ejecucion=datetime.now().isoformat(),
            estado=estado,
            ganadores=ganadores
        )


async def mostrar_participante_manual(sorteo_id: int) -> models.ParticipanteMostradoResponse:
    """Manual espontáneo: muestra una persona al azar sin guardarla como ganadora."""
    async with MySQLConnectionPool.get_connection() as conn:
        sorteo = await buscar_sorteo_jugable(conn, sorteo_id, solo_manual=True)
        participantes = await queries.obtener_participantes_al_azar(conn, sorteo, 1)
        if not participantes:
            raise ReglaNegocio("No hay participantes disponibles para mostrar")
        return models.ParticipanteMostradoResponse(**participantes[0])


async def marcar_ganador_manual(sorteo_id: int) -> models.GanadorManualResponse:
    """Manual espontáneo: saca una persona al azar y la guarda como ganadora."""
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        sorteo = await buscar_sorteo_jugable(conn, sorteo_id, solo_manual=True)
        ganadores, estado = await _registrar_ganadores(conn, sorteo, 1)
        return models.GanadorManualResponse(**ganadores[0], sorteo_estado=estado)


async def obtener_ganadores_sorteo(sorteo_id: int) -> models.GanadoresSorteoResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        sorteo = await buscar_sorteo(conn, sorteo_id)
        ganadores = await queries.obtener_ganadores_sorteo(conn, sorteo_id)
        return models.GanadoresSorteoResponse(
            sorteo_id=sorteo_id,
            nombre_sorteo=sorteo['nombre_sorteo'],
            total_ganadores=len(ganadores),
            ganadores=ganadores
        )


async def limpiar_ganadores_sorteo(sorteo_id: int) -> models.GanadoresLimpiadosResponse:
    """
    Borra todos los ganadores y deja el sorteo activo, con los excluidos habilitados.
    Los premios siguen reservados para el sorteo: no se toca el inventario.
    """
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        sorteo = await buscar_sorteo(conn, sorteo_id)
        total = sorteo['total_ganadores_actuales']
        if total == 0:
            raise ReglaNegocio("El sorteo no tiene ganadores para limpiar")
        await validar_sin_gestionados(conn, sorteo_id)

        await queries.eliminar_ganadores_sorteo(conn, sorteo_id)
        await queries.habilitar_excluidos_sorteo(conn, sorteo_id)
        await reactivar_sorteo(conn, sorteo)

        logger.info(f"Sorteo {sorteo_id}: {total} ganador(es) eliminados, vuelve a estar activo")
        return models.GanadoresLimpiadosResponse(
            sorteo_id=sorteo_id,
            nombre_sorteo=sorteo['nombre_sorteo'],
            cantidad_ganadores_eliminados=total,
            estado_nuevo=EstadoSorteo.ACTIVO
        )


async def eliminar_ganador_sorteo(sorteo_id: int, ganador_id: int) -> models.GanadorEliminadoResponse:
    """
    Elimina un ganador del sorteo (por ejemplo, porque no está presente).
    - La persona queda en excluidos_sorteo y no vuelve a salir en este sorteo.
    - Si el sorteo estaba finalizado se reactiva para poder sacar el reemplazo.
    - El premio sigue reservado para el sorteo: no se toca el inventario.
    """
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        sorteo = await buscar_sorteo(conn, sorteo_id)
        ganadores = await queries.obtener_ganadores_sorteo(conn, sorteo_id)
        ganador = next((g for g in ganadores if g['ganador_id'] == ganador_id), None)
        if not ganador:
            raise NoEncontrado("El ganador no existe en este sorteo")

        if not await queries.eliminar_ganador(conn, sorteo_id, ganador_id):
            raise ReglaNegocio("No se puede eliminar: el premio de este ganador ya fue aprobado o pagado")
        await queries.excluir_participante(conn, sorteo_id, ganador['participante_id'])

        estado = sorteo['estado_sorteo']
        if estado == EstadoSorteo.FINALIZADO:
            estado = EstadoSorteo.ACTIVO
            await reactivar_sorteo(conn, sorteo)

        logger.info(f"Ganador {ganador_id} eliminado del sorteo {sorteo_id} (estado: {estado})")
        return models.GanadorEliminadoResponse(
            sorteo_id=sorteo_id,
            ganador_id=ganador_id,
            nombre_completo=ganador['nombre_completo'],
            estado_sorteo=estado
        )
