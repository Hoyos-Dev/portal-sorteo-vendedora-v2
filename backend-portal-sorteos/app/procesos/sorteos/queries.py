from typing import Any, Dict, List, Optional

from app.db.consultas import actualizar_campos, consultar, consultar_uno, ejecutar, insertar
from app.db.sql import cargar_sql


# ---------- Sorteos ----------

async def crear_sorteo(conn, datos: dict, usuario_id: int) -> int:
    """Crea un sorteo activo y devuelve su id."""
    return await insertar(conn, cargar_sql(__file__, "crear_sorteo"), {**datos, 'usuario_id': usuario_id})


async def listar_sorteos(conn) -> List[Dict[str, Any]]:
    """Del más reciente al más antiguo."""
    return await consultar(conn, cargar_sql(__file__, "seleccionar_sorteos") + " ORDER BY s.fecha_creacion DESC")


async def listar_pendientes(conn, sorteo_id: Optional[int] = None) -> List[Dict[str, Any]]:
    """Del primero al último que salió. Sin sorteo, todos: del sorteo más reciente al más antiguo."""
    query = cargar_sql(__file__, "seleccionar_pendientes")
    if sorteo_id is None:
        return await consultar(conn, f"{query} ORDER BY s.fecha_creacion DESC, g.ganador_id")
    return await consultar(conn, f"{query} AND g.sorteo_id = %s ORDER BY g.ganador_id", (sorteo_id,))


async def obtener_sorteo_por_id(conn, sorteo_id: int) -> Optional[Dict[str, Any]]:
    query = cargar_sql(__file__, "seleccionar_sorteos") + " WHERE s.sorteo_id = %s"
    return await consultar_uno(conn, query, (sorteo_id,))


async def actualizar_sorteo(conn, sorteo_id: int, datos: dict) -> None:
    await actualizar_campos(conn, "sorteos", "sorteo_id", sorteo_id, datos)


async def eliminar_sorteo(conn, sorteo_id: int) -> None:
    """Sus ganadores y excluidos se borran en cascada."""
    await ejecutar(conn, cargar_sql(__file__, "eliminar_sorteo"), (sorteo_id,))


async def buscar_numero_evento_activo(conn, numero_evento: int, sorteo_id_excluido: int = 0) -> Optional[Dict[str, Any]]:
    """Otro sorteo activo que ya use el número, o None si está libre."""
    return await consultar_uno(
        conn, cargar_sql(__file__, "buscar_numero_evento_activo"), (numero_evento, sorteo_id_excluido)
    )


# ---------- Participantes ----------

async def obtener_participantes_al_azar(conn, sorteo: dict, cantidad: int) -> List[Dict[str, Any]]:
    """
    Personas distintas al azar. No salen los ganadores de ningún sorteo ni los excluidos de este.
    Con base, cada fila de la base es una oportunidad; sin base, una oportunidad por persona.
    """
    base_id = sorteo['base_participantes_id']
    if base_id:
        return await consultar(
            conn, cargar_sql(__file__, "obtener_participantes_base_al_azar"), (base_id, sorteo['sorteo_id'], cantidad)
        )
    return await consultar(
        conn, cargar_sql(__file__, "obtener_participantes_al_azar"), (sorteo['sorteo_id'], cantidad)
    )


async def excluir_participante(conn, sorteo_id: int, participante_id: int) -> None:
    """La persona no vuelve a salir en el sorteo mientras esta_excluido = 1."""
    await ejecutar(conn, cargar_sql(__file__, "excluir_participante"), (sorteo_id, participante_id))


async def listar_excluidos(conn) -> List[Dict[str, Any]]:
    """De todos los sorteos, del más reciente al más antiguo."""
    query = cargar_sql(__file__, "seleccionar_excluidos")
    return await consultar(conn, f"{query} ORDER BY fecha_exclusion DESC, e.excluido_id DESC")


async def obtener_excluido(conn, excluido_id: int) -> Optional[Dict[str, Any]]:
    query = cargar_sql(__file__, "seleccionar_excluidos") + " WHERE e.excluido_id = %s"
    return await consultar_uno(conn, query, (excluido_id,))


async def cambiar_excluido(conn, excluido_id: int, esta_excluido: bool) -> None:
    await actualizar_campos(conn, "excluidos_sorteo", "excluido_id", excluido_id, {'esta_excluido': esta_excluido})


async def habilitar_excluidos_sorteo(conn, sorteo_id: int) -> None:
    """Todos los excluidos del sorteo vuelven a participar."""
    await ejecutar(conn, cargar_sql(__file__, "habilitar_excluidos_sorteo"), (sorteo_id,))


# ---------- Ganadores ----------

async def registrar_ganador(conn, sorteo_id: int, participante_id: int, estado_proceso: str) -> int:
    return await insertar(
        conn, cargar_sql(__file__, "registrar_ganador"), (sorteo_id, participante_id, estado_proceso)
    )


async def obtener_ganadores_sorteo(conn, sorteo_id: int) -> List[Dict[str, Any]]:
    return await consultar(conn, cargar_sql(__file__, "obtener_ganadores_sorteo"), (sorteo_id,))


async def contar_ganadores_gestionados(conn, sorteo_id: int) -> int:
    """Ganadores que una persona ya aprobó o pagó."""
    fila = await consultar_uno(conn, cargar_sql(__file__, "contar_ganadores_gestionados"), (sorteo_id,))
    return fila['total']


async def eliminar_ganador(conn, sorteo_id: int, ganador_id: int) -> bool:
    """Elimina un ganador que no esté aprobado ni pagado. False si no se eliminó."""
    return await ejecutar(conn, cargar_sql(__file__, "eliminar_ganador"), (ganador_id, sorteo_id)) > 0


async def eliminar_ganadores_sorteo(conn, sorteo_id: int) -> None:
    await ejecutar(conn, cargar_sql(__file__, "eliminar_ganadores_sorteo"), (sorteo_id,))


# ---------- Reportes ----------

async def obtener_reporte_sorteo(conn, sorteo_id: int) -> List[Dict[str, Any]]:
    query = cargar_sql(__file__, "seleccionar_reporte") + " WHERE s.sorteo_id = %s ORDER BY g.fecha_ganador"
    return await consultar(conn, query, (sorteo_id,))


async def obtener_reporte_global(conn) -> List[Dict[str, Any]]:
    query = cargar_sql(__file__, "seleccionar_reporte") + " ORDER BY s.fecha_creacion DESC, g.fecha_ganador"
    return await consultar(conn, query)
