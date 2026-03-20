import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LayoutService } from '../../services/layout.service';
import { PermisoService } from '../../services/permiso.service';

interface SubMenu {
  label: string;
  route: string;
}

interface MenuItem {
  label: string;
  icon: string;
  expanded?: boolean;
  children?: SubMenu[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {

  menu: MenuItem[] = [];
rolUsuario:string = "";
  paginasPermitidas: string[] = [];

  constructor(
    public layout: LayoutService,
    private router: Router,
    private permisoService: PermisoService
  ) {}

  ngOnInit(): void {

    const data = localStorage.getItem('paginas');
    this.rolUsuario = localStorage.getItem("rol") || "";

    if (data) {

      const paginas = JSON.parse(data);

      this.paginasPermitidas = paginas
        .filter((p:any)=>p.ver)
        .map((p:any)=>p.ruta);
      this.permisoService.cargar();
      this.construirMenu();

    }

  }

  construirMenu(){

    this.menu = [

      {
        label:'Inicio',
        icon:'🏠',
        children:[
          {label:'Dashboard', route:'/dashboard'}
        ]
      },

      {
        label:'Usuarios',
        icon:'👤',
        children:[
          {label:'Crear Usuario', route:'/usuarios/nuevos'},
          {label:'Listado Usuarios', route:'/usuarios/listado'}
        ]
      },

      {
        label:'Unidades',
        icon:'🪖',
        children:[
          {label:'Divisiones', route:'/unidades/divisiones'},
          {label:'Brigadas', route:'/unidades/brigadas'},
          {label:'Batallones', route:'/unidades/batallones'}
        ]
      },

      {
        label:'Órdenes',
        icon:'⚔️',
        children:[
          {label:'Crear Orden', route:'/ordenes/crear'},
          {label:'Listado Órdenes', route:'/ordenes/listado'}
        ]
      },

      {
        label:'Calendario',
        icon:'📅',
        children:[
          {label:'Calendario Operacional', route:'/calendario'}
        ]
      },

      {
        label:'Reportes',
        icon:'📊',
        children:[
          {label:'Reportes Generales', route:'/reportes'}
        ]
      },

      {
        label:'Configuración',
        icon:'⚙️',
        children:[
          {label:'Configuración Sistema', route:'/configuracion'}
        ]
      }

    ];

  }

  toggle(item:MenuItem){
    item.expanded = !item.expanded;
  }

  toggleSidebar(){
    this.layout.toggleSidebar();
  }

hasAccess(route:string){
  return this.permisoService.tienePermiso(route);
}

  logout(){

    localStorage.clear();
    this.router.navigate(['']);

  }

  
tieneAccesoMenu(children:any[] | undefined):boolean{

  if(!children){
    return false;
  }

  // si es SUPER ve todo
  if(this.rolUsuario === "SUPER"){
    return true;
  }

  return children.every(c => this.permisoService.tienePermiso(c.route));

}
}