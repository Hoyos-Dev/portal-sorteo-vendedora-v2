from fastapi import UploadFile
from fastapi.concurrency import run_in_threadpool

from app.core.errores import NoEncontrado, ReglaNegocio
from app.core.logging import logger
from app.db.consultas import transaccion
from app.db.pool import MySQLConnectionPool
from . import models, queries
from .archivo import leer_participantes, validar_extension


async def _buscar_base(conn, base_id: int) -> dict:
    base = await queries.obtener_base_por_id(conn, base_id)
    if not base:
        raise NoEncontrado(f"Base de participantes {base_id} no encontrada")
    return base


async def crear_base(datos: models.BaseParticipantesCreate, usuario_id: int) -> models.BaseParticipantesResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        if await queries.existe_nombre(conn, datos.nombre_base):
            raise ReglaNegocio(f"Ya existe una base de participantes con el nombre '{datos.nombre_base}'.")
        base_id = await queries.crear_base(conn, datos.model_dump(), usuario_id)
        logger.info(f"Base de participantes creada: {base_id} - {datos.nombre_base}")
        return models.BaseParticipantesResponse(**await _buscar_base(conn, base_id))


async def listar_bases() -> models.ListaBasesParticipantesResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        bases = await queries.listar_bases(conn)
        return models.ListaBasesParticipantesResponse(bases=bases, total=len(bases))


async def listar_participantes_base(base_id: int) -> models.ListaParticipantesEnBaseResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        base = await _buscar_base(conn, base_id)
        participantes = await queries.listar_participantes_base(conn, base_id)
        return models.ListaParticipantesEnBaseResponse(
            base_id=base_id,
            nombre_base=base['nombre_base'],
            participantes=participantes,
            total=len(participantes)
        )


async def eliminar_base(base_id: int) -> models.BaseEliminadaResponse:
    """
    Elimina la base y las personas que solo estaban en ella.
    Quienes ya ganaron algún sorteo se conservan para no perder su registro.
    """
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        await _buscar_base(conn, base_id)
        sorteos = await queries.contar_sorteos_base(conn, base_id)
        if sorteos:
            raise ReglaNegocio(
                f"No se puede eliminar la base porque está siendo usada en {sorteos} sorteo(s). "
                f"Primero debe eliminar esos sorteos."
            )

        eliminados = await queries.eliminar_participantes_unicos_base(conn, base_id)
        await queries.eliminar_base(conn, base_id)
        logger.info(f"Base {base_id} eliminada con {eliminados} participante(s) que solo estaban en ella")
        return models.BaseEliminadaResponse(base_id=base_id, participantes_eliminados=eliminados)


async def cargar_archivo(base_id: int, archivo: UploadFile) -> models.CargaArchivoResponse:
    """Carga participantes desde Excel o CSV. Si algo falla no queda nada a medias."""
    nombre = (archivo.filename or '').lower()
    validar_extension(nombre)
    # En otro hilo: un archivo grande no frena las demás peticiones
    filas = await run_in_threadpool(leer_participantes, nombre, await archivo.read())

    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        await _buscar_base(conn, base_id)
        nuevos = await queries.cargar_participantes(conn, base_id, filas)
        await queries.actualizar_total_participantes(conn, base_id)
        base = await _buscar_base(conn, base_id)

        logger.info(f"Base {base_id}: {len(filas)} oportunidades cargadas, {nuevos} personas nuevas")
        return models.CargaArchivoResponse(
            base_id=base_id,
            nombre_base=base['nombre_base'],
            participantes_nuevos=nuevos,
            participantes_existentes=len(filas) - nuevos,
            participantes_asignados=len(filas),
            total_en_base=base['total_participantes']
        )
