import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { BackendConfigService } from './backend-config.service';

export interface PaginaPermiso {
  ruta: string;
  ver: boolean;
  permiso: boolean;
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly sessionKeys = ['token', 'paginas', 'usuario', 'rol', 'roles', 'permisos'];

  constructor(
    private http: HttpClient,
    private backendConfig: BackendConfigService
  ) {}

  login(usuario: string, password: string): Observable<any> {
    const formData = new FormData();
    formData.append('usuario', usuario);
    formData.append('password', password);

    return this.http.post<any>(this.backendConfig.buildAuthApiUrl('/login'), formData).pipe(
      tap((resp) => {
        const paginasNormalizadas = this.normalizarPaginas(resp?.paginas);

        if (!resp?.access_token) {
          throw new Error('La respuesta del backend no contiene access_token.');
        }

        // Traza temporal sin exponer credenciales ni el token completo.
        console.debug('[AUTH] Login exitoso. Usuario:', resp?.usuario || '(sin usuario)');
        console.debug('[AUTH] Rol recibido:', resp?.rol || '(sin rol)');
        console.debug('[AUTH] Paginas normalizadas:', paginasNormalizadas);

        this.setSessionItem('token', resp.access_token);
        this.setSessionItem('paginas', JSON.stringify(paginasNormalizadas));
        this.setSessionItem('usuario', resp?.usuario);

        if (resp?.rol) {
          this.setSessionItem('rol', resp.rol);
        }

        if (resp?.roles) {
          this.setSessionItem('roles', JSON.stringify(resp.roles));
        }

        if (resp?.permisos) {
          this.setSessionItem('permisos', JSON.stringify(resp.permisos));
        }
      }),
      catchError((error) => this.handleError(error))
    );
  }

  logout() {
    for (const key of this.sessionKeys) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    }
  }

  getToken(): string | null {
    return this.getSessionItem('token');
  }

  getPaginas(): PaginaPermiso[] {
    return this.parsePaginas(this.getSessionItem('paginas'));
  }

  getUsuario(): string {
    return this.getSessionItem('usuario') || '';
  }

  getRol(): string {
    return this.getSessionItem('rol') || '';
  }

  getRoles(): string[] {
    return this.parseStringArray(this.getSessionItem('roles'));
  }

  getPermisos(): string[] {
    return this.parseStringArray(this.getSessionItem('permisos'));
  }

  getRutaInicial(): string {
    const paginas = this.getPaginas();
    const dashboard = paginas.find((pagina) => pagina.ruta === '/dashboard' && pagina.ver);

    if (dashboard) {
      console.debug('[AUTH] Ruta inicial seleccionada: /dashboard');
      return dashboard.ruta;
    }

    const primeraPermitida = paginas.find((pagina) => pagina.ver);
    const ruta = primeraPermitida?.ruta || '/dashboard';
    console.debug('[AUTH] Ruta inicial seleccionada:', ruta, 'Paginas disponibles:', paginas);
    return ruta;
  }

  private setSessionItem(key: string, value: string | null | undefined) {
    if (!value) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
      return;
    }

    sessionStorage.setItem(key, value);
    localStorage.removeItem(key);
  }

  private getSessionItem(key: string): string | null {
    const sessionValue = sessionStorage.getItem(key);

    if (sessionValue !== null) {
      return sessionValue;
    }

    const legacyValue = localStorage.getItem(key);

    if (legacyValue !== null) {
      sessionStorage.setItem(key, legacyValue);
      localStorage.removeItem(key);
    }

    return legacyValue;
  }

  private parsePaginas(data: string | null): PaginaPermiso[] {
    if (!data) {
      return [];
    }

    try {
      const parsed = JSON.parse(data);
      return this.normalizarPaginas(parsed);
    } catch {
      return [];
    }
  }

  private parseStringArray(data: string | null): string[] {
    if (!data) {
      return [];
    }

    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }

  private normalizarPaginas(paginas: unknown): PaginaPermiso[] {
    if (!Array.isArray(paginas)) {
      return [];
    }

    return paginas
      .map((pagina) => this.normalizarPagina(pagina))
      .filter((pagina): pagina is PaginaPermiso => pagina !== null);
  }

  private normalizarPagina(pagina: unknown): PaginaPermiso | null {
    if (Array.isArray(pagina)) {
      const [ruta, ver, permiso, crear, editar, eliminar] = pagina;

      if (typeof ruta !== 'string') {
        return null;
      }

      return {
        ruta,
        ver: Boolean(ver),
        permiso: Boolean(permiso),
        crear: Boolean(crear),
        editar: Boolean(editar),
        eliminar: Boolean(eliminar)
      };
    }

    if (pagina && typeof pagina === 'object') {
      const item = pagina as Partial<PaginaPermiso>;

      if (typeof item.ruta !== 'string') {
        return null;
      }

      return {
        ruta: item.ruta,
        ver: Boolean(item.ver),
        permiso: Boolean(item.permiso),
        crear: Boolean(item.crear),
        editar: Boolean(item.editar),
        eliminar: Boolean(item.eliminar)
      };
    }

    return null;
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

    return throwError(() => 'No fue posible iniciar sesion.');
  }
}
