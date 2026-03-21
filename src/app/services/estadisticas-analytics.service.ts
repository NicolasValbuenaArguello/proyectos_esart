import { Injectable } from '@angular/core';
import { CursoEstadisticas, ClasificacionData, Clasificacion } from './personal-import.service';

/**
 * Estructura para filtros dinámicos
 */
export interface FiltrosEstadisticas {
  curso?: string;
  anio?: string;
  grado?: string;
  clasificacion?: Clasificacion;
}

/**
 * Resultado de un cruce dinámico de datos
 */
export interface CruceResults {
  total: number;
  porcentaje: number;
  detalles?: Record<string, any>;
}

/**
 * Datos para tabla cruzada (Curso × Año con clasificaciones)
 */
export interface TablacruzadaCell {
  curso: string;
  anio: string;
  total: number;
  clasificaciones: ClasificacionData;
  porcentajeLaClasificacion: Record<Clasificacion, number>;
}

/**
 * Servicio para análisis dinámico y cruces de datos de estadísticas
 */
@Injectable({
  providedIn: 'root'
})
export class EstadisticasAnalyticsService {

  constructor() { }

  /**
   * Obtiene metadatos disponibles (años, cursos, grados, etc.)
   */
  obtenerMetadatos(stats: CursoEstadisticas): {
    años: string[];
    cursos: string[];
    grados: string[];
    clasificaciones: Clasificacion[];
  } {
    return {
      años: Object.keys(stats.por_anio).sort().reverse(),
      cursos: Object.keys(stats.por_curso).sort(),
      grados: Object.keys(stats.por_grado).sort(),
      clasificaciones: ['oficiales', 'suboficiales', 'soldados', 'civiles']
    };
  }

  /**
   * Crea tabla cruzada: Curso × Año con detalles de clasificación
   */
  crearTablaCruzada(stats: CursoEstadisticas): TablacruzadaCell[] {
    const resultado: TablacruzadaCell[] = [];
    const años = Object.keys(stats.por_anio).sort().reverse();
    const cursos = Object.keys(stats.por_curso).sort();

    for (const anio of años) {
      for (const curso of cursos) {
        const total = stats.por_anio_curso[anio]?.[curso] || 0;
        
        // Obtener clasificaciones para este cruce específico
        const clasificacionesAnio = stats.por_anio_clasificacion[anio] || {};
        const clasificacionesCurso = stats.por_curso_clasificacion[curso] || {};
        
        // Intentar obtener el triple cruce si está disponible
        const triplecruce = stats.por_anio_curso_clasificacion?.[anio]?.[curso];
        
        const clasificaciones: ClasificacionData = triplecruce || {
          oficiales: Math.round((clasificacionesAnio.oficiales || 0) * (total / (stats.por_anio[anio] || 1))),
          suboficiales: Math.round((clasificacionesAnio.suboficiales || 0) * (total / (stats.por_anio[anio] || 1))),
          soldados: Math.round((clasificacionesAnio.soldados || 0) * (total / (stats.por_anio[anio] || 1))),
          civiles: Math.round((clasificacionesAnio.civiles || 0) * (total / (stats.por_anio[anio] || 1)))
        };

        const porcentajeLaClasificacion: Record<Clasificacion, number> = {
          oficiales: total > 0 ? (clasificaciones.oficiales / total) * 100 : 0,
          suboficiales: total > 0 ? (clasificaciones.suboficiales / total) * 100 : 0,
          soldados: total > 0 ? (clasificaciones.soldados / total) * 100 : 0,
          civiles: total > 0 ? (clasificaciones.civiles / total) * 100 : 0
        };

        if (total > 0) {
          resultado.push({
            curso,
            anio,
            total,
            clasificaciones,
            porcentajeLaClasificacion
          });
        }
      }
    }

    return resultado;
  }

  /**
   * Obtiene detalles de un cruce específico (curso + año)
   */
  obtenerDetalleCruceAnoCurso(
    stats: CursoEstadisticas,
    anio: string,
    curso: string
  ): TablacruzadaCell | null {
    const tablaCruzada = this.crearTablaCruzada(stats);
    return tablaCruzada.find(c => c.anio === anio && c.curso === curso) || null;
  }

