from app.core.errores import NoEncontrado, ReglaNegocio
from app.core.logging import logger
from app.db.consultas import transaccion
from app.db.pool import MySQLConnectionPool
from . import models, queries


# ---------- Funciones que también usa el módulo de sorteos ----------

async def buscar_premio(conn, premio_id: int) -> dict:
    premio = await queries.obtener_premio_por_id(conn, premio_id)
    if not premio:
        raise NoEncontrado(f"Premio {premio_id} no encontrado")
    return premio


async def ajustar_reserva(conn, premio: dict, cantidad: int) -> int:
    """
    Cantidad positiva: la descuenta del almacén. Negativa: la devuelve.
    Devuelve lo que realmente se movió (0 si el premio no tiene límite).
    """
    if premio['cantidad_disponible'] is None or cantidad == 0:
        return 0
    if not await queries.descontar_inventario(conn, premio['premio_id'], cantidad):
        raise ReglaNegocio(
            f"No hay suficiente inventario del premio '{premio['nombre_premio']}'. "
            f"Disponible: {premio['cantidad_disponible']}, necesario: {cantidad}"
        )
    return cantidad


# ---------- Validaciones ----------

async def _validar_nombre_libre(conn, nombre: str) -> None:
    if await queries.existe_nombre(conn, nombre):
        raise ReglaNegocio(f"Ya existe un premio con el nombre '{nombre}'. Por favor, use un nombre diferente.")


def _motivo_bloqueo(premio: dict) -> str | None:
    if premio['entregados']:
        return f"Ya se han entregado {premio['entregados']} premio(s) a ganadores"
    if premio['total_sorteos']:
        return f"Hay {premio['total_sorteos']} sorteo(s) usando este premio"
    return None


def _respuesta(premio: dict) -> models.PremioResponse:
    """Agrega la cantidad original y si se puede eliminar."""
    disponible = premio['cantidad_disponible']
    motivo = _motivo_bloqueo(premio)
    return models.PremioResponse(
        **premio,
        cantidad_original=None if disponible is None else disponible + premio['reservados'],
        puede_eliminar=motivo is None,
        motivo_bloqueo=motivo
    )


# ---------- Servicios ----------

async def crear_premio(datos: models.PremioCreate) -> models.PremioResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        await _validar_nombre_libre(conn, datos.nombre_premio)
        premio_id = await queries.crear_premio(conn, datos.model_dump())
        logger.info(f"Premio creado: {premio_id} - {datos.nombre_premio}")
        return _respuesta(await buscar_premio(conn, premio_id))


async def listar_premios() -> models.ListaPremiosResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        premios = [_respuesta(premio) for premio in await queries.listar_premios(conn)]
        return models.ListaPremiosResponse(premios=premios, total=len(premios))


async def ajustar_cantidad(premio_id: int, cantidad: int, usuario_id: int) -> models.PremioResponse:
    """Añade (positivo) o quita (negativo) unidades disponibles."""
    async with MySQLConnectionPool.get_connection() as conn:
        async with transaccion(conn):
            premio = await buscar_premio(conn, premio_id)
            disponible = premio['cantidad_disponible']
            if cantidad == 0:
                raise ReglaNegocio("Indique cuántas unidades va a añadir o quitar")
            if disponible is None:
                raise ReglaNegocio("Este premio no tiene límite: no se le cambia la cantidad")
            if disponible + cantidad < 0:
                raise ReglaNegocio(
                    f"Solo se pueden quitar {disponible} unidad(es): las demás están en sorteos o ya se entregaron"
                )
            await queries.descontar_inventario(conn, premio_id, -cantidad)

        logger.info(f"Premio {premio_id}: {cantidad:+d} unidad(es), por el usuario {usuario_id}")
        return _respuesta(await buscar_premio(conn, premio_id))


async def eliminar_premio(premio_id: int) -> models.PremioEliminadoResponse:
    """Solo si ningún sorteo lo usa."""
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        premio = await buscar_premio(conn, premio_id)
        motivo = _motivo_bloqueo(premio)
        if motivo:
            raise ReglaNegocio(f"No se puede eliminar el premio. {motivo}.")
        await queries.eliminar_premio(conn, premio_id)
        logger.info(f"Premio {premio_id} eliminado")
        return models.PremioEliminadoResponse(premio_id=premio_id, nombre_premio=premio['nombre_premio'])
