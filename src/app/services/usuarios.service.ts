import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BackendConfigService } from './backend-config.service';

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {
  constructor(
    private http: HttpClient,
    private backendConfig: BackendConfigService
  ) {}

  // ========================
  // GRADOS
  // ========================

  getGrados(): Observable<any[]> {
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl('/grados'));
  }

  // ========================
  // DIVISIONES
  // ========================

  getDivisiones(): Observable<any[]> {
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl('/divisiones'));
  }

  // ========================
  // BRIGADAS
  // ========================

  getBrigadas(division:number): Observable<any[]> {
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl(`/brigadas/${division}`));
  }

  // ========================
  // BATALLONES
  // ========================

  getBatallones(brigada:number): Observable<any[]> {
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl(`/batallones/${brigada}`));
  }

  // ========================
  // ROLES
  // ========================

  getRoles(): Observable<any[]> {
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl('/roles'));
  }

  // ========================
  // PAGINAS
  // ========================

  getPaginas(): Observable<any[]> {
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl('/paginas'));
  }

  // ========================
  // CREAR USUARIO
  // ========================

  crearUsuario(data:FormData): Observable<any> {
    return this.http.post(this.backendConfig.buildUsuariosApiUrl('/usuarios'), data);
  }

  // ========================
  // LISTAR USUARIOS
  // ========================

  getUsuarios(): Observable<any[]> {
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl('/usuarios'));
  }
  obtenerUsuarios(){
    return this.http.get<any[]>(this.backendConfig.buildUsuariosApiUrl('/usuarios/permisos'));
  }
  // ========================
// ACTUALIZAR USUARIO
// ========================

actualizarUsuario(id:number, data:FormData): Observable<any> {
  return this.http.put(this.backendConfig.buildUsuariosApiUrl(`/usuarios/${id}`), data);
}
// ========================
// ELIMINAR USUARIO
// ========================

eliminarUsuario(id:number){
  return this.http.delete(this.backendConfig.buildUsuariosApiUrl(`/usuarios/${id}`));
}
}
