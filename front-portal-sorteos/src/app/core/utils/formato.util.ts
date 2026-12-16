// Formateadores guardados: crear uno nuevo en cada llamada es costoso
const NUMERO = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const FECHA = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
const FECHA_HORA = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const SIN_DATO = '-';

/** `100000` → `$ 100.000` */
export function formatoPesos(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? SIN_DATO : `$ ${NUMERO.format(valor)}`;
}

/** Los premios monetarios se guardan con el valor como nombre: `"100000"` → `$ 100.000`. Los demás quedan igual. */
export function formatoPremio(nombre: string | null | undefined): string {
  if (!nombre) return SIN_DATO;
  return valorDelPremio(nombre) === null ? nombre : formatoPesos(Number(nombre));
}

/** Valor de un premio cuyo nombre es solo un número; si no, null. */
export function valorDelPremio(nombre: string | null): number | null {
  return nombre && /^\d+$/.test(nombre.trim()) ? Number(nombre) : null;
}

export function formatoFecha(iso: string | null | undefined, conHora = false): string {
  const fecha = iso ? new Date(iso) : null;
  if (!fecha || Number.isNaN(fecha.getTime())) return SIN_DATO;
  return (conHora ? FECHA_HORA : FECHA).format(fecha);
}
