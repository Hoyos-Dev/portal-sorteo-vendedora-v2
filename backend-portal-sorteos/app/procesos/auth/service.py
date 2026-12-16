from datetime import datetime

from fastapi.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.constantes import Rol
from app.core.errores import NoAutenticado
from app.core.logging import logger
from app.core.security import crear_hash, crear_token, leer_token, verificar_contrasena
from app.db.pool import MySQLConnectionPool
from . import models, queries


async def autenticar_usuario(datos: models.LoginForm) -> models.Token:
    """Admin y sorteos entran con contraseña; los demás roles, solo con elegir el rol."""
    async with MySQLConnectionPool.get_connection() as conn:
        usuario = await queries.obtener_usuario(conn, datos.username)
        if not usuario:
            raise NoAutenticado("Credenciales inválidas")
        if not usuario['esta_activo']:
            await queries.registrar_intento_fallido(conn, usuario['usuario_id'])
            raise NoAutenticado("Cuenta de usuario inactiva")
        if usuario['rol'] in Rol.CON_CONTRASENA:
            await _validar_contrasena(conn, usuario, datos.password)

        await queries.registrar_inicio_sesion(conn, usuario['usuario_id'])
        logger.info(f"Inicio de sesión: {usuario['nombre_usuario']}")
        return models.Token(
            access_token=crear_token(usuario['nombre_usuario'], usuario['rol']),
            usuario=models.UsuarioInfo(nombre_usuario=usuario['nombre_usuario'], rol=usuario['rol'])
        )


async def _validar_contrasena(conn, usuario: dict, contrasena: str | None) -> None:
    if not contrasena:
        raise NoAutenticado("Este rol requiere contraseña")
    if usuario['intentos_fallidos'] >= settings.MAX_INTENTOS_FALLIDOS:
        raise NoAutenticado("Cuenta bloqueada por múltiples intentos fallidos. Contacte al administrador.")
    # bcrypt es lento a propósito: en otro hilo para no frenar las demás peticiones
    if not await run_in_threadpool(verificar_contrasena, contrasena, usuario['hash_contrasena']):
        logger.warning(f"Contraseña incorrecta para {usuario['nombre_usuario']}")
        await queries.registrar_intento_fallido(conn, usuario['usuario_id'])
        raise NoAutenticado("Credenciales inválidas")


async def cambiar_contrasena(nombre_usuario: str, datos: models.PasswordChangeRequest) -> models.PasswordChangeResponse:
    async with MySQLConnectionPool.get_connection() as conn:
        usuario = await queries.obtener_usuario(conn, nombre_usuario)
        if not usuario or not await run_in_threadpool(
            verificar_contrasena, datos.old_password, usuario['hash_contrasena']
        ):
            raise NoAutenticado("Contraseña actual incorrecta")

        hash_nuevo = await run_in_threadpool(crear_hash, datos.new_password)
        await queries.cambiar_contrasena(conn, usuario['usuario_id'], hash_nuevo)
        logger.info(f"Contraseña cambiada: {nombre_usuario}")
        return models.PasswordChangeResponse(
            usuario=nombre_usuario, estado_contraseña="ACTUALIZADA", fecha_cambio=datetime.now().isoformat()
        )


async def obtener_usuario_actual(token: str) -> models.CurrentUser:
    nombre_usuario = leer_token(token)
    async with MySQLConnectionPool.get_connection() as conn:
        usuario = await queries.obtener_usuario(conn, nombre_usuario)
    if not usuario:
        raise NoAutenticado("Usuario no encontrado")
    if not usuario['esta_activo']:
        raise NoAutenticado("Cuenta de usuario inactiva")
    return models.CurrentUser(
        usuario_id=usuario['usuario_id'],
        username=usuario['nombre_usuario'],
        role=usuario['rol'],
        last_active=datetime.now().isoformat()
    )
