import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class SessionService {
  constructor(private authService: AuthService) {}

  getRoles(): string[] {
    return this.authService.getRoles();
  }

  getPermisos(): string[] {
    return this.authService.getPermisos();
  }

  tieneRol(rol: string): boolean {
    return this.getRoles().includes(rol);
  }

  tienePermiso(permiso: string): boolean {
    return this.getPermisos().includes(permiso);
  }

  limpiar() {
    this.authService.logout();
  }
}
