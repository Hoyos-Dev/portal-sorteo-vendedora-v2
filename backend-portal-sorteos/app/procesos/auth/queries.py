from typing import Any, Dict, Optional

from app.db.consultas import consultar_uno, ejecutar
from app.db.sql import cargar_sql


async def obtener_usuario(conn, nombre_usuario: str) -> Optional[Dict[str, Any]]:
    return await consultar_uno(conn, cargar_sql(__file__, "obtener_usuario"), (nombre_usuario,))


async def registrar_intento_fallido(conn, usuario_id: int) -> None:
    await ejecutar(conn, cargar_sql(__file__, "registrar_intento_fallido"), (usuario_id,))


async def registrar_inicio_sesion(conn, usuario_id: int) -> None:
    """Guarda la fecha y reinicia los intentos fallidos."""
    await ejecutar(conn, cargar_sql(__file__, "registrar_inicio_sesion"), (usuario_id,))


async def cambiar_contrasena(conn, usuario_id: int, hash_nuevo: str) -> None:
    await ejecutar(conn, cargar_sql(__file__, "cambiar_contrasena"), (hash_nuevo, usuario_id))
