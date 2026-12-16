"""Administración de los sorteos: crear, consultar, editar y eliminar."""
from typing import Optional

from app.core.constantes import EstadoSorteo
from app.core.errores import NoEncontrado, ReglaNegocio
from app.core.logging import logger
from app.db.consultas import transaccion
from app.db.pool import MySQLConnectionPool
from app.procesos.premios.service import ajustar_reserva, buscar_premio
from . import models, queries
from .reglas import buscar_sorteo, validar_numero_evento, validar_sin_gestionados


async def crear_sorteo(datos: models.SorteoCreate, usuario_id: int) -> models.SorteoResponse:
    """Crea el sorteo y reserva en el almacén tantos premios como el máximo de ganadores."""
    async with MySQLConnectionPool.get_connection() as conn:
        async with transaccion(conn):
            if datos.numero_evento:
                await validar_numero_evento(conn, datos.numero_evento)

            premio = await buscar_premio(conn, datos.premio_id)
            if not premio['esta_activo']:
                raise ReglaNegocio(f"El premio '{premio['nombre_premio']}' no está activo en el almacén")

            if premio['cantidad_disponible'] is not None and datos.maximo_ganadores is None:
                raise ReglaNegocio(
                    f"Indique el máximo de ganadores: el premio '{premio['nombre_premio']}' tiene unidades limitadas"
                )

            await ajustar_reserva(conn, premio, datos.maximo_ganadores or 0)
            sorteo_id = await queries.crear_sorteo(conn, datos.model_dump(), usuario_id)

        logger.info(f"Sorteo {sorteo_id} creado por el usuario {usuario_id}")
        return models.SorteoResponse(**await buscar_sorteo(conn, sorteo_id))


async def listar_sorteos() -> models.ListaSorteosResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        sorteos = await queries.listar_sorteos(conn)
        return models.ListaSorteosResponse(sorteos=sorteos, total=len(sorteos))


async def listar_pendientes(sorteo_id: Optional[int] = None) -> models.ListaPendientesResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        pendientes = await queries.listar_pendientes(conn, sorteo_id)
        return models.ListaPendientesResponse(pendientes=pendientes, total=len(pendientes))


async def listar_excluidos() -> models.ListaExcluidosResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        excluidos = await queries.listar_excluidos(conn)
        return models.ListaExcluidosResponse(excluidos=excluidos, total=len(excluidos))


async def cambiar_excluido(excluido_id: int, esta_excluido: bool, usuario_id: int) -> models.ExcluidoResponse:
    """Excluye de nuevo a la persona o la deja participar otra vez en ese sorteo."""
    async with MySQLConnectionPool.get_connection() as conn:
        async with transaccion(conn):
            if not await queries.obtener_excluido(conn, excluido_id):
                raise NoEncontrado("La persona excluida no existe")
            await queries.cambiar_excluido(conn, excluido_id, esta_excluido)

        estado = 'excluida' if esta_excluido else 'vuelve a participar'
        logger.info(f"Excluido {excluido_id}: {estado}, por el usuario {usuario_id}")
        return models.ExcluidoResponse(**await queries.obtener_excluido(conn, excluido_id))


async def obtener_sorteo(sorteo_id: int) -> models.SorteoResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        return models.SorteoResponse(**await buscar_sorteo(conn, sorteo_id))


async def actualizar_sorteo(sorteo_id: int, datos: models.SorteoUpdate) -> models.SorteoResponse:
    """Actualiza los campos recibidos. Si cambia el máximo, ajusta la reserva del almacén."""
    # Solo el número del evento se puede dejar vacío; en los demás, null significa "sin cambio"
    cambios = {
        campo: valor for campo, valor in datos.model_dump(exclude_unset=True).items()
        if valor is not None or campo == 'numero_evento'
    }
    async with MySQLConnectionPool.get_connection() as conn:
        async with transaccion(conn):
            sorteo = await buscar_sorteo(conn, sorteo_id)
            final = {**sorteo, **cambios}

            if final['numero_evento'] and final['estado_sorteo'] == EstadoSorteo.ACTIVO:
                await validar_numero_evento(conn, final['numero_evento'], sorteo_id)

            maximo = final['maximo_ganadores']
            if maximo is not None and final['mostrar_ganadores'] > maximo:
                raise ReglaNegocio(
                    f"La cantidad de ganadores a mostrar ({final['mostrar_ganadores']}) no puede ser mayor "
                    f"que el máximo de ganadores ({maximo})"
                )

            if maximo != sorteo['maximo_ganadores']:
                total = sorteo['total_ganadores_actuales']
                if maximo < total:
                    raise ReglaNegocio(f"El máximo debe ser al menos {total}: ya hay {total} ganador(es) registrado(s)")
                premio = await buscar_premio(conn, sorteo['premio_id'])
                await ajustar_reserva(conn, premio, maximo - (sorteo['maximo_ganadores'] or 0))

            await queries.actualizar_sorteo(conn, sorteo_id, cambios)

        logger.info(f"Sorteo {sorteo_id} actualizado")
        return models.SorteoResponse(**await buscar_sorteo(conn, sorteo_id))


async def eliminar_sorteo(sorteo_id: int) -> models.SorteoEliminadoResponse:
    """Elimina el sorteo con sus ganadores y devuelve al almacén los premios reservados."""
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        sorteo = await buscar_sorteo(conn, sorteo_id)
        await validar_sin_gestionados(conn, sorteo_id)

        premio = await buscar_premio(conn, sorteo['premio_id'])
        devueltos = -await ajustar_reserva(conn, premio, -(sorteo['maximo_ganadores'] or 0))
        await queries.eliminar_sorteo(conn, sorteo_id)

        logger.info(f"Sorteo {sorteo_id} eliminado, {devueltos} premio(s) devuelto(s) al almacén")
        return models.SorteoEliminadoResponse(
            sorteo_id=sorteo_id,
            nombre_sorteo=sorteo['nombre_sorteo'],
            cantidad_ganadores_eliminados=sorteo['total_ganadores_actuales'],
            premios_devueltos_al_almacen=devueltos
        )
