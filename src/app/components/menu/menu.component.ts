import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  imports: [RouterModule],   // 👈 ESTO SOLUCIONA TODO,
  styleUrls: ['./menu.component.css']
})
export class MenuComponent {
   constructor( private router: Router) {}
  logout() {
  localStorage.clear();
  this.router.navigate(['']);
}
}
