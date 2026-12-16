"""Generación y descarga de reportes en Excel."""
from datetime import datetime
from io import BytesIO
from typing import Any, Dict, List

import polars as pl
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse

TIPO_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def _crear_excel(datos: List[Dict[str, Any]], columnas: Dict[str, str], hoja: str) -> BytesIO:
    buffer = BytesIO()
    # infer_schema_length=None: mira todas las filas, porque las primeras pueden venir vacías
    df = pl.DataFrame(datos, infer_schema_length=None).select(list(columnas)).rename(columnas)
    df.write_excel(buffer, worksheet=hoja, autofit=True)
    buffer.seek(0)
    return buffer


async def respuesta_excel(
    datos: List[Dict[str, Any]], columnas: Dict[str, str], hoja: str, nombre: str
) -> StreamingResponse:
    """columnas: {campo: título}. Se arma en otro hilo para no frenar las demás peticiones."""
    buffer = await run_in_threadpool(_crear_excel, datos, columnas, hoja)
    archivo = f"{nombre}_{datetime.now():%Y%m%d_%H%M%S}.xlsx"
    return StreamingResponse(
        buffer, media_type=TIPO_XLSX, headers={"Content-Disposition": f"attachment; filename={archivo}"}
    )
