from fastapi import APIRouter, Depends, File, UploadFile, status

from app.core.errores import RESPUESTAS_ERROR
from app.procesos.auth.dependencias import UsuarioAdmin, exigir_admin
from . import models, service

# Todos los endpoints de este módulo requieren usuario admin
router = APIRouter(dependencies=[Depends(exigir_admin)], responses=RESPUESTAS_ERROR)


@router.post(
    "", response_model=models.BaseParticipantesResponse, status_code=status.HTTP_201_CREATED, summary="Crear una base"
)
async def crear_base(datos: models.BaseParticipantesCreate, usuario: UsuarioAdmin):
    """Crea una base de participantes vacía."""
    return await service.crear_base(datos, usuario.usuario_id)


@router.get("", response_model=models.ListaBasesParticipantesResponse, summary="Listar las bases")
async def listar_bases():
    return await service.listar_bases()


@router.delete("/{base_id}", response_model=models.BaseEliminadaResponse, summary="Eliminar una base")
async def eliminar_base(base_id: int):
    """No se permite si un sorteo la usa. Los ganadores se conservan."""
    return await service.eliminar_base(base_id)


@router.post("/{base_id}/cargar-archivo", response_model=models.CargaArchivoResponse, summary="Cargar participantes")
async def cargar_archivo(base_id: int, archivo: UploadFile = File(..., description="Archivo .xlsx, .xls o .csv")):
    """
    El archivo debe tener las columnas `documento` (o cedula, cc, identificacion) y `nombre`
    (o nombre_completo, nombres). Cada fila es una oportunidad de ganar.
    """
    return await service.cargar_archivo(base_id, archivo)


@router.get(
    "/{base_id}/participantes",
    response_model=models.ListaParticipantesEnBaseResponse,
    summary="Listar los participantes de una base"
)
async def listar_participantes_base(base_id: int):
    return await service.listar_participantes_base(base_id)
