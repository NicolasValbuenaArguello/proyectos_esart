import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { UsuariosService } from '../../../services/usuarios.service';
import { BackendConfigService } from '../../../services/backend-config.service';

interface PaginaConfig {
  nombre: string;
  ruta: string;
  tiene_permiso: boolean;
  ver: boolean;
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
}

@Component({
  selector: 'app-crear-usuario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './crear-usuario.component.html',
  styleUrls: ['./crear-usuario.component.css']
})
export class CrearUsuarioComponent implements OnInit {
  @Input() usuario: any = null;
  @Output() cerrar = new EventEmitter<void>();
  @Output() actualizado = new EventEmitter<void>();

  form!: FormGroup;

  grados: any[] = [];
  divisiones: any[] = [];
  brigadas: any[] = [];
  batallones: any[] = [];
  roles: any[] = [];
  paginas: PaginaConfig[] = [];
  paginasBackend: any[] = []; // Guardar las páginas originales del backend

  mostrarPermisos = false;
  preview: string | null = null;
  fotoSeleccionada: File | null = null;

  constructor(
    private fb: FormBuilder,
    private usuariosService: UsuariosService,
    private backendConfig: BackendConfigService
  ) {}

  ngOnInit() {
    this.form = this.fb.group({
      nombre_completo: [''],
      correo: [''],
      usuario: [''],
      password: [''],
      grado_id: [''],
      division_id: [''],
      brigada_id: [''],
      batallon_id: [''],
      rol_id: ['']
    });

    this.cargarDatos();
  }

  cargarDatos() {
    forkJoin({
      grados: this.usuariosService.getGrados(),
      divisiones: this.usuariosService.getDivisiones(),
      roles: this.usuariosService.getRoles(),
      paginas: this.usuariosService.getPaginas()
    }).subscribe((data: any) => {
      this.grados = data.grados;
      this.divisiones = data.divisiones;
      this.roles = data.roles;

      // Guardar las páginas originales del backend
      this.paginasBackend = data.paginas || [];

      const paginasBase = this.paginasBackend.map((pagina: any) => {
        const permisoUsuario = this.usuario?.permisos?.find((permiso: any) => permiso.pagina === pagina.nombre);

        return {
          ...pagina,
          tiene_permiso: permisoUsuario?.tiene_permiso ?? false,
          ver: permisoUsuario?.ver ?? false,
          crear: permisoUsuario?.crear ?? false,
          editar: permisoUsuario?.editar ?? false,
          eliminar: permisoUsuario?.eliminar ?? false
        };
      });

      this.paginas = this.asegurarPaginasEspeciales(paginasBase);

      if (this.usuario) {
        this.form.patchValue({
          nombre_completo: this.usuario.nombre,
          correo: this.usuario.correo,
          usuario: this.usuario.usuario,
          grado_id: this.usuario.grado_id,
          division_id: this.usuario.division_id,
          brigada_id: this.usuario.brigada_id,
          batallon_id: this.usuario.batallon_id,
          rol_id: this.usuario.rol_id
        });

        this.preview = this.obtenerFoto(this.usuario.foto);

        if (this.usuario.division_id) {
          this.usuariosService.getBrigadas(this.usuario.division_id)
            .subscribe((response: any) => this.brigadas = response);
        }

        if (this.usuario.brigada_id) {
          this.usuariosService.getBatallones(this.usuario.brigada_id)
            .subscribe((response: any) => this.batallones = response);
        }
      }
    });
  }

  cargarBrigadas() {
    const division = this.form.value.division_id;
    this.form.patchValue({ brigada_id: '', batallon_id: '' });
    this.batallones = [];

    if (!division) {
      this.brigadas = [];
      return;
    }

    this.usuariosService.getBrigadas(division).subscribe((response) => this.brigadas = response);
  }

  cargarBatallones() {
    const brigada = this.form.value.brigada_id;
    this.form.patchValue({ batallon_id: '' });

    if (!brigada) {
      this.batallones = [];
      return;
    }

    this.usuariosService.getBatallones(brigada).subscribe((response) => this.batallones = response);
  }

  abrirPermisos() {
    this.mostrarPermisos = true;
  }

