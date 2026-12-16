"""Validaciones de los sorteos que comparten la administración y el juego."""
from app.core.constantes import Criterio, EstadoSorteo
from app.core.errores import NoEncontrado, ReglaNegocio
from . import queries


async def buscar_sorteo(conn, sorteo_id: int) -> dict:
    sorteo = await queries.obtener_sorteo_por_id(conn, sorteo_id)
    if not sorteo:
        raise NoEncontrado(f"Sorteo {sorteo_id} no encontrado")
    return sorteo


async def buscar_sorteo_jugable(conn, sorteo_id: int, solo_manual: bool) -> dict:
    """El sorteo debe estar activo y con cupo."""
    sorteo = await buscar_sorteo(conn, sorteo_id)
    if solo_manual and sorteo['tipo_criterio'] != Criterio.MANUAL_ESPONTANEO:
        raise ReglaNegocio("Esta acción solo está disponible para sorteos manuales espontáneos")
    if sorteo['estado_sorteo'] != EstadoSorteo.ACTIVO:
        raise ReglaNegocio(f"El sorteo está en estado '{sorteo['estado_sorteo']}' y no puede ejecutarse")
    if sorteo['maximo_ganadores'] and sorteo['total_ganadores_actuales'] >= sorteo['maximo_ganadores']:
        raise ReglaNegocio(f"Ya se alcanzó el máximo de ganadores ({sorteo['maximo_ganadores']})")
    return sorteo


async def validar_numero_evento(conn, numero_evento: int, sorteo_id: int = 0) -> None:
    """Dos sorteos activos no pueden usar el mismo número."""
    ocupado = await queries.buscar_numero_evento_activo(conn, numero_evento, sorteo_id)
    if ocupado:
        raise ReglaNegocio(
            f"El número {numero_evento} ya lo usa el sorteo activo '{ocupado['nombre_sorteo']}'. Elija otro número."
        )


async def validar_sin_gestionados(conn, sorteo_id: int) -> None:
    """Un sorteo con premios aprobados o pagados por una persona no se puede limpiar ni eliminar."""
    total = await queries.contar_ganadores_gestionados(conn, sorteo_id)
    if total:
        raise ReglaNegocio(f"No se puede: este sorteo tiene {total} ganador(es) con el premio ya aprobado o pagado")


async def reactivar_sorteo(conn, sorteo: dict) -> None:
    """Vuelve a activo. Si otro sorteo activo ya tomó su número, queda sin número."""
    campos = {'estado_sorteo': EstadoSorteo.ACTIVO, 'fecha_ejecucion': None}
    numero = sorteo['numero_evento']
    if numero and await queries.buscar_numero_evento_activo(conn, numero, sorteo['sorteo_id']):
        campos['numero_evento'] = None
    await queries.actualizar_sorteo(conn, sorteo['sorteo_id'], campos)
