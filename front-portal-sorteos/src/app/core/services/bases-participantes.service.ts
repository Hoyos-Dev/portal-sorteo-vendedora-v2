import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, switchMap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { BaseParticipantes, BaseParticipantesCreate, CargaArchivoResponse, ParticipanteEnBase } from '../models/base-participantes.model';

@Injectable({ providedIn: 'root' })
export class BasesParticipantesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/bases-participantes`;

  listarBases(): Observable<BaseParticipantes[]> {
    return this.http.get<{ bases: BaseParticipantes[] }>(this.apiUrl).pipe(map(({ bases }) => bases));
  }

  /** Crea la base y le carga el archivo. Si el archivo es rechazado, no deja la base vacía. */
  crearBaseConArchivo(datos: BaseParticipantesCreate, archivo: File): Observable<CargaArchivoResponse> {
    return this.http.post<BaseParticipantes>(this.apiUrl, datos).pipe(
      switchMap(({ base_id }) =>
        this.cargarArchivo(base_id, archivo).pipe(
          catchError((error: HttpErrorResponse) => {
            if (error.status === 0) return throwError(() => error); // sin respuesta: no se sabe si cargó
            return this.eliminarBase(base_id).pipe(
              catchError(() => of(null)),
              switchMap(() => throwError(() => error)),
            );
          }),
        ),
      ),
    );
  }

  eliminarBase(baseId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${baseId}`);
  }

  listarParticipantes(baseId: number): Observable<ParticipanteEnBase[]> {
    return this.http
      .get<{ participantes: ParticipanteEnBase[] }>(`${this.apiUrl}/${baseId}/participantes`)
      .pipe(map(({ participantes }) => participantes));
  }

  private cargarArchivo(baseId: number, archivo: File): Observable<CargaArchivoResponse> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<CargaArchivoResponse>(`${this.apiUrl}/${baseId}/cargar-archivo`, formData);
  }
}
