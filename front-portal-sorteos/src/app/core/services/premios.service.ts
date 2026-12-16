import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PremioCreate, PremioResponse } from '../models/premio.model';

@Injectable({ providedIn: 'root' })
export class PremiosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/premios`;

  listarPremiosActivos(): Observable<PremioResponse[]> {
    return this.http.get<{ premios: PremioResponse[] }>(this.apiUrl).pipe(map(({ premios }) => premios.filter((p) => p.esta_activo)));
  }

  crearPremio(premio: PremioCreate): Observable<PremioResponse> {
    return this.http.post<PremioResponse>(this.apiUrl, premio);
  }

  /** Positivo añade unidades, negativo las quita. */
  ajustarCantidad(premioId: number, cantidad: number): Observable<PremioResponse> {
    return this.http.post<PremioResponse>(`${this.apiUrl}/${premioId}/cantidad`, { cantidad });
  }

  eliminarPremio(premioId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${premioId}`);
  }
}
