from typing import Any, Dict

from app.db.consultas import consultar_uno
from app.db.sql import cargar_sql


async def obtener_estadisticas_globales(conn) -> Dict[str, Any]:
    return await consultar_uno(conn, cargar_sql(__file__, "estadisticas_globales"))
