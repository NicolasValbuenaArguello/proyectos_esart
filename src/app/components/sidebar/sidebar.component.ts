import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LayoutService } from '../../services/layout.service';
import { PermisoService } from '../../services/permiso.service';
import { AuthService } from '../../services/auth.service';

interface SubMenu {
  label: string;
  route: string;
}

interface MenuItem {
  label: string;
  icon: string;
  accent: string;
  route?: string;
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
  rolUsuario = '';
  paginasPermitidas: string[] = [];

  constructor(
    public layout: LayoutService,
    private router: Router,
    private permisoService: PermisoService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    const paginas = this.authService.getPaginas();
    this.rolUsuario = this.authService.getRol();

    if (paginas.length > 0) {
      this.paginasPermitidas = paginas
        .filter((pagina) => pagina.ver)
        .map((pagina) => pagina.ruta);

      this.permisoService.cargar();
    }

    this.construirMenu();
    this.expandirMenuActivo();
  }

  construirMenu() {
    this.menu = [
      {
        label: 'Inicio',
        icon: 'home',
        accent: 'sky',
        route: '/dashboard'
      },
      {
        label: 'Usuarios',
        icon: 'users',
        accent: 'ice',
        children: [
          { label: 'Crear Usuario', route: '/usuarios/nuevos' },
          { label: 'Listado Usuarios', route: '/usuarios/listado' }
        ]
      },
      {
        label: 'Personal',
        icon: 'users',
        accent: 'glow',
        children: [
          { label: 'Cargue de personal', route: '/personal/cargue' },
          { label: 'Cargue de curso', route: '/personal/cargue-curso' },
          { label: 'Estadísticas de cursos', route: '/personal/estadisticas' }
        ]
      },
      {
        label: 'Unidades',
        icon: 'shield',
        accent: 'steel',
        children: [
          { label: 'Divisiones', route: '/unidades/divisiones' },
          { label: 'Brigadas', route: '/unidades/brigadas' },
          { label: 'Batallones', route: '/unidades/batallones' }
        ]
      },
      {
        label: 'Ordenes',
        icon: 'target',
        accent: 'glow',
        children: [
          { label: 'Crear Orden', route: '/ordenes/crear' },
          { label: 'Listado Ordenes', route: '/ordenes/listado' }
        ]
      },
      {
        label: 'Calendario',
        icon: 'calendar',
        accent: 'sky',
        children: [
          { label: 'Calendario Operacional', route: '/calendario' }
        ]
      },
      {
        label: 'Reportes',
        icon: 'chart',
        accent: 'ice',
        children: [
          { label: 'Reportes Generales', route: '/reportes' }
        ]
      },
      {
        label: 'Configuracion',
        icon: 'gear',
        accent: 'steel',
        children: [
          { label: 'Configuracion Sistema', route: '/configuracion' }
        ]
      }
    ];
  }

  toggle(item: MenuItem) {
    item.expanded = !item.expanded;
  }

  toggleSidebar() {
    this.layout.toggleSidebar();
  }

  hasAccess(route: string) {
    return this.permisoService.tienePermiso(route);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['']);
  }

  tieneAccesoMenu(children: SubMenu[] | undefined): boolean {
    if (!children) {
      return false;
    }

    if (this.rolUsuario === 'SUPER') {
      return true;
    }

    return children.some((child) => this.permisoService.tienePermiso(child.route));
  }

  tieneAccesoItem(item: MenuItem): boolean {
    if (item.route) {
      return this.permisoService.tienePermiso(item.route);
    }

    return this.tieneAccesoMenu(item.children);
  }

  getVisibleChildren(children: SubMenu[] | undefined): SubMenu[] {
    if (!children) {
      return [];
    }

    if (this.rolUsuario === 'SUPER') {
      return children;
    }

    return children.filter((child) => this.permisoService.tienePermiso(child.route));
  }

  isRouteActive(route: string): boolean {
    return this.router.url === route || this.router.url.startsWith(`${route}/`);
  }

  private expandirMenuActivo() {
    for (const item of this.menu) {
      if (!item.children?.length) {
        item.expanded = false;
        continue;
      }

      item.expanded = this.getVisibleChildren(item.children).some((child) => this.isRouteActive(child.route));
    }
  }
}
