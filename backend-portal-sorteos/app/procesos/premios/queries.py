from typing import Any, Dict, List, Optional

from app.db.consultas import consultar, consultar_uno, ejecutar, insertar
from app.db.sql import cargar_sql


async def crear_premio(conn, datos: dict) -> int:
    return await insertar(conn, cargar_sql(__file__, "crear_premio"), (
        datos['nombre_premio'], datos['descripcion'], datos['tipo_premio'], datos['cantidad_disponible']
    ))


async def listar_premios(conn) -> List[Dict[str, Any]]:
    """Del más reciente al más antiguo."""
    return await consultar(conn, cargar_sql(__file__, "seleccionar_premios") + " ORDER BY p.fecha_creacion DESC")


async def obtener_premio_por_id(conn, premio_id: int) -> Optional[Dict[str, Any]]:
    return await consultar_uno(conn, cargar_sql(__file__, "seleccionar_premios") + " WHERE p.premio_id = %s", (premio_id,))


async def existe_nombre(conn, nombre_premio: str) -> bool:
    return await consultar_uno(conn, cargar_sql(__file__, "buscar_nombre"), (nombre_premio,)) is not None


async def eliminar_premio(conn, premio_id: int) -> None:
    await ejecutar(conn, cargar_sql(__file__, "eliminar_premio"), (premio_id,))


async def descontar_inventario(conn, premio_id: int, cantidad: int) -> bool:
    """Descuenta (o devuelve, si es negativa). False si no alcanza."""
    return await ejecutar(conn, cargar_sql(__file__, "descontar_inventario"), (cantidad, premio_id, cantidad)) > 0
