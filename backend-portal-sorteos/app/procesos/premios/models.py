from typing import Annotated, List, Optional

from pydantic import BaseModel, BeforeValidator, Field

from app.core.constantes import TipoPremio

# null = sin límite. Se acepta -1 con el mismo significado
Cantidad = Annotated[
    Optional[Annotated[int, Field(ge=0)]], BeforeValidator(lambda valor: None if valor == -1 else valor)
]


class PremioCreate(BaseModel):
    nombre_premio: str = Field(..., min_length=1, max_length=200, description="En los monetarios, el valor: 100000")
    descripcion: Optional[str] = None
    tipo_premio: TipoPremio
    cantidad_disponible: Cantidad = None


class AjusteCantidad(BaseModel):
    """Lo único que se puede cambiar de un premio."""
    cantidad: int = Field(..., ge=-100_000, le=100_000, description="Positivo añade unidades, negativo las quita")


class PremioResponse(BaseModel):
    premio_id: int
    nombre_premio: str
    descripcion: Optional[str]
    tipo_premio: TipoPremio
    cantidad_disponible: Optional[int]  # null = sin límite
    cantidad_original: Optional[int]  # Disponible + reservados en sorteos (null = sin límite)
    esta_activo: bool
    fecha_creacion: str
    entregados: int  # Ganadores que tiene el premio
    total_sorteos: int
    puede_eliminar: bool
    motivo_bloqueo: Optional[str]  # Por qué no se puede eliminar


class ListaPremiosResponse(BaseModel):
    premios: List[PremioResponse]
    total: int


class PremioEliminadoResponse(BaseModel):
    premio_id: int
    nombre_premio: str
