import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, take } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { MenuComponent } from '../menu/menu.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MenuComponent
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  mostrarLogin = false;
  usuario = '';
  password = '';
  cargando = false;
  errorMensaje = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  toggleLogin() {
    this.mostrarLogin = !this.mostrarLogin;
    this.errorMensaje = '';
  }

  login() {
    // Evita envios duplicados mientras el backend aun responde.
    if (this.cargando) {
      return;
    }

    // Se normaliza solo el usuario para no alterar la contrasena enviada al backend.
    const usuarioNormalizado = this.usuario.trim();
    const passwordActual = this.password;

    if (!usuarioNormalizado || !passwordActual) {
      this.errorMensaje = 'Debe ingresar usuario y contrasena';
      return;
    }

    this.cargando = true;
    this.errorMensaje = '';
    this.usuario = usuarioNormalizado;

    this.authService.login(usuarioNormalizado, passwordActual).pipe(
      take(1),
      // Se limpia la contrasena del estado del componente cuando finaliza el intento.
      finalize(() => {
        this.cargando = false;
        this.password = '';
      })
    ).subscribe({
      next: () => {
        const rutaInicial = this.authService.getRutaInicial();

        // Traza temporal para validar el flujo real despues del login.
        console.debug('[LOGIN] Autenticacion correcta. Ruta inicial calculada:', rutaInicial);

        void this.router.navigateByUrl(rutaInicial).then((navego) => {
          console.debug('[LOGIN] Resultado de navigateByUrl:', navego, 'Ruta actual:', this.router.url);

          if (!navego) {
            this.errorMensaje = 'El sistema autentico al usuario, pero no pudo redirigirlo a un modulo habilitado.';
          }
        }).catch((error) => {
          console.error('[LOGIN] Error durante la navegacion posterior al login:', error);
          this.errorMensaje = 'La autenticacion fue correcta, pero ocurrio un error al abrir el modulo inicial.';
        });
      },
      error: (error: unknown) => {
        this.errorMensaje = this.obtenerMensajeSeguro(error);
      }
    });
  }

  private obtenerMensajeSeguro(error: unknown): string {
    if (typeof error === 'string') {
      const mensaje = error.trim();
      return mensaje || 'No fue posible iniciar sesion. Verifique sus credenciales.';
    }

    return 'No fue posible iniciar sesion. Verifique sus credenciales.';
  }
}
