import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CrearUsuarioComponent } from '../crear-usuario/crear-usuario.component';
import { PermisoService } from '../../../services/permiso.service';
import { UsuariosService } from '../../../services/usuarios.service';
import { BackendConfigService } from '../../../services/backend-config.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule, CrearUsuarioComponent],
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.css']
})
export class UsuariosComponent implements OnInit {
  usuarios: any[] = [];
  usuarioSeleccionado: any = null;
  usuarioEditar: any = null;
  fotoModal: string | null = null;
  zoom = 1;

  terminoBusqueda = '';
  filtroRol = 'todos';
  filtroDivision = 'todas';
  paginaActual = 1;
  readonly usuariosPorPagina = 6;

  constructor(
    private usuariosService: UsuariosService,
    public permisoService: PermisoService,
    private backendConfig: BackendConfigService
  ) {}

  ngOnInit() {
    this.cargarUsuarios();
  }

  cargarUsuarios() {
    this.usuariosService.obtenerUsuarios().subscribe((response: any) => {
      this.usuarios = response;
      this.paginaActual = 1;
    });
  }

  obtenerFoto(ruta: string) {
    return this.backendConfig.buildFileUrl(ruta);
  }

  abrirPermisos(usuario: any) {
    this.usuarioSeleccionado = usuario;
  }

  cerrarPermisos() {
    this.usuarioSeleccionado = null;
  }

  abrirEditar(usuario: any) {
    this.usuarioEditar = { ...usuario };
  }

  cerrarEditar() {
    this.usuarioEditar = null;
  }

  usuarioActualizado() {
    this.cerrarEditar();
    this.cargarUsuarios();
  }

  verFoto(ruta: string) {
    this.fotoModal = this.obtenerFoto(ruta);
    this.zoom = 1;
    document.addEventListener('keydown', this.cerrarConEsc);
  }

  cerrarFoto() {
    this.fotoModal = null;
    this.zoom = 1;
    document.removeEventListener('keydown', this.cerrarConEsc);
  }

  cerrarConEsc = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      this.cerrarFoto();
    }
  };

  zoomFoto(event: WheelEvent) {
    event.preventDefault();
    this.zoom += event.deltaY < 0 ? 0.1 : -0.1;
    this.zoom = Math.min(4, Math.max(1, this.zoom));
  }

  eliminarUsuario(usuario: any) {
    if (!confirm('¿Seguro que desea eliminar este usuario?')) {
      return;
    }

    this.usuariosService.eliminarUsuario(usuario.id).subscribe(() => {
      alert('Usuario eliminado');
      this.cargarUsuarios();
    });
  }

  getTotalUsuarios(): number {
    return this.usuarios.length;
  }

  getTotalUsuariosFiltrados(): number {
    return this.getUsuariosFiltrados().length;
  }

  getUsuariosActivosConPermisos(): number {
    return this.usuarios.filter((usuario) => Array.isArray(usuario.permisos) && usuario.permisos.length > 0).length;
  }

  getUsuariosSinPermisos(): number {
    return this.usuarios.filter((usuario) => !Array.isArray(usuario.permisos) || usuario.permisos.length === 0).length;
  }

  getCantidadFiltrosActivos(): number {
    let total = 0;

    if (this.terminoBusqueda.trim()) {
      total++;
    }

    if (this.filtroRol !== 'todos') {
      total++;
    }

    if (this.filtroDivision !== 'todas') {
      total++;
    }

    return total;
  }

  getCantidadPermisos(usuario: any): number {
    return Array.isArray(usuario?.permisos) ? usuario.permisos.length : 0;
  }

  getIniciales(nombre: string): string {
    return String(nombre || '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((segmento) => segmento.charAt(0).toUpperCase())
      .join('') || 'US';
  }

  getRolesDisponibles(): string[] {
    return [...new Set(this.usuarios.map((usuario) => usuario.rol).filter(Boolean))].sort();
  }

  getDivisionesDisponibles(): string[] {
    return [...new Set(this.usuarios.map((usuario) => usuario.division).filter(Boolean))].sort();
  }

  getUsuariosFiltrados(): any[] {
    const termino = this.terminoBusqueda.trim().toLowerCase();

    return this.usuarios.filter((usuario) => {
      const coincideBusqueda = !termino || [
        usuario.nombre,
        usuario.usuario,
        usuario.correo,
        usuario.rol,
        usuario.grado,
        usuario.division
      ].some((valor) => String(valor || '').toLowerCase().includes(termino));

      const coincideRol = this.filtroRol === 'todos' || usuario.rol === this.filtroRol;
      const coincideDivision = this.filtroDivision === 'todas' || usuario.division === this.filtroDivision;

      return coincideBusqueda && coincideRol && coincideDivision;
    });
  }

  getTotalPaginas(): number {
    return Math.max(1, Math.ceil(this.getUsuariosFiltrados().length / this.usuariosPorPagina));
  }

  getUsuariosPaginados(): any[] {
    const inicio = (this.paginaActual - 1) * this.usuariosPorPagina;
    return this.getUsuariosFiltrados().slice(inicio, inicio + this.usuariosPorPagina);
  }

  getPaginasVisibles(): number[] {
    return Array.from({ length: this.getTotalPaginas() }, (_, indice) => indice + 1);
  }

  getRangoActual(): string {
    const total = this.getTotalUsuariosFiltrados();

    if (!total) {
      return '0-0';
    }

    const inicio = (this.paginaActual - 1) * this.usuariosPorPagina + 1;
    const fin = Math.min(this.paginaActual * this.usuariosPorPagina, total);

    return `${inicio}-${fin}`;
  }

  aplicarFiltros() {
    this.paginaActual = 1;
  }

  limpiarFiltros() {
    this.terminoBusqueda = '';
    this.filtroRol = 'todos';
    this.filtroDivision = 'todas';
    this.paginaActual = 1;
  }

  cambiarPagina(pagina: number) {
    if (pagina < 1 || pagina > this.getTotalPaginas()) {
      return;
    }

    this.paginaActual = pagina;
  }
}
