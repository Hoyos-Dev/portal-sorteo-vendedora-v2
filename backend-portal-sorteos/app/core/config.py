"""Parámetros de la aplicación. Cualquiera se puede cambiar desde el archivo .env."""
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

RAIZ = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=RAIZ / ".env", env_file_encoding="utf-8", extra="ignore")

    # Proyecto
    PROJECT_NAME: str = "Portal de Sorteos Gane"
    PROJECT_DESCRIPTION: str = "API para la gestión de sorteos, desde la creación hasta el pago de premios"
    VERSION: str = "2.0.0"

    # Base de datos
    DATABASE_HOST: str
    DATABASE_PORT: int
    DATABASE_NAME: str
    DATABASE_USER: str
    DATABASE_PASSWORD: str
    POOL_SIZE: int = 2  # Conexiones siempre abiertas
    MAX_OVERFLOW: int = 10  # Adicionales cuando hay varios computadores a la vez
    POOL_TIMEOUT: int = 30  # Segundos para conectar
    POOL_RECYCLE: int = 3600  # Segundos antes de renovar una conexión
    SEGUNDOS_ESPERA_BLOQUEO: int = 10  # Espera máxima si hay otra escritura en curso
    TAMANO_LOTE: int = 1000  # Cédulas por consulta al cargar un archivo

    # Seguridad
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE: int = 0  # Horas. 0 = la sesión no vence (se cierra solo con Salir)
    MAX_INTENTOS_FALLIDOS: int = 5
    # El portal se abre desde este computador o desde la red local
    ORIGENES_PERMITIDOS: str = (
        r"^http://(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}"
        r"|172\.(1[6-9]|2[0-9]|3[0-1])\.\d{1,3}\.\d{1,3}):(4200|4201|8000|8001)$"
    )

    # Registro de eventos
    CARPETA_LOGS: Path = RAIZ / "logs"
    DIAS_LOGS: int = 60


settings = Settings()
