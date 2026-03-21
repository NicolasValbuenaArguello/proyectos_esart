import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import { PersonalImportDraft, PersonalImportService } from '../../../services/personal-import.service';
import { finalize, take } from 'rxjs/operators';

@Component({
  selector: 'app-cargue-curso',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cargue-curso.component.html',
  styleUrls: ['./cargue-curso.component.css']
})
export class CargueCursoComponent implements OnInit {

  selectedFile: File | null = null;
  fileName = '';
  fileExtension = '';
  fileTypeLabel = '';
  headers: string[] = [];
  rows: Record<string, string>[] = [];
  uploadInProgress = false;

  statusMessage = 'Cargue un archivo Excel o CSV para previsualizar y persistir la informacion antes de enviarla al backend.';
  statusType: 'info' | 'success' | 'error' = 'info';

  // 🔥 COLUMNAS ESPERADAS SEGÚN TU TABLA (del Excel)
  private expectedColumns: string[] = [
    'gdo', 'apellidos_nombres', 'cc', 'curso', 'ano', 'fecha'
  ];


  constructor(private personalImportService: PersonalImportService) {}

  ngOnInit(): void {
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!this.isSupportedFile(file.name)) {
      this.statusMessage = 'Seleccione un archivo valido (.xlsx, .xls o .csv).';
      this.statusType = 'error';
      input.value = '';
      return;
    }

    this.selectedFile = file;
    this.fileName = file.name;
    this.fileExtension = this.getFileExtension(file.name);
    this.fileTypeLabel = this.getFileTypeLabel(this.fileExtension);

