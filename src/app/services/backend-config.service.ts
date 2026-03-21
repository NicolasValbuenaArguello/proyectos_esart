import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BackendConfigService {
  readonly authApiBaseUrl = environment.authApiBaseUrl;
  readonly usuariosApiBaseUrl = environment.usuariosApiBaseUrl;
  readonly personalApiBaseUrl = environment.personalApiBaseUrl;
  readonly filesBaseUrl = environment.filesBaseUrl;

  buildAuthApiUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.authApiBaseUrl}${normalizedPath}`;
  }

  buildUsuariosApiUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.usuariosApiBaseUrl}${normalizedPath}`;
  }

  buildPersonalApiUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.personalApiBaseUrl}${normalizedPath}`;
  }

  buildFileUrl(filePath: string | null | undefined): string {
    if (!filePath) {
      return 'assets/user.png';
    }

    const normalizedPath = String(filePath).replace(/^uploads\//, '');
    return `${this.filesBaseUrl}/${normalizedPath}`;
  }
}
