# Guía de Uso - EstadisticasCursosComponent Refactorizado

## 1. Acceso a Datos en el Template

### Datos de Estadísticas
```html
<!-- Estado de carga -->
<div [ngSwitch]="(estadoCarga$$ | async)">
  <div *ngSwitchCase="'idle'">Esperando datos...</div>
  <div *ngSwitchCase="'loading'">
    <app-loading-spinner></app-loading-spinner>
  </div>
  <div *ngSwitchCase="'success'">
    <!-- Mostrar datos -->
  </div>
  <div *ngSwitchCase="'empty'">
    <p class="text-center text-gray-500">No hay datos disponibles</p>
  </div>
  <div *ngSwitchCase="'error'">
    <app-error-message [message]="errorMessage$$ | async"></app-error-message>
  </div>
</div>
```

### Años Disponibles (Dropdown)
```html
<select (change)="seleccionarAnio($event)">
  <option value="">Todos los años</option>
  <option *ngFor="let year of (aniosDisponibles$ | async)" [value]="year">
    {{ year }}
  </option>
</select>
```

### Cursos Disponibles (Filtro)
```html
<div *ngFor="let curso of (cursosDisponibles$ | async)">
  <label>
    <input type="checkbox" [value]="curso" />
    {{ curso }}
  </label>
</div>
```

### Tabla Cruzada Filtrada
```html
<table>
  <thead>
    <tr>
      <th (click)="actualizarOrdenamiento('nombre')">Curso</th>
      <th (click)="actualizarOrdenamiento('cantidad')">Cantidad</th>
      <th (click)="actualizarOrdenamiento('porcentaje')">% Oficial</th>
    </tr>
  </thead>
  <tbody>
    <tr *ngFor="let celda of (tablaCruzadaFiltrada$ | async); trackBy: trackByCruce">
      <td>{{ celda.curso }}</td>
      <td>{{ celda.total }}</td>
      <td>{{ celda.porcentajeLaClasificacion.oficiales | number:'1.1-1' }}%</td>
      <td>
        <button (click)="abrirModalCruce(celda)">Ver Detalles</button>
      </td>
    </tr>
  </tbody>
</table>
```

### Resumen KPI
```html
<div *ngIf="(kpiResumen$ | async) as kpi" class="grid grid-cols-4 gap-4">
  <div class="card">
    <h3>Total Registros</h3>
    <p class="text-3xl font-bold">{{ kpi.totalRegistros }}</p>
  </div>
  <div class="card">
    <h3>Total Años</h3>
    <p class="text-3xl font-bold">{{ kpi.totalAnios }}</p>
  </div>
  <div class="card">
    <h3>Total Cursos</h3>
    <p class="text-3xl font-bold">{{ kpi.totalCursos }}</p>
  </div>
  <div class="card">
    <h3>Promedio por Curso</h3>
    <p class="text-3xl font-bold">{{ kpi.promedioPorCurso }}</p>
  </div>
</div>
```

### Gráficos
```html
<div class="grid grid-cols-2 gap-4">
  <div>
    <canvas #canvasCursosAnio></canvas>
  </div>
  <div>
    <canvas #canvasClasificacionAnio></canvas>
  </div>
  <div>
    <canvas #canvasGlobalGrado></canvas>
  </div>
  <div>
    <canvas #canvasGlobalCurso></canvas>
  </div>
</div>
```

## 2. Búsqueda y Filtrado

### Input de Búsqueda
```html
<input 
  type="text"
  placeholder="Buscar curso o año..."
  (input)="actualizarBusqueda($any($event.target).value)"
  class="px-4 py-2 border rounded"
/>
```

### Botones de Ordenamiento
```html
<div class="flex gap-2 mb-4">
  <button 
    (click)="actualizarOrdenamiento('nombre')"
    [class.active]="(sortBy$ | async) === 'nombre'"
  >
    Nombre
  </button>
  <button 
    (click)="actualizarOrdenamiento('cantidad')"
    [class.active]="(sortBy$ | async) === 'cantidad'"
  >
    Cantidad {{ (sortOrder$ | async) === 'desc' ? '↓' : '↑' }}
  </button>
  <button 
    (click)="actualizarOrdenamiento('porcentaje')"
    [class.active]="(sortBy$ | async) === 'porcentaje'"
  >
    Porcentaje
  </button>
</div>
```

### Filtro por Rango de Años
```html
<div class="flex gap-4 mb-4">
  <input 
    type="number" 
    placeholder="Año inicio"
    #anioInicio
  />
  <input 
    type="number" 
    placeholder="Año fin"
    #anioFin
  />
  <button 
    (click)="filtrarPorRangoAnios(anioInicio.value, anioFin.value)"
    class="bg-blue-500 text-white px-4 py-2 rounded"
  >
    Filtrar
  </button>
</div>
```

