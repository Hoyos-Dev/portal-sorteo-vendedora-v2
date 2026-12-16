"""Punto de entrada de la API."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.errores import registrar_manejadores
from app.core.logging import configurar_logging
from app.db.pool import MySQLConnectionPool
from app.procesos import router_api


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Abre el pool de conexiones al iniciar y lo cierra al terminar."""
    configurar_logging()
    await MySQLConnectionPool.initialize_pool()
    yield
    await MySQLConnectionPool.close_pool()


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.PROJECT_DESCRIPTION,
    version=settings.VERSION,
    lifespan=lifespan,
    swagger_ui_parameters={"displayRequestDuration": True, "docExpansion": "none", "persistAuthorization": True}
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=settings.ORIGENES_PERMITIDOS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=3600,
)

registrar_manejadores(app)
app.include_router(router_api)


@app.get("/health", tags=["Estado"])
async def health_check():
    """Estado de la API y del pool de conexiones."""
    db_status = MySQLConnectionPool.get_status()
    return {
        "status": "healthy" if db_status["available"] else "unhealthy",
        "database": db_status,
        "version": settings.VERSION
    }
