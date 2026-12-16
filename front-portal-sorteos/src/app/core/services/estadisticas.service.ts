import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { EstadisticasGlobales } from '../models/estadisticas.model';

@Injectable({ providedIn: 'root' })
export class EstadisticasService {
  private readonly http = inject(HttpClient);

  obtenerGlobales(): Observable<EstadisticasGlobales> {
    return this.http.get<EstadisticasGlobales>(`${environment.apiUrl}/estadisticas/globales`);
  }
}
