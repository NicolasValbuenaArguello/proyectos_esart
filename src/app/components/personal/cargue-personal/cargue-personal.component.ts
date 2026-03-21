import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import * as XLSX from 'xlsx';
import { PersonalImportDraft, PersonalImportService } from '../../../services/personal-import.service';
import { finalize, take } from 'rxjs/operators';

@Component({
  selector: 'app-cargue-personal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cargue-personal.component.html',
  styleUrls: ['./cargue-personal.component.css']
})
export class CarguePersonalComponent implements OnInit {

  selectedFile: File | null = null;
  fileName = '';
  fileExtension = '';
  fileTypeLabel = '';
  savedAt = '';
  headers: string[] = [];
  rows: Record<string, string>[] = [];
  uploadInProgress = false;

  statusMessage = 'Cargue un archivo Excel o CSV para previsualizar y persistir la informacion antes de enviarla al backend.';
  statusType: 'info' | 'success' | 'error' = 'info';

  // 🔥 COLUMNAS ESPERADAS SEGÚN TU TABLA
  private expectedColumns: string[] = [
    'no','grado','arma','especialidad','codigo_militar','apellidos_nombres','cedula',
    'expedida_en','dpto_expedicion','estado_empleado','situacion_empleado',
    'fecha_nacimiento','lugar_nacimiento','dpto_nacimiento','nombre_unidad','sexo',
    'estado_civil','tiempo_unidad_actual','ciudad','depto','unidad_labora',
    'brigada','division','bloqueo','motivo_bloqueo','fecha_ingreso',
    'fecha_ultima_ascenso','fecha_reintegro','fecha_ultimo_traslado',
    'tiempo_servicio_anios','tiempo_servicio_meses','tiempo_servicio_dias',
    'tiempo_grado_meses','meses','unidad','sanidad','aptitud'
  ];

  constructor(private personalImportService: PersonalImportService) {}

  ngOnInit(): void {
    const draft = this.personalImportService.getDraft();
    if (draft) {
      this.restoreDraft(draft);
      this.statusMessage = 'Se restauro un borrador guardado localmente.';
      this.statusType = 'success';
    }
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

    this.personalImportService.uploadFile(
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

      // 🔥 VALIDACIÓN DE COLUMNAS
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

      this.saveDraft();
    };

    reader.readAsArrayBuffer(file);
  }

  // 🔥 NORMALIZACIÓN INTELIGENTE
  private normalizeHeader(value: string, index: number): string {

    const map: Record<string, string> = {
      'no': 'no',
      'gr': 'grado',
      'arm': 'arma',
      'espe': 'especialidad',
      'cmilitar': 'codigo_militar',
      'apellidosynombres': 'apellidos_nombres',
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
    if (!row['cedula']) {
      console.warn(`Fila ${index + 1} sin cédula`);
      return false;
    }
    return true;
  }

  private buildRow(headers: string[], row: any[]): Record<string, string> {
    return headers.reduce((acc, h, i) => {
      acc[h] = String(row[i] ?? '').trim();
      return acc;
    }, {} as Record<string, string>);
  }

  saveDraft() {
    const draft: PersonalImportDraft = {
      fileName: this.fileName,
      savedAt: new Date().toISOString(),
      fileExtension: this.fileExtension,
      fileTypeLabel: this.fileTypeLabel,
      headers: this.headers,
      rows: this.rows
    };

    this.personalImportService.saveDraft(draft);
    this.savedAt = draft.savedAt;
  }

private restoreDraft(draft: PersonalImportDraft) {
  this.fileName = draft.fileName;
  this.fileExtension = draft.fileExtension ?? this.getFileExtension(draft.fileName);
  this.fileTypeLabel = draft.fileTypeLabel ?? this.getFileTypeLabel(this.fileExtension);
  this.savedAt = draft.savedAt;
  this.headers = draft.headers;
  this.rows = draft.rows;
}

  clearDraft() {
    this.headers = [];
    this.rows = [];
    this.personalImportService.clearDraft();
  }

  getPreviewRows() {
    return this.rows.slice(0, 8);
  }

  getTotalRegistros() {
    return this.rows.length;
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