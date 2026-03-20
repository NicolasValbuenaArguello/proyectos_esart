import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = 'http://127.0.0.1:8000/api/login';

  constructor(private http: HttpClient) {}

  login(usuario: string, password: string): Observable<any> {

    const formData = new FormData();

    formData.append('usuario', usuario);
    formData.append('password', password);

    return this.http.post<any>(this.apiUrl, formData).pipe(

      tap((resp) => {

        // guardar token
        localStorage.setItem('token', resp.access_token);

        // guardar paginas permitidas
        localStorage.setItem('paginas', JSON.stringify(resp.paginas));

        // guardar usuario
        localStorage.setItem('usuario', resp.usuario);

      }),

      catchError(this.handleError)
    );
  }


  logout() {

    localStorage.removeItem('token');
    localStorage.removeItem('paginas');
    localStorage.removeItem('usuario');

  }


  getToken(): string | null {
    return localStorage.getItem('token');
  }


  getPaginas(): any[] {

    const data = localStorage.getItem('paginas');

    return data ? JSON.parse(data) : [];

  }


  private handleError(error: HttpErrorResponse) {

    let mensaje = "Error desconocido";

    if (error.error?.detail) {
      mensaje = error.error.detail;
    }

    return throwError(() => mensaje);
  }

}