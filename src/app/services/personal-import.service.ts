import { Injectable } from '@angular/core';

export interface PersonalImportDraft {
  fileName: string;
  savedAt: string;
  headers: string[];
  rows: Record<string, string>[];
}

@Injectable({
  providedIn: 'root'
})
export class PersonalImportService {
  private readonly storageKey = 'personal_import_draft';

  saveDraft(draft: PersonalImportDraft) {
    localStorage.setItem(this.storageKey, JSON.stringify(draft));
  }

  getDraft(): PersonalImportDraft | null {
    const raw = localStorage.getItem(this.storageKey);

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as PersonalImportDraft;

      if (!Array.isArray(parsed.headers) || !Array.isArray(parsed.rows)) {
        return null;
      }

      return parsed;
    } catch {
      return null;
    }
  }

  clearDraft() {
    localStorage.removeItem(this.storageKey);
  }
}
