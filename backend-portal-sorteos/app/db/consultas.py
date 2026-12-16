"""Funciones únicas para hablar con la base de datos. Las usan todos los queries.py."""
from contextlib import asynccontextmanager
from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional

import aiomysql

from app.core.config import settings
from app.core.errores import ServicioNoDisponible


def _valor(valor: Any) -> Any:
    """La API entrega las fechas como texto y los decimales como número."""
    if isinstance(valor, datetime):
        return str(valor)
    if isinstance(valor, Decimal):
        return int(valor) if valor.as_tuple().exponent == 0 else float(valor)
    return valor


async def consultar(conn, query: str, parametros=None) -> List[Dict[str, Any]]:
    """Devuelve las filas como diccionarios con los nombres (o alias) de las columnas."""
    async with conn.cursor(aiomysql.DictCursor) as cursor:
        await cursor.execute(query, parametros)
        return [{campo: _valor(valor) for campo, valor in fila.items()} for fila in await cursor.fetchall()]


async def consultar_uno(conn, query: str, parametros=None) -> Optional[Dict[str, Any]]:
    """Devuelve la primera fila o None."""
    filas = await consultar(conn, query, parametros)
    return filas[0] if filas else None


async def ejecutar(conn, query: str, parametros=None) -> int:
    """INSERT, UPDATE o DELETE. Devuelve la cantidad de filas afectadas."""
    async with conn.cursor() as cursor:
        await cursor.execute(query, parametros)
        return cursor.rowcount


async def insertar(conn, query: str, parametros) -> int:
    """INSERT de una fila. Devuelve el id creado."""
    async with conn.cursor() as cursor:
        await cursor.execute(query, parametros)
        return cursor.lastrowid


async def insertar_lote(conn, query: str, filas: List[tuple]) -> None:
    """INSERT de muchas filas: aiomysql las agrupa en pocas sentencias."""
    if filas:
        async with conn.cursor() as cursor:
            await cursor.executemany(query, filas)


async def actualizar_campos(conn, tabla: str, columna_id: str, id_registro: int, datos: Dict[str, Any]) -> None:
    """UPDATE solo de los campos recibidos (None guarda NULL). Los nombres salen del código, nunca del usuario."""
    if datos:
        campos = ', '.join(f"{campo} = %s" for campo in datos)
        await ejecutar(conn, f"UPDATE {tabla} SET {campos} WHERE {columna_id} = %s", (*datos.values(), id_registro))


@asynccontextmanager
async def transaccion(conn):
    """
    Todo o nada, y una sola escritura a la vez.

    El bloqueo evita que dos computadores jugando al mismo tiempo pasen del máximo de
    ganadores, saquen a la misma persona o gasten el mismo inventario.
    """
    nombre = settings.DATABASE_NAME
    bloqueo = await consultar_uno(
        conn, "SELECT GET_LOCK(%s, %s) AS obtenido", (nombre, settings.SEGUNDOS_ESPERA_BLOQUEO)
    )
    if not bloqueo['obtenido']:
        raise ServicioNoDisponible("Hay otra operación en curso. Inténtelo nuevamente.")

    try:
        await conn.begin()
        try:
            yield
            await conn.commit()
        except BaseException:
            await conn.rollback()
            raise
    finally:
        await consultar(conn, "SELECT RELEASE_LOCK(%s)", (nombre,))
