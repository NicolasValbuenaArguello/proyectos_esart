import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';

import { UsuariosService } from '../../../services/usuarios.service';

@Component({
  selector: 'app-crear-usuario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './crear-usuario.component.html',
  styleUrls: ['./crear-usuario.component.css']
})
export class CrearUsuarioComponent implements OnInit {

  @Input() usuario: any = null;
  @Output() cerrar = new EventEmitter();
  @Output() actualizado = new EventEmitter();

  form!: FormGroup;

  grados: any[] = [];
  divisiones: any[] = [];
  brigadas: any[] = [];
  batallones: any[] = [];
  roles: any[] = [];
  paginas: any[] = [];

  mostrarPermisos = false;

  preview: any = null;
  fotoSeleccionada: any = null;

  servidorArchivos = "http://localhost:9000/files";

  constructor(
    private fb: FormBuilder,
    private usuariosService: UsuariosService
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

  /* =====================================================
     CARGAR DATOS
  ===================================================== */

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

      this.paginas = data.paginas.map((p: any) => {

        const permisoUsuario = this.usuario?.permisos?.find(
          (x: any) => x.pagina === p.nombre
        );

        return {
          ...p,
          tiene_permiso: permisoUsuario?.tiene_permiso ?? false,
          ver: permisoUsuario?.ver ?? false,
          crear: permisoUsuario?.crear ?? false,
          editar: permisoUsuario?.editar ?? false,
          eliminar: permisoUsuario?.eliminar ?? false
        };

      });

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

          this.usuariosService
            .getBrigadas(this.usuario.division_id)
            .subscribe((r: any) => this.brigadas = r);

        }

        if (this.usuario.brigada_id) {

          this.usuariosService
            .getBatallones(this.usuario.brigada_id)
            .subscribe((r: any) => this.batallones = r);

        }

      }

    });

  }

  /* =====================================================
     CARGAR BRIGADAS
  ===================================================== */

  cargarBrigadas() {

    const division = this.form.value.division_id;

    this.usuariosService
      .getBrigadas(division)
      .subscribe(r => this.brigadas = r);

  }

  /* =====================================================
     CARGAR BATALLONES
  ===================================================== */

  cargarBatallones() {

    const brigada = this.form.value.brigada_id;

    this.usuariosService
      .getBatallones(brigada)
      .subscribe(r => this.batallones = r);

  }

  /* =====================================================
     MODAL PERMISOS
  ===================================================== */

  abrirPermisos() {
    this.mostrarPermisos = true;
  }

  cerrarPermisos() {
    this.mostrarPermisos = false;
  }

  /* =====================================================
     FOTO USUARIO
  ===================================================== */

  onFileSelected(event: any) {

    const file = event.target.files[0];

    if (file) {

      this.fotoSeleccionada = file;

      const reader = new FileReader();

      reader.onload = (e: any) => {
        this.preview = e.target.result;
      };

      reader.readAsDataURL(file);
    }

  }

  onDrop(event: any) {

    event.preventDefault();

    const file = event.dataTransfer.files[0];

    this.onFileSelected({ target: { files: [file] } });

  }

  onDragOver(event: any) {
    event.preventDefault();
  }

  /* =====================================================
     GUARDAR USUARIO
  ===================================================== */

  guardar() {

    const formData = new FormData();

    formData.append("nombre_completo", this.form.value.nombre_completo);
    formData.append("correo", this.form.value.correo);
    formData.append("usuario", this.form.value.usuario);

    if (this.form.value.password) {
      formData.append("password", this.form.value.password);
    }

    formData.append("grado_id", this.form.value.grado_id);
    formData.append("division_id", this.form.value.division_id);
    formData.append("brigada_id", this.form.value.brigada_id);
    formData.append("batallon_id", this.form.value.batallon_id);

    formData.append("rol_id", this.form.value.rol_id);

    // ENVIAR TODAS LAS PAGINAS
    formData.append("permisos", JSON.stringify(this.paginas));

    if (this.fotoSeleccionada) {
      formData.append("foto", this.fotoSeleccionada);
    }

    /* =========================
       EDITAR
    ========================= */

    if (this.usuario) {

      this.usuariosService
        .actualizarUsuario(this.usuario.id, formData)
        .subscribe(() => {

          alert("Usuario actualizado");

          this.actualizado.emit();

        });

    }

    /* =========================
       CREAR
    ========================= */

    else {

      this.usuariosService
        .crearUsuario(formData)
        .subscribe(() => {

          alert("Usuario creado");

          this.actualizado.emit();

        });

    }

  }

  /* =====================================================
     FOTO
  ===================================================== */

  obtenerFoto(ruta: string) {

    if (!ruta) {
      return "assets/user.png";
    }

    ruta = ruta.replace("uploads/", "");

    return `${this.servidorArchivos}/${ruta}`;

  }

  /* =====================================================
     TOGGLE ACCESO
  ===================================================== */

  toggleAcceso(p: any) {

    if (p.tiene_permiso) {

      p.ver = true;
      p.crear = true;
      p.editar = true;
      p.eliminar = true;

    } else {

      p.ver = false;
      p.crear = false;
      p.editar = false;
      p.eliminar = false;

    }

  }

  /* =====================================================
     VALIDAR PERMISOS SECUNDARIOS
  ===================================================== */

  togglePermisoSecundario(p: any) {

    if (!p.ver && !p.crear && !p.editar && !p.eliminar) {

      p.tiene_permiso = false;

    }

  }

}