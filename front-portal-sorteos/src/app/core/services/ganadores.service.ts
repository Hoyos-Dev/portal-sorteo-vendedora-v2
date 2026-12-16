import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AprobarGanadorRequest, GanadorResponse, OperacionGanadorResponse, PagarGanadorRequest } from '../models/ganador.model';

@Injectable({ providedIn: 'root' })
export class GanadoresService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/ganadores`;

  /** Ganadores que pasan por aprobación: monetarios y físicos. Los bonos nacen pagados. */
  listarGestionables(): Observable<GanadorResponse[]> {
    return this.listar(false);
  }

  listarTodos(): Observable<GanadorResponse[]> {
    return this.listar(true);
  }

  private listar(incluirBonos: boolean): Observable<GanadorResponse[]> {
    return this.http
      .get<{ ganadores: GanadorResponse[] }>(this.apiUrl, { params: { incluir_bonos: incluirBonos } })
      .pipe(map(({ ganadores }) => ganadores));
  }

  obtenerGanador(ganadorId: number): Observable<GanadorResponse> {
    return this.http.get<GanadorResponse>(`${this.apiUrl}/${ganadorId}`);
  }

  aprobarGanador(ganadorId: number, datos: AprobarGanadorRequest): Observable<OperacionGanadorResponse> {
    return this.http.post<OperacionGanadorResponse>(`${this.apiUrl}/${ganadorId}/aprobar`, datos);
  }

  pagarGanador(ganadorId: number, datos: PagarGanadorRequest): Observable<OperacionGanadorResponse> {
    return this.http.post<OperacionGanadorResponse>(`${this.apiUrl}/${ganadorId}/pagar`, datos);
  }
}
