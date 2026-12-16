"""Contraseñas (bcrypt) y tokens JWT."""
from datetime import datetime, timedelta, timezone

import bcrypt
from jose import ExpiredSignatureError, JWTError, jwt

from app.core.config import settings
from app.core.errores import NoAutenticado

ALGORITMO = "HS256"
MAX_BYTES_BCRYPT = 72


def _a_bytes(contrasena: str) -> bytes:
    return contrasena.encode("utf-8")[:MAX_BYTES_BCRYPT]


def verificar_contrasena(contrasena: str, hash_guardado: str) -> bool:
    try:
        return bcrypt.checkpw(_a_bytes(contrasena), hash_guardado.strip().encode("utf-8"))
    except ValueError:  # hash vacío o dañado
        return False


def crear_hash(contrasena: str) -> str:
    return bcrypt.hashpw(_a_bytes(contrasena), bcrypt.gensalt()).decode("utf-8")


def crear_token(nombre_usuario: str, rol: str) -> str:
    datos = {"sub": nombre_usuario, "role": rol}
    if settings.ACCESS_TOKEN_EXPIRE > 0:  # con 0 el token no lleva vencimiento
        datos["exp"] = datetime.now(timezone.utc) + timedelta(hours=settings.ACCESS_TOKEN_EXPIRE)
    return jwt.encode(datos, settings.SECRET_KEY, algorithm=ALGORITMO)


def leer_token(token: str) -> str:
    """Devuelve el nombre de usuario del token. Si trae vencimiento, se revisa."""
    try:
        datos = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[ALGORITMO], options={"require_sub": True}
        )
    except ExpiredSignatureError:
        raise NoAutenticado("El token ha expirado")
    except JWTError:
        raise NoAutenticado("No se pudieron validar las credenciales")
    return datos["sub"]
