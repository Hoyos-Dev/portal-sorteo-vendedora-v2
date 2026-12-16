from app.core.constantes import EstadoGanador, Premio
from app.core.errores import NoEncontrado, ReglaNegocio
from app.core.logging import logger
from app.db.consultas import transaccion
from app.db.pool import MySQLConnectionPool
from . import models, queries


async def _buscar_ganador(conn, ganador_id: int) -> dict:
    ganador = await queries.obtener_ganador_por_id(conn, ganador_id)
    if not ganador:
        raise NoEncontrado(f"Ganador {ganador_id} no encontrado")
    return ganador


async def listar_ganadores(incluir_bonos: bool) -> models.ListaGanadoresResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        ganadores = await queries.listar_ganadores(conn, incluir_bonos)
        return models.ListaGanadoresResponse(ganadores=ganadores, total=len(ganadores))


async def obtener_ganador(ganador_id: int) -> models.GanadorResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        return models.GanadorResponse(**await _buscar_ganador(conn, ganador_id))


async def aprobar_ganador(
    ganador_id: int, datos: models.AprobarGanadorRequest, usuario_id: int
) -> models.OperacionExitosaResponse:
    """Los premios monetarios exigen el valor; los físicos no llevan."""
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        ganador = await _buscar_ganador(conn, ganador_id)
        if ganador['estado_proceso'] != EstadoGanador.EN_PROCESO:
            raise ReglaNegocio(f"El ganador está en estado '{ganador['estado_proceso']}' y no puede ser aprobado")

        valor_premio = None
        if ganador['tipo_premio'] == Premio.MONETARIO:
            if datos.valor_premio is None or datos.valor_premio <= 0:
                raise ReglaNegocio("El valor del premio es requerido y debe ser mayor a 0")
            valor_premio = datos.valor_premio

        await queries.aprobar_ganador(conn, ganador_id, valor_premio, usuario_id)
        await queries.registrar_historial(
            conn, ganador_id, EstadoGanador.EN_PROCESO, EstadoGanador.APROBADO, usuario_id, datos.observaciones
        )
        logger.info(f"Ganador {ganador_id} aprobado por el usuario {usuario_id}")
        return models.OperacionExitosaResponse(
            mensaje="Ganador aprobado exitosamente", ganador_id=ganador_id, estado_actual=EstadoGanador.APROBADO
        )


async def pagar_ganador(
    ganador_id: int, datos: models.PagarGanadorRequest, usuario_id: int
) -> models.OperacionExitosaResponse:
    """Paga un ganador aprobado. Los premios físicos no se pagan."""
    async with MySQLConnectionPool.get_connection() as conn, transaccion(conn):
        ganador = await _buscar_ganador(conn, ganador_id)
        if ganador['estado_proceso'] != EstadoGanador.APROBADO:
            raise ReglaNegocio(
                f"El ganador debe estar 'aprobado' para ser pagado. Estado actual: '{ganador['estado_proceso']}'"
            )
        if ganador['tipo_premio'] == Premio.FISICO:
            raise ReglaNegocio("Los premios físicos no se pagan, solo se aprueban")

        await queries.pagar_ganador(conn, ganador_id, usuario_id, datos.metodo_pago, datos.numero_comprobante)
        await queries.registrar_historial(
            conn, ganador_id, EstadoGanador.APROBADO, EstadoGanador.PAGADO, usuario_id, datos.observaciones
        )
        logger.info(f"Ganador {ganador_id} pagado por el usuario {usuario_id}")
        return models.OperacionExitosaResponse(
            mensaje="Pago registrado exitosamente", ganador_id=ganador_id, estado_actual=EstadoGanador.PAGADO
        )
