import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { PersonalImportService } from '../../../services/personal-import.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  selector: 'app-estadisticas-cursos',
  templateUrl: './estadisticas-cursos.component.html',
  styleUrls: ['./estadisticas-cursos.component.css']
})
export class EstadisticasCursosComponent implements OnInit {

  estadisticas: any;

  cursosDisponibles: string[] = [];
  aniosDisponibles: string[] = [];

  cursoSeleccionado = '';
  anioSeleccionado = '';

  tabla: any[] = [];

  kpi = {
    total: 0,
    oficiales: 0,
    suboficiales: 0,
    soldados: 0
  };

  @ViewChild('barChart') barChartRef!: ElementRef;
  @ViewChild('donutChart') donutChartRef!: ElementRef;

  barChart: any;
  donutChart: any;

  constructor(private service: PersonalImportService) {}
  gradoSeleccionado = '';
gradosDisponibles: string[] = [];

  ngOnInit() {
    this.service.getCursoEstadisticas().subscribe(data => {
      this.estadisticas = data;

      this.cursosDisponibles = Object.keys(data.por_curso);
      this.aniosDisponibles = Object.keys(data.por_anio);
      this.gradosDisponibles = Object.keys(this.estadisticas.por_grado);

      this.aplicarFiltros();
    });
  }

aplicarFiltros() {

  const data = this.estadisticas;

  if (!data || !data.por_anio_curso) {
    console.warn("No hay datos");
    return;
  }

  let total = 0;
  let oficiales = 0;
  let suboficiales = 0;
  let soldados = 0;

  const agrupado: any = {};

  for (const anio of Object.keys(data.por_anio_curso)) {
    const cursosAnio = data.por_anio_curso[anio];

    for (const curso of Object.keys(cursosAnio)) {

      // 🔹 filtros
      if (this.cursoSeleccionado && curso !== this.cursoSeleccionado) continue;
      if (this.anioSeleccionado && anio !== this.anioSeleccionado) continue;

      // 🔥 filtro grado SEGURO
      if (this.gradoSeleccionado) {
        const grados = data.por_anio_curso_grado?.[anio]?.[curso];

        if (!grados || !grados[this.gradoSeleccionado]) continue;
      }

      const valor = cursosAnio[curso] || 0;

      const clas =
        data.por_anio_curso_clasificacion?.[anio]?.[curso] || {
          oficiales: 0,
          suboficiales: 0,
          soldados: 0
        };

      // 🔥 KPI CORRECTO
      total += valor;
      oficiales += clas.oficiales;
      suboficiales += clas.suboficiales;
      soldados += clas.soldados;

      // 🔥 AGRUPAR
      if (!agrupado[curso]) {
        agrupado[curso] = {
          curso,
          total: 0,
          anios: {}
        };
      }

      agrupado[curso].total += valor;
      agrupado[curso].anios[anio] = valor;
    }
  }

  this.tabla = Object.values(agrupado);

  this.tabla.sort((a: any, b: any) => b.total - a.total);

  this.kpi = {
    total,
    oficiales,
    suboficiales,
    soldados
  };

  console.log("KPI:", this.kpi); // 🔥 DEBUG

  this.crearGraficos();
}

  reset() {
    this.cursoSeleccionado = '';
    this.anioSeleccionado = '';
    this.aplicarFiltros();
  }

  crearGraficos() {

    if (this.barChart) this.barChart.destroy();
    if (this.donutChart) this.donutChart.destroy();

    const cursos = this.tabla.map(x => x.curso);
    const valores = this.tabla.map(x => x.total);

    this.barChart = new Chart(this.barChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: cursos,
        datasets: [{
          data: valores,
          backgroundColor: '#3b82f6'
        }]
      }
    });
this.donutChart = new Chart(this.donutChartRef.nativeElement, {
  type: 'doughnut',
  data: {
    labels: ['Oficiales','Suboficiales','Soldados'],
    datasets: [{
      data: [
        this.kpi.oficiales || 0,
        this.kpi.suboficiales || 0,
        this.kpi.soldados || 0
      ],
      backgroundColor: ['#22c55e','#3b82f6','#f59e0b'],
      borderWidth: 2
    }]
  },
  options: {
    plugins: {
      legend: {
        labels: {
          color: '#fff'
        }
      }
    }
  }
});

  }

  exportarTabla() {
    const csv = this.tabla.map(r =>
      `${r.curso},${r.anio},${r.total}`
    ).join('\n');

    const blob = new Blob([csv]);
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'dashboard.csv';
    a.click();
  }
}