import { TipoCriterio } from '../models/sorteo.model';

export const TIPOS_CRITERIO: { value: TipoCriterio; label: string }[] = [
  { value: 'por_nombre', label: 'Aleatorio (sorteo normal)' },
  { value: 'manual_espontaneo', label: 'Manual espontáneo' },
];

export const TIPO_CRITERIO_LABEL: Record<string, string> = Object.fromEntries(TIPOS_CRITERIO.map((t) => [t.value, t.label]));

export const MAX_MOSTRAR_GANADORES = 5;
export const MAX_NUMERO_EVENTO = 9999;
