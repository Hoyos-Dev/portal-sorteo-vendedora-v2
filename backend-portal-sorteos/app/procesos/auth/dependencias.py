"""Dependencias de sesión que usan los demás módulos."""
from typing import Annotated

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer

from app.core.constantes import Rol
from app.core.errores import SinPermiso
from . import service
from .models import CurrentUser

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


async def obtener_usuario_sesion(token: Annotated[str, Depends(oauth2_scheme)]) -> CurrentUser:
    return await service.obtener_usuario_actual(token)


async def exigir_admin(usuario: Annotated[CurrentUser, Depends(obtener_usuario_sesion)]) -> CurrentUser:
    if usuario.role != Rol.ADMIN:
        raise SinPermiso("Acceso denegado. Solo los administradores pueden acceder a este módulo.")
    return usuario


async def exigir_gestion(usuario: Annotated[CurrentUser, Depends(obtener_usuario_sesion)]) -> CurrentUser:
    """Cualquier rol menos el que solo juega."""
    if usuario.role == Rol.SORTEOS:
        raise SinPermiso("Acceso denegado. Su rol solo puede jugar los sorteos.")
    return usuario


# FastAPI resuelve cada dependencia una sola vez por petición
UsuarioSesion = Annotated[CurrentUser, Depends(obtener_usuario_sesion)]
UsuarioAdmin = Annotated[CurrentUser, Depends(exigir_admin)]
