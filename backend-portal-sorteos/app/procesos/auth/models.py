from typing import Optional

from pydantic import BaseModel, Field

from app.core.constantes import TipoRol


class UsuarioInfo(BaseModel):
    nombre_usuario: str
    rol: TipoRol


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioInfo


class LoginForm(BaseModel):
    username: str = Field(..., min_length=1, description="admin, auditoria, tesoreria o sorteos")
    password: Optional[str] = Field(None, description="Solo la necesitan admin y sorteos")


class CurrentUser(BaseModel):
    usuario_id: int
    username: str
    role: TipoRol
    last_active: str


class PasswordChangeRequest(BaseModel):
    old_password: str
    new_password: str = Field(..., min_length=1)


class PasswordChangeResponse(BaseModel):
    usuario: str
    estado_contraseña: str
    fecha_cambio: str
