from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.core.constantes import TipoEstadoGanador, TipoPremio


class AprobarGanadorRequest(BaseModel):
    valor_premio: Optional[Decimal] = Field(None, description="Obligatorio solo en los premios monetarios")
    observaciones: Optional[str] = None


class PagarGanadorRequest(BaseModel):
    metodo_pago: str = Field(..., min_length=1, max_length=50)
    numero_comprobante: str = Field(..., min_length=1, max_length=100)
    observaciones: Optional[str] = None


class GanadorResponse(BaseModel):
    ganador_id: int
    sorteo_id: int
    nombre_sorteo: str
    premio_a_sortear: str
    tipo_premio: TipoPremio
    participante_id: int
    cedula: str
    nombre_completo: str
    estado_proceso: TipoEstadoGanador
    valor_premio: Optional[float]
    fecha_ganador: str
    fecha_aprobacion: Optional[str]
    usuario_aprobador: Optional[str]
    fecha_pago: Optional[str]
    usuario_pagador: Optional[str]
    metodo_pago: Optional[str]
    numero_comprobante: Optional[str]


class ListaGanadoresResponse(BaseModel):
    ganadores: List[GanadorResponse]
    total: int


class OperacionExitosaResponse(BaseModel):
    mensaje: str
    ganador_id: int
    estado_actual: TipoEstadoGanador
