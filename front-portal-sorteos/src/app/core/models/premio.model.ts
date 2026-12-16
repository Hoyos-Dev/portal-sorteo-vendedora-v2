export type TipoPremio = 'monetario' | 'fisico' | 'bono';

export interface PremioCreate {
  nombre_premio: string;
  descripcion: string | null;
  tipo_premio: TipoPremio;
  cantidad_disponible: number;
}

export interface PremioResponse {
  premio_id: number;
  nombre_premio: string;
  descripcion: string | null;
  tipo_premio: TipoPremio;
  /** null = sin límite. */
  cantidad_disponible: number | null;
  /** Disponibles + reservados en sorteos. null = sin límite. */
  cantidad_original: number | null;
  esta_activo: boolean;
  fecha_creacion: string;
  /** Unidades que ya tienen ganador. */
  entregados: number;
  puede_eliminar: boolean;
  motivo_bloqueo: string | null;
}
