import { TipoPremio } from '../models/premio.model';

export const TIPOS_PREMIO: { value: TipoPremio; label: string; icono: string }[] = [
  { value: 'monetario', label: 'Monetario', icono: 'pi-dollar' },
  { value: 'fisico', label: 'Físico', icono: 'pi-box' },
  { value: 'bono', label: 'Bono', icono: 'pi-ticket' },
];

export const TIPO_PREMIO_LABEL: Partial<Record<string, string>> = Object.fromEntries(TIPOS_PREMIO.map((t) => [t.value, t.label]));
export const TIPO_PREMIO_ICONO: Partial<Record<string, string>> = Object.fromEntries(TIPOS_PREMIO.map((t) => [t.value, t.icono]));

/** Igual al límite de la API al añadir o quitar unidades. */
export const MAX_AJUSTE_PREMIO = 100_000;
