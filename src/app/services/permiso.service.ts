import { Injectable } from '@angular/core';
import { AuthService, PaginaPermiso } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class PermisoService {
  paginas: PaginaPermiso[] = [];

  constructor(private authService: AuthService) {}

  cargar() {
    this.paginas = this.authService.getPaginas();
  }

  tienePermiso(ruta: string) {
    if (ruta === '/dashboard') {
      return true;
    }

    if (this.esSuperUsuario()) {
      return true;
    }

    return this.buscarPermiso(ruta)?.permiso ?? false;
  }

  puedeCrear(ruta: string) {
    if (this.esSuperUsuario()) {
      return true;
    }

    return this.buscarPermiso(ruta)?.crear ?? false;
  }

  puedeEditar(ruta: string) {
    if (this.esSuperUsuario()) {
      return true;
    }

    return this.buscarPermiso(ruta)?.editar ?? false;
  }

  puedeEliminar(ruta: string) {
    if (this.esSuperUsuario()) {
      return true;
    }

    return this.buscarPermiso(ruta)?.eliminar ?? false;
  }

  private buscarPermiso(ruta: string): PaginaPermiso | undefined {
    const rutasRelacionadas = this.obtenerRutasRelacionadas(ruta);

    return this.paginas.find((item) =>
      rutasRelacionadas.some((rutaRelacionada) =>
        rutaRelacionada === item.ruta ||
        rutaRelacionada.startsWith(`${item.ruta}/`) ||
        item.ruta.startsWith(`${rutaRelacionada}/`)
      )
    );
  }

  private obtenerRutasRelacionadas(ruta: string): string[] {
    const relacionadas = [ruta];

    if (ruta === '/personal/cargue' || ruta === '/personal/cargue-curso') {
      relacionadas.push('/personal');
    }

    return relacionadas;
  }

  private esSuperUsuario(): boolean {
    return this.authService.getRol() === 'SUPER';
  }
}
