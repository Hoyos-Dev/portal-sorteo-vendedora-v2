from typing import List, Optional

from pydantic import BaseModel, Field


class BaseParticipantesCreate(BaseModel):
    nombre_base: str = Field(..., min_length=1, max_length=200)
    descripcion: Optional[str] = None


class BaseParticipantesResponse(BaseModel):
    base_id: int
    nombre_base: str
    descripcion: Optional[str]
    total_participantes: int
    fecha_creacion: str
    usuario_creador: Optional[str]


class ListaBasesParticipantesResponse(BaseModel):
    bases: List[BaseParticipantesResponse]
    total: int


class CargaArchivoResponse(BaseModel):
    base_id: int
    nombre_base: str
    participantes_nuevos: int
    participantes_existentes: int
    participantes_asignados: int
    total_en_base: int


class ParticipanteEnBase(BaseModel):
    participante_id: int
    cedula: str
    nombre_completo: str
    fecha_asignacion: str


class ListaParticipantesEnBaseResponse(BaseModel):
    base_id: int
    nombre_base: str
    participantes: List[ParticipanteEnBase]
    total: int


class BaseEliminadaResponse(BaseModel):
    base_id: int
    participantes_eliminados: int
