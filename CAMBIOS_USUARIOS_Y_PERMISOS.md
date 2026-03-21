# Cambios En Usuarios, Permisos Y Sidebar

## Objetivo

Se mejoro el modulo de usuarios para que tuviera una interfaz mas limpia, responsiva y coherente con el nuevo estilo del sistema. Tambien se ajusto la logica de permisos para incluir el nuevo modulo de `Cargue de personal` y `Cargue de curso` y validarlo correctamente desde el sidebar.

## Archivos Actualizados

- `src/app/components/usuarios/usuarios/usuarios.component.ts`
- `src/app/components/usuarios/usuarios/usuarios.component.html`
- `src/app/components/usuarios/usuarios/usuarios.component.css`
- `src/app/components/usuarios/crear-usuario/crear-usuario.component.ts`
- `src/app/components/usuarios/crear-usuario/crear-usuario.component.html`
- `src/app/components/usuarios/crear-usuario/crear-usuario.component.css`
- `src/app/services/permiso.service.ts`

## Mejoras En El Listado De Usuarios

### Diseno

- Se reemplazo el listado anterior por tarjetas mas limpias y visualmente consistentes.
- Se agregaron tarjetas de resumen al inicio del modulo.
- Se mejoro la organizacion de datos del usuario con bloques visuales mas claros.
- Se redisenaron los modales de permisos y visor de imagen.

### Responsividad

- El grid ahora se adapta automaticamente a tablet y movil.
- Las acciones se apilan correctamente en pantallas pequenas.
- Los modales ajustan su estructura en resoluciones reducidas.

## Mejoras En Crear / Editar Usuario

### Diseno

- Se rehizo el formulario con una composicion mas moderna.
- El panel de foto ahora tiene una zona de carga mas clara.
- El formulario y el modal de permisos siguen la misma identidad visual del login y sidebar.

### Responsividad

- El layout cambia de dos columnas a una sola columna en resoluciones medianas y pequenas.
- Los botones pasan a ancho completo en movil.

## Permiso Para El Nuevo Modulo De Personal

### En Configuracion De Permisos

En `crear-usuario.component.ts` se agrego una normalizacion para asegurar que exista la pagina:

- `Cargue de personal`
- ruta: `/personal/cargue`
- `Cargue de curso`
- ruta: `/personal/cargue-curso`

Esto significa que, aunque el backend todavia no devuelva esa pagina en su catalogo, el formulario de permisos la mostrara para poder configurarla.

**Nota importante**: Solo las páginas que existen en el catálogo del backend se envían al guardar. Las páginas especiales agregadas para la UI (como "Cargue de curso" si no existe en el backend) se filtran antes de enviar los permisos.

## Validacion Correcta En Sidebar

En `permiso.service.ts` se mejoro la busqueda de permisos:

- ahora compara rutas exactas,
- rutas hijas,
- y rutas relacionadas para el caso de `/personal/cargue` y `/personal/cargue-curso`.

Esto ayuda a que el sidebar muestre correctamente el submenu de `Personal` cuando el usuario tenga acceso.

## Filtrado De Permisos Al Guardar

Se implemento un mecanismo para filtrar los permisos antes de enviarlos al backend:

- Se guardan las páginas originales que vienen del backend (`paginasBackend`)
- Las páginas especiales agregadas por `asegurarPaginasEspeciales()` solo se muestran en la UI
- Al guardar, solo se envían las páginas que existen en el catálogo del backend
- Esto evita errores "Permisos inválidos" cuando se agregan nuevas páginas que aún no existen en el backend

## Resultado Esperado

- El modulo de usuarios se ve mas ordenado y profesional.
- El formulario de crear/editar usuario es mas claro y responsivo.
- El permiso de `Cargue de personal` y `Cargue de curso` aparecen en la configuracion de accesos.
- El sidebar valida mejor esos permisos y muestra el submenu correspondiente.
- Los permisos se filtran correctamente al guardar, evitando errores del backend por páginas no existentes.

## Problemas Solucionados

### Error 400 "Permisos inválidos" al editar usuarios

**Problema**: Cuando se agregaron nuevas páginas especiales (como "Cargue de curso") al formulario de permisos, estas se enviaban al backend aunque no existieran en su catálogo, causando errores de validación.

**Solución**: Se implementó un sistema de filtrado que:
- Guarda las páginas originales del backend por separado
- Muestra páginas especiales en la UI para configuración futura
- Filtra los permisos al guardar, enviando solo páginas existentes en el backend

**Resultado**: Los usuarios se pueden editar sin errores, manteniendo compatibilidad con versiones futuras del backend.

## Validacion

Se valido compilando el proyecto con:

```bash
npm.cmd run build
```

El proyecto compila correctamente. Las advertencias restantes corresponden a presupuestos de estilos ya definidos en el proyecto, pero no bloquean el funcionamiento.
