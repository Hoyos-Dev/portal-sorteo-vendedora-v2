from app.db.pool import MySQLConnectionPool
from . import models, queries


async def obtener_estadisticas_globales() -> models.EstadisticasGlobalesResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        return models.EstadisticasGlobalesResponse(**await queries.obtener_estadisticas_globales(conn))
