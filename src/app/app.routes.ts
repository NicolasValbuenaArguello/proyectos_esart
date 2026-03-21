import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login.component';
import { NosotrosComponent } from './components/nosotros/nosotros.component';

import { DashboardComponent } from './components/dashboard/dashboard.component';

import { ListadoPlataformasComponent } from './components/plataformas/listado-plataformas/listado-plataformas.component';

import { CrearUsuarioComponent } from './components/usuarios/crear-usuario/crear-usuario.component';

import { PrivateLayoutComponent } from './layouts/private-layout/private-layout.component';

import { authGuard } from './guards/auth.guard';
import { UsuariosComponent } from './components/usuarios/usuarios/usuarios.component';

export const routes: Routes = [

{ path:'', component:LoginComponent, pathMatch: 'full' },

{ path:'nosotros', component:NosotrosComponent },

{
  path:'',
  component:PrivateLayoutComponent,
  canActivate:[authGuard],

  children:[

    { path:'dashboard', component:DashboardComponent },

    // USUARIOS
    { path:'usuarios/nuevos', component:CrearUsuarioComponent },
    { path:'usuarios/listado', component:UsuariosComponent },

    // PERSONAL
    {
      path:'personal/cargue',
      loadComponent: () => import('./components/personal/cargue-personal/cargue-personal.component')
        .then((module) => module.CarguePersonalComponent)
    },
    {
      path:'personal/cargue-curso',
      loadComponent: () => import('./components/personal/cargue-curso/cargue-curso.component')
        .then((module) => module.CargueCursoComponent)
    },
    {
      path:'personal/estadisticas',
      loadComponent: () => import('./components/personal/estadisticas-cursos/estadisticas-cursos.component')
        .then((module) => module.EstadisticasCursosComponent)
    },


    // UNIDADES
    { path:'unidades/divisiones', component:ListadoPlataformasComponent },
    { path:'unidades/brigadas', component:ListadoPlataformasComponent },
    { path:'unidades/batallones', component:ListadoPlataformasComponent },

    // ORDENES
    { path:'ordenes/crear', component:DashboardComponent },
    { path:'ordenes/listado', component:ListadoPlataformasComponent },

    { path:'calendario', component:DashboardComponent },

    { path:'reportes', component:DashboardComponent },

    { path:'configuracion', component:DashboardComponent }

  ]

},

{ path:'**', redirectTo:'' }

];