  cerrarPermisos() {
    this.mostrarPermisos = false;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.fotoSeleccionada = file;
    const reader = new FileReader();

    reader.onload = (loadEvent) => {
      this.preview = String(loadEvent.target?.result || '');
    };

    reader.readAsDataURL(file);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];

    if (!file) {
      return;
    }

    this.onFileSelected({ target: { files: [file] } } as unknown as Event);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  guardar() {
    const formData = new FormData();
    formData.append('nombre_completo', this.form.value.nombre_completo);
    formData.append('correo', this.form.value.correo);
    formData.append('usuario', this.form.value.usuario);

    if (this.form.value.password) {
      formData.append('password', this.form.value.password);
    }

    formData.append('grado_id', this.form.value.grado_id);
    formData.append('division_id', this.form.value.division_id);
    formData.append('brigada_id', this.form.value.brigada_id);
    formData.append('batallon_id', this.form.value.batallon_id);
    formData.append('rol_id', this.form.value.rol_id);

    // Filtrar solo las páginas que existen en el backend, excluyendo las páginas especiales agregadas
    const permisosValidos = this.paginas.filter(pagina =>
      this.paginasBackend.some(paginaBackend => paginaBackend.nombre === pagina.nombre)
    );

    formData.append('permisos', JSON.stringify(permisosValidos));

    if (this.fotoSeleccionada) {
      formData.append('foto', this.fotoSeleccionada);
    }

    if (this.usuario) {
      this.usuariosService.actualizarUsuario(this.usuario.id, formData).subscribe(() => {
        alert('Usuario actualizado');
        this.actualizado.emit();
      });
      return;
    }

    this.usuariosService.crearUsuario(formData).subscribe(() => {
      alert('Usuario creado');
      this.actualizado.emit();
    });
  }

  obtenerFoto(ruta: string) {
    return this.backendConfig.buildFileUrl(ruta);
  }

  toggleAcceso(pagina: PaginaConfig) {
    if (pagina.tiene_permiso) {
      pagina.ver = true;
      pagina.crear = true;
      pagina.editar = true;
      pagina.eliminar = true;
      return;
    }

    pagina.ver = false;
    pagina.crear = false;
    pagina.editar = false;
    pagina.eliminar = false;
  }

  togglePermisoSecundario(pagina: PaginaConfig) {
    if (!pagina.ver && !pagina.crear && !pagina.editar && !pagina.eliminar) {
      pagina.tiene_permiso = false;
    }
  }

  getTituloFormulario(): string {
    return this.usuario ? 'Editar usuario' : 'Crear usuario';
  }

  getSubtituloFormulario(): string {
    return this.usuario
      ? 'Actualice informacion general, imagen y permisos de acceso institucional.'
      : 'Registre un nuevo usuario y configure sus permisos antes de guardarlo.';
  }

  getPermisosActivos(): number {
    return this.paginas.filter((pagina) => pagina.tiene_permiso).length;
  }

  getPermisosDisponibles(): number {
    return this.paginas.length;
  }

  getResumenUbicacion(): string {
    const division = this.divisiones.find((item) => String(item.id) === String(this.form?.value.division_id))?.codigo;
    const brigada = this.brigadas.find((item) => String(item.id) === String(this.form?.value.brigada_id))?.codigo;
    const batallon = this.batallones.find((item) => String(item.id) === String(this.form?.value.batallon_id))?.codigo;

    return [division, brigada, batallon].filter(Boolean).join(' / ') || 'Pendiente de seleccionar';
  }

  private asegurarPaginasEspeciales(paginas: any[]): PaginaConfig[] {
    const paginaPersonal = paginas.find((pagina) => pagina.ruta === '/personal/cargue');
    const paginaCurso = paginas.find((pagina) => pagina.ruta === '/personal/cargue-curso');

    if (!paginaPersonal) {
      paginas.push({
        nombre: 'Cargue de personal',
        ruta: '/personal/cargue',
        tiene_permiso: false,
        ver: false,
        crear: false,
        editar: false,
        eliminar: false
      });
    }

    if (!paginaCurso) {
      paginas.push({
        nombre: 'Cargue de curso',
        ruta: '/personal/cargue-curso',
        tiene_permiso: false,
        ver: false,
        crear: false,
        editar: false,
        eliminar: false
      });
    }

    return paginas.sort((actual, siguiente) => String(actual.nombre).localeCompare(String(siguiente.nombre)));
  }
}