    this.readSpreadsheetFile(file);
    input.value = '';
  }

  uploadFile() {
    if (!this.selectedFile || !this.rows.length) {
      this.statusMessage = 'No hay datos validos para enviar.';
      this.statusType = 'error';
      return;
    }

    this.uploadInProgress = true;
    this.statusMessage = 'Enviando archivo al backend...';
    this.statusType = 'info';

    this.personalImportService.uploadCursoFile(
      this.selectedFile,
      this.fileExtension,
      this.fileTypeLabel
    ).pipe(
      take(1),
      finalize(() => this.uploadInProgress = false)
    ).subscribe({
      next: () => {
        this.statusMessage = 'Archivo enviado correctamente.';
        this.statusType = 'success';
      },
      error: () => {
        this.statusMessage = 'Error al enviar archivo.';
        this.statusType = 'error';
      }
    });
  }

  private readSpreadsheetFile(file: File) {
    const reader = new FileReader();

    reader.onload = (event) => {
      const data = event.target?.result;
      if (!data) return;

      const workbook = XLSX.read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      const rawRows = XLSX.utils.sheet_to_json<any[]>(sheet, {
        header: 1,
        defval: ''
      });

      if (!rawRows.length) return;

      const [headerRow, ...dataRows] = rawRows;

      const headers = (headerRow || [])
        .map((h, i) => this.normalizeHeader(String(h), i))
        .filter(h => h);

      if (!this.validateHeaders(headers)) {
        this.headers = [];
        this.rows = [];
        return;
      }

      const rows = dataRows
        .filter(r => r.some(c => String(c).trim() !== ''))
        .map((r, i) => this.buildRow(headers, r))
        .filter((r, i) => this.validateRow(r, i));

      this.headers = headers;
      this.rows = rows;

      this.statusMessage = `Archivo correcto (${rows.length} registros).`;
      this.statusType = 'success';
    };

    reader.readAsArrayBuffer(file);
  }

  private normalizeHeader(value: string, index: number): string {
    const map: Record<string, string> = {
      'no': 'no',
      'gdo': 'gdo',
      'apellidosynombres': 'apellidos_nombres',
      'cc': 'cc',
      'curso': 'curso',
      'ao': 'ano',
      'fecha': 'fecha',
      'gr': 'grado',
      'arm': 'arma',
      'espe': 'especialidad',
      'cmilitar': 'codigo_militar',
      'cedula': 'cedula',
      'expedidaen': 'expedida_en',
      'dpto': 'dpto_expedicion',
      'estempleado': 'estado_empleado',
      'situacionemp': 'situacion_empleado',
      'fechanac': 'fecha_nacimiento',
      'lugarnacimiento': 'lugar_nacimiento',
      'dptonac': 'dpto_nacimiento',
      'nombreunidad': 'nombre_unidad',
      'sexo': 'sexo',
      'estcivil': 'estado_civil',
      'tuact': 'tiempo_unidad_actual',
      'ciudad': 'ciudad',
      'depto': 'depto',
      'unidadlabora': 'unidad_labora',
      'brigada': 'brigada',
      'division': 'division',
      'bloqueo': 'bloqueo',
      'motbloq': 'motivo_bloqueo',
      'fingreso': 'fecha_ingreso',
      'fultasc': 'fecha_ultima_ascenso',
      'freintegro': 'fecha_reintegro',
      'fulttrasl': 'fecha_ultimo_traslado',
      'tsera': 'tiempo_servicio_anios',
      'mes': 'tiempo_servicio_meses',
      'dias': 'tiempo_servicio_dias',
      'tgrmeses': 'tiempo_grado_meses',
      'meses': 'meses',
      'unidad': 'unidad',
      'sanidad': 'sanidad',
      'aptitud': 'aptitud'
    };

    const cleaned = value
      .toLowerCase()
      .replace(/[\s\.\-]/g, '')
      .replace(/[^a-z0-9]/g, '');

    return map[cleaned] || cleaned || `col_${index}`;
  }

  private validateHeaders(headers: string[]): boolean {
    const faltantes = this.expectedColumns.filter(c => !headers.includes(c));

    if (faltantes.length > 0) {
      this.statusMessage = `Faltan columnas: ${faltantes.join(', ')}`;
      this.statusType = 'error';
      return false;
    }

    return true;
  }

  private validateRow(row: Record<string, string>, index: number): boolean {
    const requiredFields = ['gdo', 'apellidos_nombres', 'cc', 'curso', 'ano', 'fecha'];

    const missingFields = requiredFields.filter((field) => !row[field] || String(row[field]).trim() === '');

    if (missingFields.length) {
      console.warn(`Fila ${index + 1} faltan campos: ${missingFields.join(', ')}`);
      return false;
    }

    return true;
  }

  private buildRow(headers: string[], row: any[]): Record<string, string> {
    return headers.reduce((acc, h, i) => {
      const value = row[i];

      if (h === 'fecha') {
        acc[h] = this.formatExcelDateValue(value);
      } else {
        acc[h] = String(value ?? '').trim();
      }

      return acc;
    }, {} as Record<string, string>);
  }

  private formatExcelDateValue(value: any): string {
    if (value == null || value === '') {
      return '';
    }

    if (value instanceof Date) {
      return value.toISOString().split('T')[0];
    }

    if (!Number.isNaN(Number(value))) {
      const numeric = Number(value);

      // Excel fechas base 1900 (el valor 1 equivale a 1900-01-01) y 1900 bug de año bisiesto
      const utcDays = numeric - 25569;
      const utcValue = utcDays * 86400 * 1000;
      const date = new Date(utcValue);

      if (!Number.isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
      }

      return String(value);
    }

    const parsed = new Date(String(value));
    return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString().split('T')[0];
  }

  getPreviewRows() {
    return this.rows.slice(0, 8);
  }

  getTotalRegistros() {
    return this.rows.length;
  }

  clearDraft() {
    this.headers = [];
    this.rows = [];
    this.selectedFile = null;
    this.fileName = '';
    this.fileExtension = '';
    this.fileTypeLabel = '';
    this.statusMessage = 'Datos borrados. Seleccione otro archivo.';
    this.statusType = 'info';
  }

  canUpload() {
    return !!this.rows.length && !this.uploadInProgress;
  }

  private isSupportedFile(fileName: string): boolean {
    return /\.(xlsx|xls|csv)$/i.test(fileName);
  }

  private getFileExtension(fileName: string): string {
    return fileName.split('.').pop() || '';
  }

  private getFileTypeLabel(ext: string): string {
    return ext === 'csv' ? 'CSV' : 'EXCEL';
  }
}