  /**
   * Filtra datos según criterios y retorna totales
   */
  filtrar(stats: CursoEstadisticas, filtros: FiltrosEstadisticas): CruceResults {
    let total = 0;

    if (filtros.curso && filtros.anio) {
      // Cruce más específico: curso + año
      total = stats.por_anio_curso[filtros.anio]?.[filtros.curso] || 0;
    } else if (filtros.curso) {
      total = stats.por_curso[filtros.curso] || 0;
    } else if (filtros.anio) {
      total = stats.por_anio[filtros.anio] || 0;
    } else if (filtros.grado) {
      total = stats.por_grado[filtros.grado] || 0;
    } else if (filtros.clasificacion) {
      total = stats.clasificacion[filtros.clasificacion] || 0;
    } else {
      total = stats.total_registros;
    }

    const porcentaje = stats.total_registros > 0 ? (total / stats.total_registros) * 100 : 0;

    return {
      total,
      porcentaje: Math.round(porcentaje * 100) / 100,
      detalles: {
        ...filtros,
        fecha: new Date().toISOString()
      }
    };
  }

  /**
   * Obtiene distribución de clasificación para un filtro
   */
  obtenerClasificacionesPara(
    stats: CursoEstadisticas,
    filtro: FiltrosEstadisticas
  ): ClasificacionData | null {
    if (filtro.anio && filtro.curso) {
      return stats.por_anio_curso_clasificacion?.[filtro.anio]?.[filtro.curso] ||
             this.estimarClasificacion(stats, filtro);
    } else if (filtro.anio) {
      return stats.por_anio_clasificacion[filtro.anio] || null;
    } else if (filtro.curso) {
      return stats.por_curso_clasificacion[filtro.curso] || null;
    } else if (filtro.grado) {
      return stats.por_grado_clasificacion?.[filtro.grado] || null;
    }
    return stats.clasificacion;
  }

  /**
   * Estima clasificación basada en proporciones (fallback si no existe triple cruce)
   */
  private estimarClasificacion(
    stats: CursoEstadisticas,
    filtro: FiltrosEstadisticas
  ): ClasificacionData | null {
    if (!filtro.anio || !filtro.curso) return null;

    const totalAno = stats.por_anio[filtro.anio] || 1;
    const totalCurso = stats.por_curso[filtro.curso] || 1;
    const totalCruceAñoCurso = stats.por_anio_curso[filtro.anio]?.[filtro.curso] || 0;

    if (totalCruceAñoCurso === 0) return null;

    const clasificacionAnio = stats.por_anio_clasificacion[filtro.anio];
    const clasificacionCurso = stats.por_curso_clasificacion[filtro.curso];

    // Estimar usando proporciones
    const propAnio = totalCruceAñoCurso / totalAno;
    const propCurso = totalCruceAñoCurso / totalCurso;

    return {
      oficiales: Math.round(
        (clasificacionAnio.oficiales * propAnio + clasificacionCurso.oficiales * propCurso) / 2
      ),
      suboficiales: Math.round(
        (clasificacionAnio.suboficiales * propAnio + clasificacionCurso.suboficiales * propCurso) / 2
      ),
      soldados: Math.round(
        (clasificacionAnio.soldados * propAnio + clasificacionCurso.soldados * propCurso) / 2
      ),
      civiles: Math.round(
        (clasificacionAnio.civiles * propAnio + clasificacionCurso.civiles * propCurso) / 2
      )
    };
  }

  /**
   * Obtiene top N elementos de una categoría
   */
  obtenerTop(
    stats: CursoEstadisticas,
    categoria: 'curso' | 'anio' | 'grado' | 'clasificacion',
    n: number = 5
  ): Array<{ nombre: string; valor: number; porcentaje: number }> {
    let data: Record<string, number>;

    switch (categoria) {
      case 'curso':
        data = stats.por_curso;
        break;
      case 'anio':
        data = stats.por_anio;
        break;
      case 'grado':
        data = stats.por_grado;
        break;
      case 'clasificacion':
        data = stats.clasificacion as any;
        break;
    }

    return Object.entries(data)
      .map(([nombre, valor]) => ({
        nombre,
        valor,
        porcentaje: (valor / stats.total_registros) * 100
      }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, n);
  }

  /**
   * Calcula tendencia (cambio año a año)
   */
  calcularTendencia(stats: CursoEstadisticas, curso: string): {
    anio: string;
    valor: number;
    cambio: number;
    cambioFechas: string;
  }[] {
    const años = Object.keys(stats.por_anio).sort().reverse();
    const resultado: any[] = [];
    let valorAnterior = 0;

    for (const anio of años) {
      const valor = stats.por_anio_curso[anio]?.[curso] || 0;
      const cambio = valorAnterior > 0 ? ((valor - valorAnterior) / valorAnterior) * 100 : 0;

      resultado.push({
        anio,
        valor,
        cambio: Math.round(cambio * 100) / 100,
        cambioFechas: cambio > 0 ? '↑' : cambio < 0 ? '↓' : '→'
      });

      valorAnterior = valor;
    }

    return resultado;
  }
}
