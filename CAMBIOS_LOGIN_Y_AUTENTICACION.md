# Cambios Realizados En Login Y Autenticacion

## Problema Principal Detectado

El frontend si recibia una respuesta valida del backend, pero no avanzaba correctamente despues del login por dos causas principales:

1. La ruta del login estaba definida como `path: ''` sin `pathMatch: 'full'`.
2. El backend devolvia `paginas` como listas/tuplas y el frontend las interpretaba como objetos.

Con esa combinacion, Angular seguia resolviendo la vista de login y ademas el frontend intentaba navegar a rutas que no necesariamente estaban permitidas.

## Cambios Aplicados

### 1. Correccion del enrutamiento

Archivo: `src/app/app.routes.ts`

- Se agrego `pathMatch: 'full'` a la ruta del login.
- Esto evita que la ruta vacia capture tambien rutas como `/dashboard` o `/usuarios/nuevos`.

### 2. Normalizacion de la respuesta del backend

Archivo: `src/app/services/auth.service.ts`

- Se creo la interfaz `PaginaPermiso`.
- Se agrego logica para convertir respuestas del backend como:

```text
('/usuarios/nuevos', True, True, True, True, True)
```

en objetos con esta forma:

```ts
{
  ruta: '/usuarios/nuevos',
  ver: true,
  permiso: true,
  crear: true,
  editar: true,
  eliminar: true
}
```

- Se agrego `getRutaInicial()` para redirigir al primer modulo realmente permitido.

### 3. Redireccion despues del login

Archivo: `src/app/components/login/login.component.ts`

- Ya no navega siempre a `/dashboard`.
- Ahora navega a la primera ruta habilitada segun la respuesta del backend.

### 4. Endurecimiento del login

Archivo: `src/app/components/login/login.component.ts`

- Se evitan envios duplicados.
- Se normaliza el nombre de usuario con `trim()`.
- Se limpia la contrasena al finalizar el intento.
- Se encapsula el mensaje de error para no exponer valores inesperados.

### 5. Centralizacion de la sesion

Archivos:

- `src/app/services/auth.service.ts`
- `src/app/app.config.ts`
- `src/app/guards/auth.guard.ts`
- `src/app/interceptors/token.interceptor.ts`
- `src/app/services/permiso.service.ts`
- `src/app/services/session-service.service.ts`
- `src/app/components/menu/menu.component.ts`
- `src/app/components/sidebar/sidebar.component.ts`

Cambios:

- El token y los datos de sesion ya no se leen de forma dispersa.
- La sesion se centralizo en `AuthService`.
- Se usa `sessionStorage` para limitar persistencia innecesaria.
- Se mantiene compatibilidad con sesiones antiguas migrando desde `localStorage`.
- El interceptor ya obtiene el token desde `AuthService`.
- Logout ahora limpia solo las claves de sesion relacionadas con autenticacion.

### 6. Configuracion del backend por entorno

Archivos:

- `src/environments/environment.ts`
- `src/environments/environment.development.ts`
- `angular.json`

Cambios:

- La URL del backend ya no esta fija en el servicio.
- Ahora se usa `environment.apiBaseUrl`.
- Se configuraron `fileReplacements` para desarrollo y produccion.

### 7. Limpieza de estructura de layout

Archivos:

- `src/app/app.component.ts`
- `src/app/app.component.html`

Cambios:

- Se elimino el `app-menu` global de `app-root`.
- Ahora el menu se renderiza solo donde corresponde: login o layout privado.
- Esto evita duplicados visuales y comportamientos confusos.

## Estado Actual Esperado

Con la respuesta del backend:

```text
('/dashboard', False, False, False, False, False)
('/usuarios/nuevos', True, True, True, True, True)
('/usuarios/listado', True, True, True, True, True)
```

el sistema ya no debe intentar entrar a `/dashboard`.

Ahora deberia redirigir automaticamente a:

- `/usuarios/nuevos`

o, si esa no existe o no aplica en algun flujo,

- `/usuarios/listado`

segun la primera ruta permitida encontrada.

## Validacion Realizada

Se ejecuto compilacion del proyecto con:

```bash
npm.cmd run build
```

Resultado:

- Compila correctamente.
- Persisten advertencias de presupuesto del bundle y del SCSS del login, pero no bloquean la ejecucion.

## Si Aun No Navega

Si despues de estos cambios aun ves el login:

1. Deten el servidor actual.
2. Vuelve a ejecutar `ng serve` o `npm start`.
3. Haz una recarga dura del navegador.
4. Revisa si la URL cambia despues de iniciar sesion.

Si la URL cambia pero sigues viendo login, el problema seria visual o de layout.
Si la URL no cambia, entonces el problema estaria en tiempo de ejecucion del navegador y conviene revisar consola del browser.
