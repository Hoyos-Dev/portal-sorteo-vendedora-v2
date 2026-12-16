"""
Errores del portal. Los servicios lanzan estos errores y no conocen HTTP;
registrar_manejadores los convierte en la respuesta {"detail": mensaje}.
"""
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel


class ErrorPortal(Exception):
    codigo = status.HTTP_500_INTERNAL_SERVER_ERROR

    def __init__(self, mensaje: str):
        super().__init__(mensaje)
        self.mensaje = mensaje


class ReglaNegocio(ErrorPortal):
    """La operación no está permitida con los datos actuales."""
    codigo = status.HTTP_400_BAD_REQUEST


class NoAutenticado(ErrorPortal):
    codigo = status.HTTP_401_UNAUTHORIZED


class SinPermiso(ErrorPortal):
    codigo = status.HTTP_403_FORBIDDEN


class NoEncontrado(ErrorPortal):
    codigo = status.HTTP_404_NOT_FOUND


class ServicioNoDisponible(ErrorPortal):
    codigo = status.HTTP_503_SERVICE_UNAVAILABLE


def registrar_manejadores(app: FastAPI) -> None:
    @app.exception_handler(ErrorPortal)
    async def manejar_error_portal(_: Request, error: ErrorPortal) -> JSONResponse:
        cabeceras = {"WWW-Authenticate": "Bearer"} if isinstance(error, NoAutenticado) else None
        return JSONResponse({"detail": error.mensaje}, status_code=error.codigo, headers=cabeceras)


class RespuestaError(BaseModel):
    detail: str


# Documentación de errores comunes para los routers
RESPUESTAS_ERROR = {
    400: {"model": RespuestaError, "description": "La operación no está permitida"},
    401: {"model": RespuestaError, "description": "Sin sesión o sesión vencida"},
    404: {"model": RespuestaError, "description": "No encontrado"},
    503: {"model": RespuestaError, "description": "Sin conexión con la base de datos"}
}