### Botón Limpiar Filtros
```html
<button 
  (click)="reiniciarFiltros()"
  class="bg-gray-500 text-white px-4 py-2 rounded"
>
  Limpiar Filtros
</button>
```

## 3. Componente Modal

### Modal Template
```html
<div *ngIf="(modal$$ | async) as modal" 
     [@fadeInOut] 
     class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
  
  <div class="bg-white rounded-lg p-8 max-w-2xl w-full">
    <div class="flex justify-between items-center mb-4">
      <h2 class="text-2xl font-bold">{{ modal.titulo }}</h2>
      <button (click)="cerrarModal()" class="text-gray-500 hover:text-gray-700">
        ✕
      </button>
    </div>

    <!-- Contenido según tipo -->
    <div [ngSwitch]="modal.tipo">
      <!-- Modal de Cruce -->
      <div *ngSwitchCase="'cruce'" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="text-gray-600">Curso</p>
            <p class="text-xl font-bold">{{ modal.data.celda.curso }}</p>
          </div>
          <div>
            <p class="text-gray-600">Año</p>
            <p class="text-xl font-bold">{{ modal.data.celda.anio }}</p>
          </div>
          <div>
            <p class="text-gray-600">Total</p>
            <p class="text-xl font-bold">{{ modal.data.celda.total }}</p>
          </div>
          <div>
            <p class="text-gray-600">% Oficiales</p>
            <p class="text-xl font-bold">{{ modal.data.distribucionPorcentaje.oficiales | number:'1.1-1' }}%</p>
          </div>
        </div>

        <div class="bg-blue-50 p-4 rounded">
          <p class="text-sm text-gray-600">Tendencia</p>
          <p class="text-lg font-semibold">{{ modal.data.tendencia }}</p>
        </div>
      </div>

      <!-- Modal de Clasificación -->
      <div *ngSwitchCase="'clasificacion'" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div class="bg-green-50 p-4 rounded">
            <p class="text-gray-600">Oficiales</p>
            <p class="text-2xl font-bold text-green-700">
              {{ modal.data.distribucion.oficiales.valor }}
            </p>
            <p class="text-sm text-gray-500">
              {{ modal.data.distribucion.oficiales.porcentaje | number:'1.1-1' }}%
            </p>
          </div>
          <div class="bg-amber-50 p-4 rounded">
            <p class="text-gray-600">Suboficiales</p>
            <p class="text-2xl font-bold text-amber-700">
              {{ modal.data.distribucion.suboficiales.valor }}
            </p>
            <p class="text-sm text-gray-500">
              {{ modal.data.distribucion.suboficiales.porcentaje | number:'1.1-1' }}%
            </p>
          </div>
          <div class="bg-red-50 p-4 rounded">
            <p class="text-gray-600">Soldados</p>
            <p class="text-2xl font-bold text-red-700">
              {{ modal.data.distribucion.soldados.valor }}
            </p>
            <p class="text-sm text-gray-500">
              {{ modal.data.distribucion.soldados.porcentaje | number:'1.1-1' }}%
            </p>
          </div>
          <div class="bg-purple-50 p-4 rounded">
            <p class="text-gray-600">Civiles</p>
            <p class="text-2xl font-bold text-purple-700">
              {{ modal.data.distribucion.civiles.valor }}
            </p>
            <p class="text-sm text-gray-500">
              {{ modal.data.distribucion.civiles.porcentaje | number:'1.1-1' }}%
            </p>
          </div>
        </div>
        <p class="text-center text-gray-600">Total: {{ modal.data.total }}</p>
      </div>
    </div>

    <div class="flex justify-end gap-2 mt-6">
      <button 
        (click)="cerrarModal()"
        class="bg-gray-300 hover:bg-gray-400 text-black px-6 py-2 rounded"
      >
        Cerrar
      </button>
    </div>
  </div>
</div>
```

## 4. Export de Datos

### Botón de Exportación
```html
<button 
  (click)="exportarTablaCruzadaCSV()"
  class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2"
>
  <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
    <path d="M3 17a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z"/>
  </svg>
  Descargar CSV
</button>
```

## 5. Ejemplo Completo (Template)

