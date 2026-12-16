from fastapi import APIRouter

from app.core.errores import RESPUESTAS_ERROR
from . import models, service
from .dependencias import UsuarioSesion

router = APIRouter(responses=RESPUESTAS_ERROR)


@router.post("/login", response_model=models.Token, summary="Iniciar sesión")
async def login(datos: models.LoginForm):
    """Los roles admin y sorteos requieren contraseña. Los demás roles entran solo con el nombre de usuario."""
    return await service.autenticar_usuario(datos)


@router.post("/change-password", response_model=models.PasswordChangeResponse, summary="Cambiar la contraseña propia")
async def cambiar_contrasena(datos: models.PasswordChangeRequest, usuario: UsuarioSesion):
    return await service.cambiar_contrasena(usuario.username, datos)


@router.get("/me", response_model=models.CurrentUser, summary="Usuario de la sesión")
async def obtener_usuario_actual(usuario: UsuarioSesion):
    return usuario
