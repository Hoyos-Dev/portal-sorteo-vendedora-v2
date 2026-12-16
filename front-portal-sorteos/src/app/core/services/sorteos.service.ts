import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  EjecutarSorteoResponse,
  EliminarGanadorResponse,
  EliminarSorteoResponse,
  ExcluidoSorteo,
  GanadoresSorteoResponse,
  GanadorManual,
  LimpiarGanadoresResponse,
  ListaSorteosResponse,
  ParticipanteMostrado,
  PendienteSorteo,
  SorteoCreate,
  SorteoResponse,
  SorteoUpdate,
} from '../models/sorteo.model';

// view-game importa este tipo desde aquí
export type { SorteoResponse } from '../models/sorteo.model';

@Injectable({ providedIn: 'root' })
export class SorteosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/sorteos`;

  listarSorteos(): Observable<ListaSorteosResponse> {
    return this.http.get<ListaSorteosResponse>(this.apiUrl);
  }

  /** Personas excluidas de todos los sorteos. */
  /** Sin sorteo, los de todos los sorteos. */
  listarPendientes(sorteoId?: number): Observable<PendienteSorteo[]> {
    const params = sorteoId ? { sorteo_id: sorteoId } : undefined;
    return this.http
      .get<{ pendientes: PendienteSorteo[] }>(`${this.apiUrl}/pendientes`, { params })
      .pipe(map(({ pendientes }) => pendientes));
  }

  listarExcluidos(): Observable<ExcluidoSorteo[]> {
    return this.http.get<{ excluidos: ExcluidoSorteo[] }>(`${this.apiUrl}/excluidos`).pipe(map(({ excluidos }) => excluidos));
  }

  cambiarExcluido(excluidoId: number, estaExcluido: boolean): Observable<ExcluidoSorteo> {
    return this.http.put<ExcluidoSorteo>(`${this.apiUrl}/excluidos/${excluidoId}`, { esta_excluido: estaExcluido });
  }

  obtenerSorteo(sorteoId: number): Observable<SorteoResponse> {
    return this.http.get<SorteoResponse>(`${this.apiUrl}/${sorteoId}`);
  }

  crearSorteo(sorteo: SorteoCreate): Observable<SorteoResponse> {
    return this.http.post<SorteoResponse>(this.apiUrl, sorteo);
  }

  actualizarSorteo(sorteoId: number, sorteo: SorteoUpdate): Observable<SorteoResponse> {
    return this.http.put<SorteoResponse>(`${this.apiUrl}/${sorteoId}`, sorteo);
  }

  eliminarSorteo(sorteoId: number): Observable<EliminarSorteoResponse> {
    return this.http.delete<EliminarSorteoResponse>(`${this.apiUrl}/${sorteoId}`);
  }

  // ---------- Juego ----------

  ejecutarSorteo(sorteoId: number): Observable<EjecutarSorteoResponse> {
    return this.http.post<EjecutarSorteoResponse>(`${this.apiUrl}/${sorteoId}/ejecutar`, {});
  }

  /** Manual espontáneo: muestra una persona sin dejarla como ganadora. */
  mostrarParticipanteManual(sorteoId: number): Observable<ParticipanteMostrado> {
    return this.http.post<ParticipanteMostrado>(`${this.apiUrl}/${sorteoId}/mostrar-participante`, {});
  }

  /** Manual espontáneo: saca un ganador al azar. */
  marcarGanadorManual(sorteoId: number): Observable<GanadorManual> {
    return this.http.post<GanadorManual>(`${this.apiUrl}/${sorteoId}/marcar-ganador`, {});
  }

  // ---------- Ganadores del sorteo ----------

  obtenerGanadoresSorteo(sorteoId: number): Observable<GanadoresSorteoResponse> {
    return this.http.get<GanadoresSorteoResponse>(`${this.apiUrl}/${sorteoId}/ganadores`);
  }

  limpiarGanadoresSorteo(sorteoId: number): Observable<LimpiarGanadoresResponse> {
    return this.http.delete<LimpiarGanadoresResponse>(`${this.apiUrl}/${sorteoId}/ganadores`);
  }

  /** Borra un solo ganador: no vuelve a salir en ese sorteo. */
  eliminarGanadorSorteo(sorteoId: number, ganadorId: number): Observable<EliminarGanadorResponse> {
    return this.http.delete<EliminarGanadorResponse>(`${this.apiUrl}/${sorteoId}/ganadores/${ganadorId}`);
  }

  // ---------- Reportes ----------

  descargarReporteSorteo(sorteoId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${sorteoId}/reporte/excel`, { responseType: 'blob' });
  }

  descargarReporteGlobal(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/reporte/global/excel`, { responseType: 'blob' });
  }
}
