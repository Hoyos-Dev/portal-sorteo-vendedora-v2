"""Reportes de los sorteos en Excel."""
from fastapi.responses import StreamingResponse

from app.core.errores import NoEncontrado
from app.core.excel import respuesta_excel
from app.db.pool import MySQLConnectionPool
from . import queries
from .reglas import buscar_sorteo

COLUMNAS_SORTEO = {
    "sorteo_id": "ID Sorteo",
    "nombre_sorteo": "Nombre del Sorteo",
    "premio_a_sortear": "Premio",
    "estado_sorteo": "Estado",
    "fecha_creacion": "Fecha Creación",
    "ganador_id": "ID Ganador",
    "cedula": "Cédula",
    "nombre_completo": "Nombre Completo",
    "estado_proceso": "Estado Proceso",
    "fecha_ganador": "Fecha Ganador",
    "valor_premio": "Valor Premio",
    "fecha_aprobacion": "Fecha Aprobación",
    "fecha_pago": "Fecha Pago",
    "metodo_pago": "Método Pago"
}

COLUMNAS_GLOBAL = {
    "sorteo_id": "ID Sorteo",
    "nombre_sorteo": "Nombre del Sorteo",
    "premio_a_sortear": "Premio",
    "mostrar_ganadores": "Mostrar Ganadores",
    "maximo_ganadores": "Máximo Ganadores",
    "estado_sorteo": "Estado",
    "fecha_creacion": "Fecha Creación",
    "fecha_ejecucion": "Fecha Ejecución",
    "cedula": "Cédula Ganador",
    "nombre_completo": "Nombre Ganador",
    "estado_proceso": "Estado Proceso",
    "fecha_ganador": "Fecha Ganador",
    "valor_premio": "Valor Premio",
    "creador": "Creado Por"
}


async def generar_reporte_sorteo(sorteo_id: int) -> StreamingResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        await buscar_sorteo(conn, sorteo_id)
        datos = await queries.obtener_reporte_sorteo(conn, sorteo_id)
    return await respuesta_excel(datos, COLUMNAS_SORTEO, "Ganadores", f"reporte_sorteo_{sorteo_id}")


async def generar_reporte_global() -> StreamingResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        datos = await queries.obtener_reporte_global(conn)
    if not datos:
        raise NoEncontrado("No hay datos para generar el reporte")
    return await respuesta_excel(datos, COLUMNAS_GLOBAL, "Reporte General", "reporte_global_sorteos")
