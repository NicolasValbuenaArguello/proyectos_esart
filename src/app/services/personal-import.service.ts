import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { BackendConfigService } from './backend-config.service';

export interface PersonalImportDraft {
  fileName: string;
  savedAt: string;
  fileExtension?: string;
  fileTypeLabel?: string;
  headers: string[];
  rows: Record<string, string>[];
}

/** Clasificaciones posibles */
export type Clasificacion = 'oficiales' | 'suboficiales' | 'soldados' | 'civiles';

/** Estructura de clasificación */
export interface ClasificacionData {
  oficiales: number;
  suboficiales: number;
  soldados: number;
  civiles: number;
}

/** Interface para cruce de datos Año-Curso-Clasificación */
export interface AnioDesgloseData {
  [curso: string]: ClasificacionData;
}

/** Estadísticas completas de cursos con datos cruzados */
export interface CursoEstadisticas {
  total_registros: number;
  
  // Datos primarios simple (totales)
  por_curso: Record<string, number>;
  por_anio: Record<string, number>;
  por_grado: Record<string, number>;
  clasificacion: ClasificacionData;
  
  // Datos cruzados (doble dimensión)
  por_curso_clasificacion: Record<string, ClasificacionData>;
  por_anio_clasificacion: Record<string, ClasificacionData>;
  por_anio_curso: Record<string, Record<string, number>>;
  por_grado_clasificacion?: Record<string, ClasificacionData>;
  por_curso_grado?: Record<string, Record<string, number>>;
  
  // Datos triple cruzados (Año-Curso-Clasificación) - para análisis detallado
  por_anio_curso_clasificacion?: Record<string, AnioDesgloseData>;
  
  // Metadatos útiles
  metadata?: {
    años_disponibles: string[];
    cursos_disponibles: string[];
    grados_disponibles: string[];
    clasificaciones: Clasificacion[];
    fecha_actualizacion: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class PersonalImportService {
  private readonly storageKey = 'personal_import_draft';

  constructor(
    private http: HttpClient,
    private backendConfig: BackendConfigService
  ) {}

  saveDraft(draft: PersonalImportDraft) {
    localStorage.setItem(this.storageKey, JSON.stringify(draft));
  }

  getDraft(): PersonalImportDraft | null {
    const raw = localStorage.getItem(this.storageKey);

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as PersonalImportDraft;

      if (!Array.isArray(parsed.headers) || !Array.isArray(parsed.rows)) {
        return null;
      }

      return parsed;
    } catch {
      return null;
    }
  }

  clearDraft() {
    localStorage.removeItem(this.storageKey);
  }

  uploadFile(file: File, fileExtension: string, fileTypeLabel: string): Observable<unknown> {
    const formData = new FormData();
    formData.append('archivo', file, file.name);
    formData.append('nombre_archivo', file.name);
    formData.append('extension', fileExtension);
    formData.append('tipo_archivo', fileTypeLabel);

    return this.http.post(this.backendConfig.buildPersonalApiUrl('/personal/importar'), formData).pipe(
      catchError((error) => this.handleError(error))
    );
  }

  uploadCursoFile(file: File, fileExtension: string, fileTypeLabel: string): Observable<unknown> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return this.http.post(this.backendConfig.buildPersonalApiUrl('/cursos/upload'), formData).pipe(
      catchError((error) => this.handleError(error))
    );
  }

  getCursoEstadisticas(): Observable<CursoEstadisticas> {
    return this.http.get<CursoEstadisticas>(this.backendConfig.buildPersonalApiUrl('/cursos/estadisticas')).pipe(
      catchError((error) => this.handleError(error))
    );
  }

  private handleError(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const detalle = error.error?.detail;

      if (typeof detalle === 'string' && detalle.trim()) {
        return throwError(() => detalle.trim());
      }
    }

    if (error instanceof Error && error.message.trim()) {
      return throwError(() => error.message.trim());
    }

    return throwError(() => 'No fue posible enviar el archivo al backend.');
  }
}
