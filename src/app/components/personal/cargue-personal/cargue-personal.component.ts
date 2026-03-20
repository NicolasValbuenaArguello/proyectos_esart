import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import * as XLSX from 'xlsx';
import { PersonalImportDraft, PersonalImportService } from '../../../services/personal-import.service';

@Component({
  selector: 'app-cargue-personal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cargue-personal.component.html',
  styleUrls: ['./cargue-personal.component.css']
})
export class CarguePersonalComponent implements OnInit {
  fileName = '';
  savedAt = '';
  headers: string[] = [];
  rows: Record<string, string>[] = [];
  statusMessage = 'Cargue un archivo de Excel para previsualizar y persistir la informacion antes de enviarla al backend.';
  statusType: 'info' | 'success' | 'error' = 'info';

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

    if (!file) {
      return;
    }

    if (!this.isExcelFile(file.name)) {
      this.statusMessage = 'Seleccione un archivo Excel valido con extension .xlsx o .xls.';
      this.statusType = 'error';
      input.value = '';
      return;
    }

    this.fileName = file.name;
    this.readExcelFile(file);
    input.value = '';
  }

  saveDraft() {
    if (!this.rows.length) {
      this.statusMessage = 'No hay registros cargados para guardar.';
      this.statusType = 'error';
      return;
    }

    const draft: PersonalImportDraft = {
      fileName: this.fileName || 'borrador-manual.xlsx',
      savedAt: new Date().toISOString(),
      headers: this.headers,
      rows: this.rows
    };

    this.personalImportService.saveDraft(draft);
    this.savedAt = draft.savedAt;
    this.statusMessage = 'Borrador persistido localmente. Ya puede revisarlo antes de enviarlo al backend.';
    this.statusType = 'success';
  }

  clearDraft() {
    this.fileName = '';
    this.savedAt = '';
    this.headers = [];
    this.rows = [];
    this.personalImportService.clearDraft();
    this.statusMessage = 'Se limpio el borrador de cargue de personal.';
    this.statusType = 'info';
  }

  getPreviewRows(): Record<string, string>[] {
    return this.rows.slice(0, 8);
  }

  getTotalRegistros(): number {
    return this.rows.length;
  }

  private readExcelFile(file: File) {
    const reader = new FileReader();

    reader.onload = (event) => {
      const data = event.target?.result;

      if (!data) {
        this.statusMessage = 'No fue posible leer el archivo seleccionado.';
        this.statusType = 'error';
        return;
      }

      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(worksheet, {
        header: 1,
        defval: ''
      });

      if (!rawRows.length) {
        this.statusMessage = 'El archivo no contiene filas para procesar.';
        this.statusType = 'error';
        return;
      }

      const [headerRow, ...dataRows] = rawRows;
      const headers = (headerRow || [])
        .map((header, index) => this.normalizeHeader(String(header || `columna_${index + 1}`), index))
        .filter((header) => header.trim().length > 0);

      const rows = dataRows
        .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''))
        .map((row) => this.buildRow(headers, row));

      this.headers = headers;
      this.rows = rows;
      this.statusMessage = `Archivo cargado correctamente. ${rows.length} registros listos para revision.`;
      this.statusType = 'success';
      this.saveDraft();
    };

    reader.onerror = () => {
      this.statusMessage = 'Ocurrio un error al procesar el archivo.';
      this.statusType = 'error';
    };

    reader.readAsArrayBuffer(file);
  }

  private buildRow(headers: string[], row: (string | number | boolean | null)[]): Record<string, string> {
    return headers.reduce<Record<string, string>>((accumulator, header, index) => {
      accumulator[header] = String(row[index] ?? '').trim();
      return accumulator;
    }, {});
  }

  private normalizeHeader(value: string, index: number): string {
    const cleaned = value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '');

    return cleaned || `columna_${index + 1}`;
  }

  private isExcelFile(fileName: string): boolean {
    return /\.(xlsx|xls)$/i.test(fileName);
  }

  private restoreDraft(draft: PersonalImportDraft) {
    this.fileName = draft.fileName;
    this.savedAt = draft.savedAt;
    this.headers = draft.headers;
    this.rows = draft.rows;
  }
}
