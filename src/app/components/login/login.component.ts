import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; // 👈 CLAVE
import { AuthService } from '../../services/auth.service';
import { MenuComponent } from "../menu/menu.component";

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,   // 👈 NECESARIO PARA *ngIf, *ngFor, etc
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
  ) { }

  toggleLogin() {
    this.mostrarLogin = !this.mostrarLogin;
    this.errorMensaje = '';
  }

 login() {

  if (!this.usuario || !this.password) {
    this.errorMensaje = 'Debe ingresar usuario y contraseña';
    return;
  }

  this.cargando = true;
  this.errorMensaje = '';

  this.authService.login(this.usuario, this.password).subscribe({

    next: () => {

      this.cargando = false;

      this.router.navigate(['/dashboard']);

    },

    error: (err) => {

      this.cargando = false;

      this.errorMensaje = err;

    }

  });
}
}
