from typing import List, Optional

from pydantic import BaseModel, Field, model_validator

from app.core.constantes import MAX_NUMERO_EVENTO, TipoCriterio, TipoEstadoGanador, TipoEstadoSorteo, TipoPremio


class SorteoCreate(BaseModel):
    nombre_sorteo: str = Field(..., min_length=1, max_length=200)
    premio_id: int
    mostrar_ganadores: int = Field(1, ge=1, description="Ganadores por jugada")
    maximo_ganadores: Optional[int] = Field(None, ge=1, description="null = sin límite. Obligatorio si el premio tiene unidades limitadas")
    tipo_criterio: TipoCriterio
    criterio_sorteo: Optional[str] = Field(None, description="Descripción opcional")
    base_participantes_id: Optional[int] = Field(None, description="null = todos los participantes")
    numero_evento: Optional[int] = Field(
        None, ge=1, le=MAX_NUMERO_EVENTO, description="Para cambiar a este sorteo desde el juego (único entre activos)"
    )

    @model_validator(mode='after')
    def validar_mostrar_y_maximo(self):
        if self.maximo_ganadores is not None and self.mostrar_ganadores > self.maximo_ganadores:
            raise ValueError("Los ganadores por jugada no pueden ser más que el máximo de ganadores")
        return self


class SorteoUpdate(BaseModel):
    """Solo se cambian los campos enviados. El premio no se puede cambiar."""
    nombre_sorteo: Optional[str] = Field(None, min_length=1, max_length=200)
    mostrar_ganadores: Optional[int] = Field(None, ge=1)
    maximo_ganadores: Optional[int] = Field(None, ge=1)
    tipo_criterio: Optional[TipoCriterio] = None
    criterio_sorteo: Optional[str] = None
    estado_sorteo: Optional[TipoEstadoSorteo] = None
    base_participantes_id: Optional[int] = None
    numero_evento: Optional[int] = Field(None, ge=1, le=MAX_NUMERO_EVENTO, description="null = quitar el número")


class SorteoResponse(BaseModel):
    sorteo_id: int
    nombre_sorteo: str
    premio_id: int
    premio_a_sortear: str
    mostrar_ganadores: int
    maximo_ganadores: Optional[int]  # null = sin límite
    tipo_criterio: TipoCriterio
    criterio_sorteo: Optional[str]
    estado_sorteo: TipoEstadoSorteo
    fecha_creacion: str
    fecha_ejecucion: Optional[str]
    usuario_creador: Optional[str]
    total_ganadores_actuales: int
    base_participantes_id: Optional[int]
    nombre_base_participantes: Optional[str]
    numero_evento: Optional[int]


class ListaSorteosResponse(BaseModel):
    sorteos: List[SorteoResponse]
    total: int


class SorteoEliminadoResponse(BaseModel):
    sorteo_id: int
    nombre_sorteo: str
    cantidad_ganadores_eliminados: int
    premios_devueltos_al_almacen: int


class ExcluidoResponse(BaseModel):
    excluido_id: int
    sorteo_id: int
    nombre_sorteo: str
    cedula: str
    nombre_completo: str
    esta_excluido: bool  # False = vuelve a participar
    fecha_exclusion: str


class PendienteResponse(BaseModel):
    """Ganador que falta por recibir su premio: sin aprobar, o aprobado y sin pagar."""
    ganador_id: int
    sorteo_id: int
    nombre_sorteo: str
    numero_evento: Optional[int]
    premio_a_sortear: str
    tipo_premio: TipoPremio
    cedula: str
    nombre_completo: str
    estado_proceso: TipoEstadoGanador
    fecha_ganador: str


class ListaPendientesResponse(BaseModel):
    pendientes: List[PendienteResponse]
    total: int


class ExcluidoUpdate(BaseModel):
    esta_excluido: bool = Field(..., description="true = no sale en el sorteo, false = vuelve a participar")


class ListaExcluidosResponse(BaseModel):
    excluidos: List[ExcluidoResponse]
    total: int


# ---------- Juego ----------

class ParticipanteMostradoResponse(BaseModel):
    participante_id: int
    cedula: str
    nombre_completo: str
    es_ganador: bool = False


class GanadorJugada(BaseModel):
    ganador_id: int
    participante_id: int
    cedula: str
    nombre_completo: str
    estado_proceso: TipoEstadoGanador


class EjecutarSorteoResponse(BaseModel):
    sorteo_id: int
    nombre_sorteo: str
    ganadores_seleccionados: int
    fecha_ejecucion: str
    estado: TipoEstadoSorteo
    ganadores: List[GanadorJugada]


class GanadorManualResponse(GanadorJugada):
    es_ganador: bool = True
    sorteo_estado: TipoEstadoSorteo


# ---------- Ganadores de un sorteo ----------

class GanadorSorteo(GanadorJugada):
    valor_premio: Optional[float]
    fecha_ganador: str
    fecha_aprobacion: Optional[str]
    fecha_pago: Optional[str]


class GanadoresSorteoResponse(BaseModel):
    sorteo_id: int
    nombre_sorteo: str
    total_ganadores: int
    ganadores: List[GanadorSorteo]


class GanadoresLimpiadosResponse(BaseModel):
    sorteo_id: int
    nombre_sorteo: str
    cantidad_ganadores_eliminados: int
    estado_nuevo: TipoEstadoSorteo


class GanadorEliminadoResponse(BaseModel):
    sorteo_id: int
    ganador_id: int
    nombre_completo: str
    estado_sorteo: TipoEstadoSorteo
