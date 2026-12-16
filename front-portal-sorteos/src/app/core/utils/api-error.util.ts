import { HttpErrorResponse } from '@angular/common/http';

/** Mensaje legible de un error del API (FastAPI responde `{detail}`). */
export function mensajeError(error: unknown, porDefecto: string): string {
  if (!(error instanceof HttpErrorResponse)) return porDefecto;
  if (error.status === 0) return 'No se pudo conectar con el servidor. Verifique que la API esté encendida.';

  const detalle: unknown = error.error?.detail;
  if (typeof detalle === 'string' && detalle.trim()) return detalle;
  // 422: lista de validaciones. "Value error, " es un prefijo técnico de pydantic
  if (Array.isArray(detalle) && typeof detalle[0]?.msg === 'string') {
    return detalle[0].msg.replace(/^Value error, /, '');
  }
  return porDefecto;
}
