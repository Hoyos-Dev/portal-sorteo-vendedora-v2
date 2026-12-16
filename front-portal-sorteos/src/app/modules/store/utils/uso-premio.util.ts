import { PremioResponse } from '../../../core/models/premio.model';

/** En qué están las unidades de un premio. null = sin límite. */
export interface UsoPremio {
  /** Libres: se pueden usar en un sorteo nuevo. */
  libres: number | null;
  /** Reservadas por sorteos que aún no sacan ese ganador. */
  apartados: number | null;
  /** Ya tienen ganador. */
  ganados: number;
  total: number | null;
}

export function usoPremio(premio: PremioResponse): UsoPremio {
  const { cantidad_disponible: libres, cantidad_original: total, entregados: ganados } = premio;
  const apartados = libres === null || total === null ? null : Math.max(0, total - libres - ganados);
  return { libres, apartados, ganados, total };
}