```html
<div class="container mx-auto p-4">
  <h1 class="text-4xl font-bold mb-8">Estadísticas de Cursos</h1>

  <!-- Controls Section -->
  <div class="bg-white rounded-lg shadow p-6 mb-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Seleccionar Año
        </label>
        <select 
          (change)="seleccionarAnio($event)"
          class="w-full px-4 py-2 border border-gray-300 rounded"
        >
          <option value="">Todos los años</option>
          <option *ngFor="let year of (aniosDisponibles$ | async)" [value]="year">
            {{ year }}
          </option>
        </select>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Buscar
        </label>
        <input 
          type="text"
          placeholder="Buscar curso..."
          (input)="actualizarBusqueda($any($event.target).value)"
          class="w-full px-4 py-2 border border-gray-300 rounded"
        />
      </div>

      <div class="flex items-end gap-2">
        <button 
          (click)="reiniciarFiltros()"
          class="flex-1 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
        >
          Limpiar
        </button>
        <button 
          (click)="exportarTablaCruzadaCSV()"
          class="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
        >
          Descargar CSV
        </button>
      </div>
    </div>
  </div>

  <!-- KPI Section -->
  <div *ngIf="(kpiResumen$ | async) as kpi" 
       class="grid grid-cols-4 gap-4 mb-6">
    <div class="bg-blue-50 rounded-lg p-4">
      <p class="text-gray-600 text-sm">Total Registros</p>
      <p class="text-3xl font-bold">{{ kpi.totalRegistros }}</p>
    </div>
    <div class="bg-green-50 rounded-lg p-4">
      <p class="text-gray-600 text-sm">Total Años</p>
      <p class="text-3xl font-bold">{{ kpi.totalAnios }}</p>
    </div>
    <div class="bg-purple-50 rounded-lg p-4">
      <p class="text-gray-600 text-sm">Total Cursos</p>
      <p class="text-3xl font-bold">{{ kpi.totalCursos }}</p>
    </div>
    <div class="bg-orange-50 rounded-lg p-4">
      <p class="text-gray-600 text-sm">Total Grados</p>
      <p class="text-3xl font-bold">{{ kpi.totalGrados }}</p>
    </div>
  </div>

  <!-- State Management -->
  <div [ngSwitch]="(estadoCarga$$ | async)">
    <div *ngSwitchCase="'loading'" class="text-center py-12">
      <div class="inline-block animate-spin">⏳</div>
      <p class="mt-4 text-gray-600">Cargando estadísticas...</p>
    </div>

    <div *ngSwitchCase="'error'" class="bg-red-50 border border-red-200 rounded p-4 mb-6">
      <p class="text-red-700">
        <strong>Error:</strong> {{ (errorMessage$$ | async) }}
      </p>
      <button 
        (click)="refrescarDatos()"
        class="mt-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
      >
        Reintentar
      </button>
    </div>

    <div *ngSwitchCase="'empty'" class="text-center py-12">
      <p class="text-gray-500 text-lg">No hay datos disponibles</p>
    </div>

    <div *ngSwitchCase="'success'">
      <!-- Gráficos -->
      <div class="grid grid-cols-2 gap-6 mb-6">
        <div class="bg-white rounded-lg shadow p-4">
          <canvas #canvasCursosAnio height="300"></canvas>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <canvas #canvasClasificacionAnio height="300"></canvas>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <canvas #canvasGlobalGrado height="300"></canvas>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <canvas #canvasGlobalCurso height="300"></canvas>
        </div>
      </div>

      <!-- Tabla Filtrada -->
      <div class="bg-white rounded-lg shadow overflow-hidden">
        <div class="px-6 py-4 bg-gray-50 border-b">
          <h2 class="text-lg font-semibold">Tabla de Datos</h2>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-100"
                    (click)="actualizarOrdenamiento('nombre')">
                  Curso ↕
                </th>
                <th class="px-6 py-3 text-left text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-100"
                    (click)="actualizarOrdenamiento('cantidad')">
                  Año ↕
                </th>
                <th class="px-6 py-3 text-left text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-100"
                    (click)="actualizarOrdenamiento('cantidad')">
                  Total ↕
                </th>
                <th class="px-6 py-3 text-left text-sm font-medium text-gray-700">
                  % Oficial
                </th>
                <th class="px-6 py-3 text-left text-sm font-medium text-gray-700">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody class="divide-y" *ngIf="(tablaCruzadaFiltrada$ | async) as tabla">
              <tr *ngFor="let celda of tabla; trackBy: trackByCruce"
                  class="hover:bg-gray-50">
                <td class="px-6 py-4 text-sm">{{ celda.curso }}</td>
                <td class="px-6 py-4 text-sm">{{ celda.anio }}</td>
                <td class="px-6 py-4 text-sm font-semibold">{{ celda.total }}</td>
                <td class="px-6 py-4 text-sm">
                  <span class="inline-block px-2 py-1 rounded text-white"
                        [ngClass]="celda.porcentajeLaClasificacion.oficiales > 50 ? 'bg-green-500' : 'bg-orange-500'">
                    {{ celda.porcentajeLaClasificacion.oficiales | number:'1.1-1' }}%
                  </span>
                </td>
                <td class="px-6 py-4 text-sm">
                  <button 
                    (click)="abrirModalCruce(celda)"
                    class="text-blue-500 hover:text-blue-700 underline"
                  >
                    Detalles
                  </button>
                </td>
              </tr>
              <tr *ngIf="tabla.length === 0">
                <td colspan="5" class="px-6 py-4 text-center text-gray-500">
                  No se encontraron resultados
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</div>
```

---

**Refactorización completada con ejemplos listos para usar** ✨
